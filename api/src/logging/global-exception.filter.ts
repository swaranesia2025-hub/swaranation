import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { AppLoggerService } from './app-logger.service';
import {
  buildFullUrl,
  getClientIp,
  getRequestUserIdentifier,
} from './request-context.util';
import { sanitizeForLog } from './log-sanitizer.util';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') {
      this.logger.applicationError({
        event: 'application.error.non_http',
        exception: sanitizeForLog(this.toErrorLike(exception)),
      });
      throw exception;
    }

    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    this.logger.applicationError({
      event: 'application.error.http',
      statusCode: status,
      method: request.method,
      fullUrl: buildFullUrl(request),
      route: request.route?.path ?? null,
      clientIp: getClientIp(request),
      userId: getRequestUserIdentifier(request),
      error: sanitizeForLog({
        ...this.toErrorLike(exception),
        response: exceptionResponse,
      }),
    });

    if (response.headersSent) {
      return;
    }

    const normalizedHttpError = this.normalizeHttpExceptionResponse(
      exceptionResponse,
      status,
    );

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
      message: normalizedHttpError.message,
      error: normalizedHttpError.error,
    });
  }

  private normalizeHttpExceptionResponse(
    exceptionResponse: unknown,
    status: number,
  ): { message: string; error: string } {
    const defaultMessage =
      status === HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Internal server error'
        : 'Request failed';

    if (typeof exceptionResponse === 'string') {
      return {
        message: exceptionResponse,
        error: this.getDefaultErrorLabel(status),
      };
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      const payload = exceptionResponse as Record<string, unknown>;
      const rawMessage = payload.message;
      const rawError = payload.error;

      if (typeof rawMessage === 'string') {
        return {
          message: rawMessage,
          error:
            typeof rawError === 'string'
              ? rawError
              : this.getDefaultErrorLabel(status),
        };
      }

      if (Array.isArray(rawMessage)) {
        const firstMessage = rawMessage.find(
          (value): value is string => typeof value === 'string' && value.length > 0,
        );

        if (firstMessage) {
          return {
            message: firstMessage,
            error:
              typeof rawError === 'string'
                ? rawError
                : this.getDefaultErrorLabel(status),
          };
        }
      }
    }

    return {
      message: defaultMessage,
      error: this.getDefaultErrorLabel(status),
    };
  }

  private getDefaultErrorLabel(status: number): string {
    if (status >= 500) {
      return 'Internal Server Error';
    }

    if (status === HttpStatus.UNAUTHORIZED) {
      return 'Unauthorized';
    }

    if (status === HttpStatus.FORBIDDEN) {
      return 'Forbidden';
    }

    if (status === HttpStatus.NOT_FOUND) {
      return 'Not Found';
    }

    return 'Bad Request';
  }

  private toErrorLike(exception: unknown): {
    name: string;
    message: string;
    stack?: string;
  } {
    if (exception instanceof Error) {
      return {
        name: exception.name,
        message: exception.message,
        stack: exception.stack,
      };
    }

    return {
      name: 'UnknownError',
      message: typeof exception === 'string' ? exception : 'Unknown exception',
    };
  }
}
