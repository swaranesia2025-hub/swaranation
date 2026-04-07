import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app/app.module';
import cookieParser from 'cookie-parser';
import { AppLoggerService } from './logging/app-logger.service';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import type { INestApplication } from '@nestjs/common';

const server = express();

// Register parsers at Express level and disable Nest auto parser registration.
// This avoids adapter checks that hit deprecated app.router on Express 5.
server.use(express.json());
server.use(express.urlencoded({ extended: true }));

server.get('/', (_req, res) => {
  res.status(200).json({
    ok: true,
    message: 'Urgenz API is running',
    basePath: '/api',
  });
});

let app: INestApplication | null = null;

async function bootstrap(): Promise<void> {
  if (app) return;

  app = await NestFactory.create(AppModule, new ExpressAdapter(server), {
    bodyParser: false,
  });
  const appLogger = app.get(AppLoggerService);
  app.useLogger(appLogger);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Cookie Parser
  app.use(cookieParser());

  // Global prefix
  app.setGlobalPrefix('api');

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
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

  // CORS
  app.enableCors({
    origin: allowlist,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.init();
}

export default async function handler(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  await bootstrap();
  server(req, res);
}
