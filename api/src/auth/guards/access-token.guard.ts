import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class AccessTokenGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // For public routes: still run JWT strategy so req.user is populated
    // for authenticated users, but don't block unauthenticated requests.
    if (isPublic) {
      // Attempt JWT validation — if it fails just continue without user
      return super.canActivate(context) as Promise<boolean>;
    }

    return super.canActivate(context);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override handleRequest(err: any, user: any, _info: any, context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // On public routes: swallow auth errors — unauthenticated is fine
    if (isPublic) {
      return user ?? null;
    }

    // On protected routes: never throw null/undefined
    if (err) throw err;
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }
    return user;
  }
}
