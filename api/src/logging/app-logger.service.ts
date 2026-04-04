import { Injectable, LoggerService, LogLevel } from '@nestjs/common';
import { sanitizeForLog } from './log-sanitizer.util';

export type StructuredLogLevel =
  | 'trace'
  | 'debug'
  | 'info'
  | 'warn'
  | 'error'
  | 'fatal';

export interface BaseLogRecord {
  event: string;
  [key: string]: unknown;
}

@Injectable()
export class AppLoggerService implements LoggerService {
  private enabledLevels = new Set<LogLevel>([
    'log',
    'error',
    'warn',
    'debug',
    'verbose',
  ]);

  setLogLevels(levels: LogLevel[]) {
    this.enabledLevels = new Set(levels);
  }

  log(message: unknown, context?: string) {
    if (!this.enabledLevels.has('log')) {
      return;
    }

    this.write('info', {
      event: 'application.log',
      context,
      message: sanitizeForLog(message),
    });
  }

  error(message: unknown, trace?: string, context?: string) {
    if (!this.enabledLevels.has('error')) {
      return;
    }

    this.write(
      'error',
      {
        event: 'application.error',
        context,
        message: sanitizeForLog(message),
        trace,
      },
      true,
    );
  }

  warn(message: unknown, context?: string) {
    if (!this.enabledLevels.has('warn')) {
      return;
    }

    this.write('warn', {
      event: 'application.warn',
      context,
      message: sanitizeForLog(message),
    });
  }

  debug(message: unknown, context?: string) {
    if (!this.enabledLevels.has('debug')) {
      return;
    }

    this.write('debug', {
      event: 'application.debug',
      context,
      message: sanitizeForLog(message),
    });
  }

  verbose(message: unknown, context?: string) {
    if (!this.enabledLevels.has('verbose')) {
      return;
    }

    this.write('trace', {
      event: 'application.verbose',
      context,
      message: sanitizeForLog(message),
    });
  }

  access(record: BaseLogRecord) {
    this.write('info', {
      ...record,
      event: record.event || 'http.access',
    });
  }

  applicationError(record: BaseLogRecord) {
    this.write(
      'error',
      {
        ...record,
        event: record.event || 'application.error',
      },
      true,
    );
  }

  private write(level: StructuredLogLevel, payload: Record<string, unknown>, useStdErr = false) {
    const sanitizedPayload = sanitizeForLog(payload);
    const safePayload =
      sanitizedPayload && typeof sanitizedPayload === 'object'
        ? (sanitizedPayload as Record<string, unknown>)
        : { payload: sanitizedPayload };

    const line = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      pid: process.pid,
      ...safePayload,
    });

    if (useStdErr) {
      process.stderr.write(`${line}\n`);
      return;
    }

    process.stdout.write(`${line}\n`);
  }
}
