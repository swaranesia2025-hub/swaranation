import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import type { StringValue } from 'ms';
import { OAuthProvider, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/access-token.strategy';

const BCRYPT_ROUNDS = 10;

export interface GoogleIdentity {
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  displayName?: string | null;
  givenName?: string | null;
  familyName?: string | null;
  avatarUrl?: string | null;
}

type SocialLinksResponse = {
  twitter?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  website?: string;
};

const SOCIAL_LINK_KEYS = [
  'twitter',
  'instagram',
  'linkedin',
  'github',
  'website',
] as const;

function normalizeSocialLinks(value: unknown): SocialLinksResponse | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const normalized: SocialLinksResponse = {};

  for (const key of SOCIAL_LINK_KEYS) {
    const raw = record[key];
    if (typeof raw !== 'string') {
      continue;
    }

    const cleaned = raw.trim();
    if (!cleaned) {
      continue;
    }

    normalized[key] = cleaned;
  }

  return Object.keys(normalized).length > 0 ? normalized : null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private isSingleSessionRole(role: string) {
    return role === 'AUTHOR' || role === 'SUPERADMIN';
  }

  /* ─────────────────────────────────────────
   * REGISTER
   * ───────────────────────────────────────── */
  async register(dto: RegisterDto) {
    // Cek duplikasi email
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('Email sudah digunakan');
    }

    // Cek duplikasi username
    const existingUsername = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (existingUsername) {
      throw new ConflictException('Username sudah digunakan');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // Buat user & profile secara atomic menggunakan interactive transaction
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          username: dto.username,
          password: hashedPassword,
        },
      });

      // Buat profile kosong yang terkoneksi dengan user baru
      await tx.profile.create({
        data: {
          userId: newUser.id,
          fullName: dto.username,
        },
      });

      return newUser;
    });

    // Buat tokens
    return this.issueSessionForUser(user);
  }

  /* ─────────────────────────────────────────
   * LOGIN
   * ───────────────────────────────────────── */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      // Hindari timing attack dengan tetap melakukan hash check
      await bcrypt.hash('dummy', BCRYPT_ROUNDS);
      throw new UnauthorizedException('Email atau password salah');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    if (user.isBanned) {
      throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
    }

    let activeUser = user;
    if (user.role === 'AUTHOR' || user.role === 'SUPERADMIN') {
      activeUser = await this.prisma.user.update({
        where: { id: user.id },
        data: { sessionVersion: { increment: 1 } },
      });
    }

    return this.issueSessionForUser(activeUser);
  }

  /* ─────────────────────────────────────────
   * GOOGLE LOGIN
   * ───────────────────────────────────────── */
  async loginWithGoogle(identity: GoogleIdentity) {
    const email = identity.email.trim().toLowerCase();

    if (!email) {
      throw new UnauthorizedException('Email Google tidak tersedia');
    }

    if (!identity.emailVerified) {
      throw new UnauthorizedException('Email Google belum terverifikasi');
    }

    const linkedGoogleAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: OAuthProvider.GOOGLE,
          providerAccountId: identity.providerAccountId,
        },
      },
      include: {
        user: true,
      },
    });

    if (linkedGoogleAccount) {
      const user = linkedGoogleAccount.user;
      if (user.isBanned) {
        throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
      }

      if (linkedGoogleAccount.email !== email) {
        await this.prisma.oAuthAccount.update({
          where: { id: linkedGoogleAccount.id },
          data: { email },
        });
      }

      let activeUser = linkedGoogleAccount.user;
      if (activeUser.role === 'AUTHOR' || activeUser.role === 'SUPERADMIN') {
        activeUser = await this.prisma.user.update({
          where: { id: activeUser.id },
          data: { sessionVersion: { increment: 1 } },
        });
      }

      return this.issueSessionForUser(activeUser);
    }

    const existingUser = await this.prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      if (existingUser.isBanned) {
        throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
      }

      const existingEmailLink = await this.prisma.oAuthAccount.findUnique({
        where: {
          provider_email: {
            provider: OAuthProvider.GOOGLE,
            email,
          },
        },
      });

      if (existingEmailLink && existingEmailLink.userId !== existingUser.id) {
        throw new ConflictException('Akun Google ini sudah terhubung ke user lain');
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.oAuthAccount.create({
          data: {
            userId: existingUser.id,
            provider: OAuthProvider.GOOGLE,
            providerAccountId: identity.providerAccountId,
            email,
          },
        });

        const profile = await tx.profile.findUnique({
          where: { userId: existingUser.id },
        });

        if (!profile) {
          await tx.profile.create({
            data: {
              userId: existingUser.id,
              fullName: identity.displayName ?? null,
              avatarUrl: identity.avatarUrl ?? null,
            },
          });
        } else if (
          (!profile.avatarUrl && identity.avatarUrl) ||
          (!profile.fullName && identity.displayName)
        ) {
          await tx.profile.update({
            where: { userId: existingUser.id },
            data: {
              avatarUrl: profile.avatarUrl ?? identity.avatarUrl ?? null,
              fullName: profile.fullName ?? identity.displayName ?? null,
            },
          });
        }
      });

      let activeUser = existingUser;
      if (activeUser.role === 'AUTHOR' || activeUser.role === 'SUPERADMIN') {
        activeUser = await this.prisma.user.update({
          where: { id: activeUser.id },
          data: { sessionVersion: { increment: 1 } },
        });
      }

      return this.issueSessionForUser(activeUser);
    }

    const newUser = await this.prisma.$transaction(async (tx) => {
      const username = await this.generateUniqueUsername(
        identity.givenName ?? identity.displayName ?? email.split('@')[0],
        tx,
      );

      const generatedPassword = randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(generatedPassword, BCRYPT_ROUNDS);

      const createdUser = await tx.user.create({
        data: {
          email,
          username,
          password: passwordHash,
        },
      });

      await tx.profile.create({
        data: {
          userId: createdUser.id,
          fullName: identity.displayName ?? null,
          avatarUrl: identity.avatarUrl ?? null,
        },
      });

      await tx.oAuthAccount.create({
        data: {
          userId: createdUser.id,
          provider: OAuthProvider.GOOGLE,
          providerAccountId: identity.providerAccountId,
          email,
        },
      });

      return createdUser;
    });

    let activeUser = newUser;
    if (activeUser.role === 'AUTHOR' || activeUser.role === 'SUPERADMIN') {
      activeUser = await this.prisma.user.update({
        where: { id: activeUser.id },
        data: { sessionVersion: { increment: 1 } },
      });
    }

    return this.issueSessionForUser(activeUser);
  }

  /* ─────────────────────────────────────────
   * LOGOUT
   * ───────────────────────────────────────── */
  async logout(userId: string) {
    // Hapus refresh token dari DB
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null, refreshTokenExpiresAt: null },
    });
  }

  /* ─────────────────────────────────────────
   * REFRESH TOKENS (Token Rotation)
   * ───────────────────────────────────────── */
  async refreshTokens(
    userId: string,
    rawRefreshToken: string,
    tokenSessionVersion?: number,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.refreshToken) {
      throw new ForbiddenException('Akses ditolak');
    }

    if (user.isBanned) {
      await this.logout(userId);
      throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
    }

    if (
      this.isSingleSessionRole(user.role) &&
      tokenSessionVersion !== user.sessionVersion
    ) {
      throw new ForbiddenException(
        'Sesi tidak valid. Akun ini aktif di perangkat lain. Silakan login kembali.',
      );
    }

    // Cek kadaluarsa session dari DB
    if (user.refreshTokenExpiresAt && user.refreshTokenExpiresAt < new Date()) {
      await this.logout(userId);
      throw new ForbiddenException('Sesi telah habis. Silakan login kembali.');
    }

    // Verifikasi refresh token dengan hash yang tersimpan
    const tokenMatches = await bcrypt.compare(rawRefreshToken, user.refreshToken);
    if (!tokenMatches) {
      // Token tidak cocok → kemungkinan reuse attack → hapus semua token
      await this.logout(userId);
      throw new ForbiddenException('Refresh token tidak valid. Silakan login kembali.');
    }

    // Rotasi: generate token baru
    return this.issueSessionForUser(user);
  }

  /* ─────────────────────────────────────────
   * GET PROFILE
   * ───────────────────────────────────────── */
  async getProfile(userId: string) {
    const user = await this.getUserWithProfile(userId);

    if (!user) {
      throw new UnauthorizedException('User tidak ditemukan');
    }

    if (user.isBanned) {
      throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
    }

    return this.sanitizeUser(user);
  }

  /* ─────────────────────────────────────────
   * PRIVATE HELPERS
   * ───────────────────────────────────────── */
  private async generateTokens(
    userId: string,
    email: string,
    username: string,
    role: string,
    sessionVersion?: number
  ) {
    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET');
    const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES');
    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES');

    if (!accessSecret || !refreshSecret || !accessExpiresIn || !refreshExpiresIn) {
      throw new UnauthorizedException('Konfigurasi autentikasi tidak valid');
    }

    const payload: JwtPayload = {
      sub: userId,
      email,
      username,
      role,
      ...(sessionVersion !== undefined ? { sessionVersion } : {}),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn as StringValue,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn as StringValue,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async updateRefreshToken(userId: string, rawRefreshToken: string) {
    const hashedToken = await bcrypt.hash(rawRefreshToken, BCRYPT_ROUNDS);
    
    // Set expiry to 7 days to match JWT and Cookie maxAge
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.user.update({
      where: { id: userId },
      data: { 
        refreshToken: hashedToken,
        refreshTokenExpiresAt: expiresAt,
      },
    });
  }

  private async issueSessionForUser(user: {
    id: string;
    email: string;
    username: string;
    role: string;
    isBanned?: boolean;
    sessionVersion?: number;
    createdAt?: Date;
    updatedAt?: Date;
    password?: string;
    refreshToken?: string | null;
    refreshTokenExpiresAt?: Date | null;
  }) {
    if (user.isBanned) {
      throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
    }

    const { accessToken, refreshToken } = await this.generateTokens(
      user.id,
      user.email,
      user.username,
      user.role,
      user.sessionVersion,
    );
    await this.updateRefreshToken(user.id, refreshToken);

    const hydratedUser = await this.getUserWithProfile(user.id);

    if (!hydratedUser) {
      throw new UnauthorizedException('User tidak ditemukan');
    }

    return {
      user: this.sanitizeUser(hydratedUser),
      accessToken,
      refreshToken,
    };
  }

  private getUserWithProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBanned: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            fullName: true,
            bio: true,
            avatarUrl: true,
            socialLinks: true,
            favoriteTopic: true,
          },
        },
      },
    });
  }

  private async generateUniqueUsername(baseRaw: string, tx: Prisma.TransactionClient) {
    const base = this.normalizeUsernameBase(baseRaw);

    for (let i = 0; i < 10; i++) {
      const suffix = i === 0 ? '' : `_${randomBytes(3).toString('hex')}`;
      const candidate = `${base}${suffix}`.slice(0, 30);

      const exists = await tx.user.findUnique({
        where: { username: candidate },
        select: { id: true },
      });

      if (!exists) {
        return candidate;
      }
    }

    throw new ConflictException('Gagal membuat username unik dari akun Google');
  }

  private normalizeUsernameBase(baseRaw: string) {
    const normalized = baseRaw
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24);

    if (normalized.length >= 3) {
      return normalized;
    }

    return `user_${randomBytes(2).toString('hex')}`;
  }

  private sanitizeUser(user: {
    id: string;
    email: string;
    username: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
    profile?: {
      fullName: string | null;
      bio: string | null;
      avatarUrl: string | null;
      socialLinks: unknown;
      favoriteTopic: string | null;
    } | null;
    password?: string;
    refreshToken?: string | null;
    refreshTokenExpiresAt?: Date | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      fullName: user.profile?.fullName?.trim() || user.username,
      bio: user.profile?.bio ?? null,
      avatarUrl: user.profile?.avatarUrl ?? null,
      socialLinks: normalizeSocialLinks(user.profile?.socialLinks),
      favoriteTopic: user.profile?.favoriteTopic ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
