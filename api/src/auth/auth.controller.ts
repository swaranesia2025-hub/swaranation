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

    this.clearGoogleStateCookie(res);

    if (oauthError === 'access_denied') {
      return res.redirect(this.googleOAuthService.getFailureRedirectUrl('cancelled'));
    }

    if (!code || !state) {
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
      this.logger.warn(`Google callback failed: ${message}`);
      return res.redirect(this.googleOAuthService.getFailureRedirectUrl('callback_failed'));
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
  ) {
    const result = await this.authService.refreshTokens(userId, refreshToken);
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
    const isProduction = this.configService.get('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: this.getAccessTokenMaxAgeMs(),
      path: '/',
    };
  }

  private getRefreshCookieOptions(): CookieOptions {
    const isProduction = this.configService.get('NODE_ENV') === 'production';
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 hari dalam ms

    return {
      httpOnly: true, // Tidak bisa diakses JS
      secure: isProduction, // HTTPS only di production
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge,
      path: '/',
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
    const isProduction = this.configService.get('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: 10 * 60 * 1000,
      path: '/api/auth/google/callback',
    };
  }

  private clearGoogleStateCookie(res: Response) {
    res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE, this.getGoogleStateCookieOptions());
  }
}
