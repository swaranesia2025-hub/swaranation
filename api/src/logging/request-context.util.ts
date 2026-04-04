import type { Request } from 'express';

interface RequestUserLike {
  sub?: string;
  id?: string;
  userId?: string;
  email?: string;
  username?: string;
}

export function getRequestUserIdentifier(request: Request): string | null {
  const user = request.user as RequestUserLike | undefined;

  if (!user) {
    return null;
  }

  return user.sub ?? user.id ?? user.userId ?? user.email ?? user.username ?? null;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers['x-forwarded-for'];

  if (typeof forwardedFor === 'string' && forwardedFor.length > 0) {
    return forwardedFor.split(',')[0].trim();
  }

  if (Array.isArray(forwardedFor) && forwardedFor.length > 0) {
    return forwardedFor[0];
  }

  return request.ip ?? request.socket.remoteAddress ?? 'unknown';
}

export function buildFullUrl(request: Request): string {
  const protocol = request.protocol;
  const host = request.get('host');
  const originalUrl = request.originalUrl ?? request.url;

  if (!host) {
    return originalUrl;
  }

  return `${protocol}://${host}${originalUrl}`;
}
