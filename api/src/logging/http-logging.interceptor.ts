import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

import { AppLoggerService, type BaseLogRecord } from './app-logger.service';
import { sanitizeForLog } from './log-sanitizer.util';
import {
  buildFullUrl,
  getClientIp,
  getRequestUserIdentifier,
} from './request-context.util';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: AppLoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const startedAt = process.hrtime.bigint();
    const nowIso = new Date().toISOString();
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    let capturedError: unknown;

    return next.handle().pipe(
      catchError((error) => {
        capturedError = error;
        return throwError(() => error);
      }),
      finalize(() => {
        const elapsedNs = process.hrtime.bigint() - startedAt;
        const latencyMs = Number(elapsedNs) / 1_000_000;
        const routePath = request.route?.path ?? null;

        const payload: BaseLogRecord = {
          event: 'http.access',
          timestamp: nowIso,
          method: request.method,
          fullUrl: buildFullUrl(request),
          route: routePath,
          statusCode: response.statusCode,
          latencyMs: Number(latencyMs.toFixed(2)),
          clientIp: getClientIp(request),
          userAgent: request.get('user-agent') ?? null,
          userId: getRequestUserIdentifier(request),
        };

        if (Object.keys(request.params ?? {}).length > 0) {
          payload.params = sanitizeForLog(request.params);
        }

        if (Object.keys(request.query ?? {}).length > 0) {
          payload.query = sanitizeForLog(request.query);
        }

        const shouldLogBody = this.shouldLogBody(request);
        if (shouldLogBody && request.body && Object.keys(request.body).length > 0) {
          payload.body = sanitizeForLog(request.body);
        }

        if (capturedError) {
          payload.error = sanitizeForLog({
            name: (capturedError as Error).name,
            message: (capturedError as Error).message,
          });
        }

        this.logger.access(payload);
      }),
    );
  }

  private shouldLogBody(request: Request): boolean {
    const method = request.method.toUpperCase();
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return false;
    }

    const contentType = request.get('content-type') ?? '';
    if (contentType.includes('multipart/form-data')) {
      return false;
    }

    const shouldLogInProduction =
      process.env.LOG_REQUEST_BODY === 'true' ||
      process.env.REQUEST_LOG_INCLUDE_BODY === 'true';

    if (process.env.NODE_ENV === 'production' && !shouldLogInProduction) {
      return false;
    }

    return true;
  }
}
