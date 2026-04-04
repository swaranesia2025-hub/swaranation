import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggingModule } from '../logging/logging.module';
import { PrismaModule } from '../prisma/prisma.module';
import { NewsletterController } from './newsletter.controller';
import { NewsletterCronService } from './newsletter.cron.service';
import { NewsletterEmailService } from './newsletter.email.service';
import { NewsletterQueueService } from './newsletter.queue.service';
import { NewsletterService } from './newsletter.service';
import { NewsletterWorkerService } from './newsletter.worker.service';

@Module({
  imports: [ConfigModule, PrismaModule, LoggingModule],
  controllers: [NewsletterController],
  providers: [
    NewsletterService,
    NewsletterEmailService,
    NewsletterQueueService,
    NewsletterWorkerService,
    NewsletterCronService,
  ],
})
export class NewsletterModule {}
