import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { AuthService, GoogleIdentity } from './auth.service';

interface GoogleAuthStartResult {
  authorizationUrl: string;
  stateToken: string;
}

interface GoogleCallbackInput {
  code: string;
  stateFromQuery: string;
  stateFromCookie?: string;
}

interface GoogleCallbackResult {
  accessToken: string;
  refreshToken: string;
  returnUrl: string;
}

type OAuthStatePayload = {
  nonce: string;
  returnUrl: string;
  exp: number;
};

@Injectable()
export class GoogleOAuthService {
  private static readonly AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
  private static readonly TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
  private readonly logger = new Logger(GoogleOAuthService.name);

  private readonly oauthClient: OAuth2Client;

  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID') ?? '';
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET') ?? '';
    this.oauthClient = new OAuth2Client(clientId, clientSecret);
  }

  createAuthorizationRequest(returnUrlRaw?: string): GoogleAuthStartResult {
    this.assertGoogleEnabled();

    const statePayload: OAuthStatePayload = {
      nonce: randomBytes(16).toString('hex'),
      returnUrl: this.normalizeReturnUrl(returnUrlRaw),
      exp: Date.now() + 10 * 60 * 1000, // 10 menit
    };

    const stateToken = this.signStateToken(statePayload);
    const callbackUrl = this.getRequiredConfig('GOOGLE_CALLBACK_URL');
    const clientId = this.getRequiredConfig('GOOGLE_CLIENT_ID');

    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state: stateToken,
      access_type: 'offline',
      include_granted_scopes: 'true',
      prompt: 'select_account',
    });

    return {
      authorizationUrl: `${GoogleOAuthService.AUTH_ENDPOINT}?${query.toString()}`,
      stateToken,
    };
  }

  async handleCallback(input: GoogleCallbackInput): Promise<GoogleCallbackResult> {
    this.assertGoogleEnabled();

    if (!input.stateFromCookie || !input.stateFromQuery) {
      this.logger.warn(
        `Google OAuth state is missing (query=${Boolean(input.stateFromQuery)}, cookie=${Boolean(input.stateFromCookie)})`,
      );
      throw new UnauthorizedException('State OAuth tidak valid');
    }

    const statePayload = this.verifyStateToken(input.stateFromQuery, input.stateFromCookie);

    const tokenPayload = await this.exchangeCodeForToken(input.code);

    if (!tokenPayload.id_token) {
      throw new UnauthorizedException('ID token dari Google tidak tersedia');
    }

    const clientId = this.getRequiredConfig('GOOGLE_CLIENT_ID');

    const ticket = await this.oauthClient.verifyIdToken({
      idToken: tokenPayload.id_token,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub) {
      throw new UnauthorizedException('Google subject tidak valid');
    }

    if (!payload.email) {
      throw new UnauthorizedException('Email Google tidak tersedia');
    }

    const identity: GoogleIdentity = {
      providerAccountId: payload.sub,
      email: payload.email,
      emailVerified: Boolean(payload.email_verified),
      displayName: payload.name ?? null,
      givenName: payload.given_name ?? null,
      familyName: payload.family_name ?? null,
      avatarUrl: payload.picture ?? null,
    };

    const session = await this.authService.loginWithGoogle(identity);

    return {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      returnUrl: statePayload.returnUrl,
    };
  }

  getFailureRedirectUrl(reason: string, returnUrlRaw?: string) {
    const baseUrl = this.getWebBaseUrl();
    const params = new URLSearchParams({
      status: 'error',
      reason,
      returnUrl: this.normalizeReturnUrl(returnUrlRaw),
    });

    return `${baseUrl}/auth/callback?${params.toString()}`;
  }

  getSuccessRedirectUrl(returnUrlRaw?: string) {
    const baseUrl = this.getWebBaseUrl();
    const params = new URLSearchParams({
      status: 'success',
      returnUrl: this.normalizeReturnUrl(returnUrlRaw),
    });

    return `${baseUrl}/auth/callback?${params.toString()}`;
  }

  private async exchangeCodeForToken(code: string) {
    const tokenRequestBody = new URLSearchParams({
      code,
      client_id: this.getRequiredConfig('GOOGLE_CLIENT_ID'),
      client_secret: this.getRequiredConfig('GOOGLE_CLIENT_SECRET'),
      redirect_uri: this.getRequiredConfig('GOOGLE_CALLBACK_URL'),
      grant_type: 'authorization_code',
    });

    const response = await fetch(GoogleOAuthService.TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenRequestBody,
    });

    if (!response.ok) {
      const responseBody = await response.text();
      let googleErrorCode = 'unknown_error';

      try {
        const parsedBody = JSON.parse(responseBody) as { error?: string };
        if (parsedBody.error) {
          googleErrorCode = parsedBody.error;
        }
      } catch {
        // Keep unknown_error when response body is not JSON.
      }

      this.logger.warn(
        `Google token exchange failed (status=${response.status}, statusText=${response.statusText}, body=${responseBody.slice(0, 500)})`,
      );
      throw new UnauthorizedException(`Google token exchange failed: ${googleErrorCode}`);
    }

    return (await response.json()) as {
      id_token?: string;
      access_token?: string;
      expires_in?: number;
      token_type?: string;
      refresh_token?: string;
      scope?: string;
    };
  }

  private signStateToken(payload: OAuthStatePayload): string {
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = createHmac('sha256', this.getStateSecret())
      .update(encodedPayload)
      .digest('base64url');

    return `${encodedPayload}.${signature}`;
  }

  private verifyStateToken(queryState: string, cookieState: string): OAuthStatePayload {
    if (queryState !== cookieState) {
      this.logger.warn('Google OAuth state mismatch between query and cookie');
      throw new UnauthorizedException('State OAuth tidak cocok');
    }

    const [encodedPayload, signature] = queryState.split('.');
    if (!encodedPayload || !signature) {
      this.logger.warn('Google OAuth state format is invalid');
      throw new UnauthorizedException('Format state OAuth tidak valid');
    }

    const expectedSignature = createHmac('sha256', this.getStateSecret())
      .update(encodedPayload)
      .digest('base64url');

    if (!this.safeEqual(signature, expectedSignature)) {
      this.logger.warn('Google OAuth state signature validation failed');
      throw new UnauthorizedException('Signature state OAuth tidak valid');
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as OAuthStatePayload;

    if (!payload.exp || payload.exp < Date.now()) {
      this.logger.warn('Google OAuth state has expired');
      throw new UnauthorizedException('State OAuth sudah kedaluwarsa');
    }

    return {
      ...payload,
      returnUrl: this.normalizeReturnUrl(payload.returnUrl),
    };
  }

  private safeEqual(a: string, b: string): boolean {
    const aBuffer = Buffer.from(a);
    const bBuffer = Buffer.from(b);

    if (aBuffer.length !== bBuffer.length) {
      return false;
    }

    return timingSafeEqual(aBuffer, bBuffer);
  }

  private normalizeReturnUrl(returnUrlRaw?: string): string {
    if (!returnUrlRaw) {
      return '/';
    }

    const trimmed = returnUrlRaw.trim();

    if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
      return '/';
    }

    return trimmed;
  }

  private getWebBaseUrl() {
    const webBaseUrl = this.getRequiredConfig('WEB_BASE_URL');
    return webBaseUrl.replace(/\/$/, '');
  }

  private getStateSecret() {
    return this.getRequiredConfig('GOOGLE_OAUTH_STATE_SECRET');
  }

  private assertGoogleEnabled() {
    const isEnabled =
      (this.configService.get<string>('GOOGLE_AUTH_ENABLED') ?? 'false').toLowerCase() === 'true';

    if (!isEnabled) {
      throw new ServiceUnavailableException('Login Google belum diaktifkan');
    }
  }

  private getRequiredConfig(key: string): string {
    const value = this.configService.get<string>(key);

    if (!value || value.trim().length === 0) {
      throw new ServiceUnavailableException(`Konfigurasi Google OAuth tidak lengkap: ${key}`);
    }

    return value;
  }
}
