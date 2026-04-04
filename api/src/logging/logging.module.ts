import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

import { AppLoggerService } from './app-logger.service';
import { GlobalExceptionFilter } from './global-exception.filter';
import { HttpLoggingInterceptor } from './http-logging.interceptor';

@Module({
  providers: [
    AppLoggerService,
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpLoggingInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [AppLoggerService],
})
export class LoggingModule {}
