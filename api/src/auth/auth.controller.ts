import {
  Controller,
  Post,
  Get,
  Body,
  Res,
  Req,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import type { CookieOptions } from 'express';

import { AuthService } from './auth.service';
import { GoogleOAuthService } from './google-oauth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenGuard } from './guards/refresh-token.guard';
import { AccessTokenGuard } from './guards/access-token.guard';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

const GOOGLE_OAUTH_STATE_COOKIE = 'google_oauth_state';
type CookieSameSite = NonNullable<CookieOptions['sameSite']>;

const truncateToken = (value?: string, visible = 8) => {
  if (!value) return undefined;
  if (value.length <= visible) return value;
  return `${value.slice(0, visible)}...`;
};

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
    private readonly googleOAuthService: GoogleOAuthService,
  ) {}

  /* ─────────────────────────────────────────
   * POST /api/auth/register
   * ───────────────────────────────────────── */
  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    this.setRefreshTokenCookie(res, result.refreshToken);
    this.setAccessTokenCookie(res, result.accessToken);

    return {
      message: 'Registrasi berhasil',
      user: result.user,
      accessToken: result.accessToken,
    };
  }

  /* ─────────────────────────────────────────
   * POST /api/auth/login
   * ───────────────────────────────────────── */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    this.setRefreshTokenCookie(res, result.refreshToken);
    this.setAccessTokenCookie(res, result.accessToken);

    return {
      message: 'Login berhasil',
      user: result.user,
      accessToken: result.accessToken,
    };
  }

  /* ─────────────────────────────────────────
   * GET /api/auth/google
   * ───────────────────────────────────────── */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Get('google')
  async googleLogin(
    @Query('returnUrl') returnUrl: string | undefined,
    @Res() res: Response,
  ) {
    const authStart = this.googleOAuthService.createAuthorizationRequest(returnUrl);

    res.cookie(
      GOOGLE_OAUTH_STATE_COOKIE,
      authStart.stateToken,
      this.getGoogleStateCookieOptions(),
    );

    return res.redirect(authStart.authorizationUrl);
  }

  /* ─────────────────────────────────────────
   * GET /api/auth/google/callback
   * ───────────────────────────────────────── */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Get('google/callback')
  async googleCallback(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') oauthError?: string,
  ) {
    const stateFromCookie = req.cookies?.[GOOGLE_OAUTH_STATE_COOKIE] as string | undefined;
    const callbackDiagnostics = {
      oauthError: oauthError ?? null,
      hasCode: Boolean(code),
      hasState: Boolean(state),
      hasStateCookie: Boolean(stateFromCookie),
      stateQueryPreview: truncateToken(state),
      stateCookiePreview: truncateToken(stateFromCookie),
      userAgent: req.get('user-agent') ?? null,
      referer: req.get('referer') ?? null,
      origin: req.get('origin') ?? null,
      callbackPath: req.path,
      callbackQueryKeys: Object.keys(req.query ?? {}),
    };

    this.clearGoogleStateCookie(res);

    if (oauthError === 'access_denied') {
      this.logger.warn(
        `Google callback cancelled by user: ${JSON.stringify(callbackDiagnostics)}`,
      );
      return res.redirect(this.googleOAuthService.getFailureRedirectUrl('cancelled'));
    }

    if (!code || !state) {
      this.logger.warn(
        `Google callback missing code/state: ${JSON.stringify(callbackDiagnostics)}`,
      );
      return res.redirect(this.googleOAuthService.getFailureRedirectUrl('callback_failed'));
    }

    try {
      const result = await this.googleOAuthService.handleCallback({
        code,
        stateFromQuery: state,
        stateFromCookie,
      });

      this.setRefreshTokenCookie(res, result.refreshToken);
      this.setAccessTokenCookie(res, result.accessToken);

      return res.redirect(this.googleOAuthService.getSuccessRedirectUrl(result.returnUrl));
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown callback failure';
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      const failureReason = this.mapGoogleFailureReason(message);
      this.logger.warn(
        `Google callback failed: ${message}; details=${JSON.stringify({
          ...callbackDiagnostics,
          errorName,
          failureReason,
        })}`,
      );
      return res.redirect(this.googleOAuthService.getFailureRedirectUrl(failureReason));
    }
  }

  /* ─────────────────────────────────────────
   * POST /api/auth/logout
   * ───────────────────────────────────────── */
  @UseGuards(AccessTokenGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser('sub') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(userId);
    this.clearRefreshTokenCookie(res);
    this.clearAccessTokenCookie(res);

    return { message: 'Logout berhasil' };
  }

  /* ─────────────────────────────────────────
   * POST /api/auth/refresh
   * ───────────────────────────────────────── */
  @Public()
  @UseGuards(RefreshTokenGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshTokens(
    @CurrentUser('sub') userId: string,
    @CurrentUser('refreshToken') refreshToken: string,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser('sessionVersion') tokenSessionVersion: number | undefined,
  ) {
    const result = await this.authService.refreshTokens(
      userId,
      refreshToken,
      tokenSessionVersion,
    );
    this.setRefreshTokenCookie(res, result.refreshToken);
    this.setAccessTokenCookie(res, result.accessToken);

    return {
      message: 'Token berhasil diperbarui',
      user: result.user,
      accessToken: result.accessToken,
    };
  }

  /* ─────────────────────────────────────────
   * GET /api/auth/me
   * ───────────────────────────────────────── */
  @UseGuards(AccessTokenGuard)
  @Get('me')
  async getProfile(@CurrentUser('sub') userId: string) {
    const user = await this.authService.getProfile(userId);
    return { user };
  }

  /* ─────────────────────────────────────────
   * PRIVATE HELPERS
   * ───────────────────────────────────────── */
  private getAccessTokenMaxAgeMs() {
    const rawExpires = this.configService.get<string>('JWT_ACCESS_EXPIRES') ?? '15m';
    const matched = rawExpires.match(/^(\d+)([smhd])$/i);

    if (!matched) {
      return 15 * 60 * 1000;
    }

    const amount = Number(matched[1]);
    const unit = matched[2].toLowerCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      return 15 * 60 * 1000;
    }

    if (unit === 's') return amount * 1000;
    if (unit === 'm') return amount * 60 * 1000;
    if (unit === 'h') return amount * 60 * 60 * 1000;
    if (unit === 'd') return amount * 24 * 60 * 60 * 1000;

    return 15 * 60 * 1000;
  }

  private getAccessCookieOptions(): CookieOptions {
    const isProduction = this.isProductionEnvironment();
    const sameSite = this.getAuthCookieSameSite(isProduction);
    const domain = this.getAuthCookieDomain();

    return {
      httpOnly: true,
      secure: this.getCookieSecure(isProduction, sameSite),
      sameSite,
      maxAge: this.getAccessTokenMaxAgeMs(),
      path: '/',
      ...(domain ? { domain } : {}),
    };
  }

  private getRefreshCookieOptions(): CookieOptions {
    const isProduction = this.isProductionEnvironment();
    const sameSite = this.getAuthCookieSameSite(isProduction);
    const domain = this.getAuthCookieDomain();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 hari dalam ms

    return {
      httpOnly: true, // Tidak bisa diakses JS
      secure: this.getCookieSecure(isProduction, sameSite), // HTTPS only di production
      sameSite,
      maxAge,
      path: '/',
      ...(domain ? { domain } : {}),
    };
  }

  private setRefreshTokenCookie(res: Response, token: string) {
    const options = this.getRefreshCookieOptions();

    res.cookie('refresh_token', token, {
      ...options,
    });
  }

  private setAccessTokenCookie(res: Response, token: string) {
    const options = this.getAccessCookieOptions();

    res.cookie('access_token', token, {
      ...options,
    });
  }

  private clearRefreshTokenCookie(res: Response) {
    res.clearCookie('refresh_token', this.getRefreshCookieOptions());
  }

  private clearAccessTokenCookie(res: Response) {
    res.clearCookie('access_token', this.getAccessCookieOptions());
  }

  private getGoogleStateCookieOptions(): CookieOptions {
    const isProduction = this.isProductionEnvironment();
    const sameSite = this.getGoogleStateCookieSameSite();

    return {
      httpOnly: true,
      secure: this.getCookieSecure(isProduction, sameSite),
      sameSite,
      maxAge: 10 * 60 * 1000,
      path: '/api/auth/google/callback',
    };
  }

  private clearGoogleStateCookie(res: Response) {
    res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE, this.getGoogleStateCookieOptions());
  }

  private isProductionEnvironment() {
    return this.configService.get('NODE_ENV') === 'production';
  }

  private getAuthCookieSameSite(isProduction: boolean): CookieSameSite {
    const explicit = this.getSameSiteFromEnv('AUTH_COOKIE_SAME_SITE');

    if (explicit) {
      return explicit;
    }

    if (isProduction && this.shouldUseCrossSiteAuthCookies()) {
      return 'none';
    }

    return isProduction ? 'strict' : 'lax';
  }

  private getGoogleStateCookieSameSite(): CookieSameSite {
    return this.getSameSiteFromEnv('GOOGLE_STATE_COOKIE_SAME_SITE') ?? 'lax';
  }

  private shouldUseCrossSiteAuthCookies(): boolean {
    const explicitCrossSite = this.getBooleanFromEnv('AUTH_COOKIE_CROSS_SITE');

    if (explicitCrossSite !== undefined) {
      return explicitCrossSite;
    }

    const webBaseUrl = this.configService.get<string>('WEB_BASE_URL');
    const callbackUrl = this.configService.get<string>('GOOGLE_CALLBACK_URL');

    if (!webBaseUrl || !callbackUrl) {
      return false;
    }

    try {
      return new URL(webBaseUrl).origin !== new URL(callbackUrl).origin;
    } catch {
      return false;
    }
  }

  private getCookieSecure(isProduction: boolean, sameSite: CookieSameSite): boolean {
    // Browsers require Secure for SameSite=None cookies.
    if (sameSite === 'none') {
      return true;
    }

    return this.getBooleanFromEnv('AUTH_COOKIE_SECURE') ?? isProduction;
  }

  private getAuthCookieDomain(): string | undefined {
    const raw = this.configService.get<string>('AUTH_COOKIE_DOMAIN')?.trim();
    if (!raw) {
      return undefined;
    }

    return raw;
  }

  private getSameSiteFromEnv(key: string): CookieSameSite | undefined {
    const raw = this.configService.get<string>(key)?.trim().toLowerCase();

    if (!raw) {
      return undefined;
    }

    if (raw === 'lax' || raw === 'strict' || raw === 'none') {
      return raw;
    }

    this.logger.warn(`Invalid ${key} value: ${raw}`);
    return undefined;
  }

  private getBooleanFromEnv(key: string): boolean | undefined {
    const raw = this.configService.get<string>(key)?.trim().toLowerCase();

    if (!raw) {
      return undefined;
    }

    if (raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on') {
      return true;
    }

    if (raw === 'false' || raw === '0' || raw === 'no' || raw === 'off') {
      return false;
    }

    this.logger.warn(`Invalid ${key} value: ${raw}`);
    return undefined;
  }

  private mapGoogleFailureReason(errorMessage: string) {
    const normalized = errorMessage.toLowerCase();

    if (normalized.includes('invalid_client')) {
      return 'oauth_invalid_client';
    }

    if (normalized.includes('redirect_uri_mismatch')) {
      return 'oauth_redirect_uri_mismatch';
    }

    if (normalized.includes('invalid_grant')) {
      return 'oauth_invalid_grant';
    }

    return 'callback_failed';
  }
}
