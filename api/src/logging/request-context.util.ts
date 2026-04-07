import type { Request } from 'express';

const SENSITIVE_QUERY_KEYS = [
  'code',
  'state',
  'token',
  'access_token',
  'refresh_token',
  'id_token',
];

interface RequestUserLike {
  sub?: string;
  id?: string;
  userId?: string;
  email?: string;
  username?: string;
}

export function getRequestUserIdentifier(request: Request): string | null {
  const user = (request as Request & { user?: RequestUserLike }).user;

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
    return sanitizeUrlForLog(originalUrl);
  }

  return sanitizeUrlForLog(originalUrl, `${protocol}://${host}`);
}

function sanitizeUrlForLog(urlPath: string, baseUrl?: string): string {
  try {
    const parsed = new URL(urlPath, baseUrl ?? 'http://localhost');

    for (const key of parsed.searchParams.keys()) {
      const normalizedKey = key.toLowerCase();
      const isSensitive =
        SENSITIVE_QUERY_KEYS.includes(normalizedKey) || normalizedKey.includes('token');

      if (isSensitive) {
        parsed.searchParams.set(key, '[REDACTED]');
      }
    }

    if (!baseUrl) {
      const query = parsed.searchParams.toString();
      return query.length > 0 ? `${parsed.pathname}?${query}` : parsed.pathname;
    }

    return parsed.toString();
  } catch {
    return urlPath;
  }
}
