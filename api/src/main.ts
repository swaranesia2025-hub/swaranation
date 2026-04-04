import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app/app.module';
import cookieParser from 'cookie-parser';
import { AppLoggerService } from './logging/app-logger.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const appLogger = app.get(AppLoggerService);
  app.useLogger(appLogger);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Cookie Parser — wajib untuk membaca HTTP-only cookies
  app.use(cookieParser());

  // Global prefix
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // Strip properti yang tidak ada di DTO
      forbidNonWhitelisted: true, // Error jika ada properti extra
      transform: true,          // Auto-transform payload ke DTO instance
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const corsOrigins =
    process.env.CORS_ORIGINS?.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean) ?? [];

  const defaultDevOrigins = [
    'http://localhost:3002',
    'http://127.0.0.1:3002',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];

  const allowlist =
    process.env.NODE_ENV === 'production'
      ? corsOrigins
      : [...new Set([...defaultDevOrigins, ...corsOrigins])];

  // CORS untuk frontend
  app.enableCors({
    origin: allowlist,
    credentials: true,          // Wajib untuk cookie cross-origin
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);

  Logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
  Logger.log(
    `🔐 Auth endpoints: http://localhost:${port}/${globalPrefix}/auth`
  );

  appLogger.log(
    {
      event: 'application.bootstrap',
      message: 'API server started',
      baseUrl: `http://localhost:${port}/${globalPrefix}`,
      authUrl: `http://localhost:${port}/${globalPrefix}/auth`,
      environment: process.env.NODE_ENV ?? 'development',
      corsOrigins: allowlist,
    },
    'Bootstrap',
  );
}

bootstrap();
