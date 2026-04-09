import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;       // user id
  email: string;
  username: string;
  role: string;
  sessionVersion?: number;
  iat?: number;
  exp?: number;
}

@Injectable()
export class AccessTokenStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const accessSecret = configService.get<string>('JWT_ACCESS_SECRET');

    if (!accessSecret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req: Request) => req?.cookies?.['access_token'] ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: accessSecret,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, isBanned: true, role: true, sessionVersion: true },
    });

    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }

    if (user.isBanned) {
      throw new ForbiddenException('Akun Anda sedang dibatasi. Hubungi admin.');
    }

    // Hindari multiple sessions untuk AUTHOR dan SUPERADMIN
    if (user.role === 'AUTHOR' || user.role === 'SUPERADMIN') {
      if (payload.sessionVersion !== user.sessionVersion) {
        throw new UnauthorizedException('Session expired. Active on another device.');
      }
    }

    return {
      sub: payload.sub,
      email: payload.email,
      username: payload.username,
      role: payload.role,
      sessionVersion: payload.sessionVersion,
    };
  }
}
