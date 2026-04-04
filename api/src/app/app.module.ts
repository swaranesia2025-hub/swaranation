import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { ProfileModule } from '../profile/profile.module';
import { UploadModule } from '../upload/upload.module';
import { AdminModule } from '../admin/admin.module';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggingModule } from '../logging/logging.module';
import { CategoryModule } from '../category/category.module';
import { PostModule } from '../post/post.module';
import { TagModule } from '../tag/tag.module';
import { CommentModule } from '../comment/comment.module';
import { InteractionModule } from '../interaction/interaction.module';
import { AuthorModule } from '../author/author.module';
import { AdsModule } from '../ads/ads.module';
import { NewsletterModule } from '../newsletter/newsletter.module';
import { EventModule } from '../event/event.module';

function validateEnv(config: Record<string, unknown>) {
  const required = [
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_ACCESS_EXPIRES',
    'JWT_REFRESH_EXPIRES',
  ] as const;

  for (const key of required) {
    const value = config[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  const googleAuthEnabled =
    String(config.GOOGLE_AUTH_ENABLED ?? 'false').toLowerCase() === 'true';

  if (googleAuthEnabled) {
    const googleRequired = [
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
      'GOOGLE_CALLBACK_URL',
      'GOOGLE_OAUTH_STATE_SECRET',
      'WEB_BASE_URL',
    ] as const;

    for (const key of googleRequired) {
      const value = config[key];
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new Error(`Missing required environment variable: ${key}`);
      }
    }
  }

  return config;
}


@Module({
  imports: [
    // Config global — baca .env otomatis
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    PrismaModule,
    AuthModule,
    UserModule,
    ProfileModule,
    UploadModule,
    AdminModule,
    LoggingModule,
    CategoryModule,
    PostModule,
    TagModule,
    CommentModule,
    InteractionModule,
    AuthorModule,
    AdsModule,
    NewsletterModule,
    EventModule,
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10,
    }]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Terapkan AccessTokenGuard secara global untuk semua route
    // Route yang butuh public harus didekorasi @Public()
    {
      provide: APP_GUARD,
      useClass: AccessTokenGuard,
    },
  ],
})
export class AppModule {}
