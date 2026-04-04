import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { AppLoggerService } from '../logging/app-logger.service';
import {
  NEWSLETTER_JOB_SEND_EMAIL,
  NEWSLETTER_JOB_VERIFICATION_EMAIL,
  NEWSLETTER_QUEUE_NAME,
  NewsletterEmailJobData,
  NewsletterQueueJobData,
  VerificationEmailJobData,
} from './newsletter.types';

@Injectable()
export class NewsletterQueueService implements OnModuleDestroy {
  private readonly redisUrl: string;
  private readonly queue: Queue<NewsletterQueueJobData> | null;
  private readonly queueConnection: IORedis | null;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: AppLoggerService,
  ) {
    this.redisUrl = (this.configService.get<string>('REDIS_URL') ?? '').trim();

    if (!this.redisUrl) {
      this.queue = null;
      this.queueConnection = null;
      this.logger.warn(
        {
          event: 'newsletter.queue.disabled',
          message: 'REDIS_URL is not configured. Queue will fallback to direct send.',
        },
        'NewsletterQueueService',
      );
      return;
    }

    this.queueConnection = new IORedis(this.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    this.queue = new Queue<NewsletterQueueJobData>(NEWSLETTER_QUEUE_NAME, {
      connection: this.queueConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    });

    this.logger.log(
      {
        event: 'newsletter.queue.enabled',
        message: 'Newsletter queue initialized',
        queueName: NEWSLETTER_QUEUE_NAME,
      },
      'NewsletterQueueService',
    );
  }

  isEnabled() {
    return this.queue !== null;
  }

  getRedisUrl() {
    return this.redisUrl || null;
  }

  async enqueueVerificationEmail(payload: VerificationEmailJobData, delayMs = 0) {
    if (!this.queue) {
      return false;
    }

    await this.queue.add(NEWSLETTER_JOB_VERIFICATION_EMAIL, payload, {
      delay: Math.max(0, Math.floor(delayMs)),
    });

    return true;
  }

  async enqueueNewsletterEmails(payload: NewsletterEmailJobData[], delayMs = 0) {
    if (!this.queue || payload.length === 0) {
      return 0;
    }

    const normalizedDelay = Math.max(0, Math.floor(delayMs));

    await this.queue.addBulk(
      payload.map((item, index) => ({
        name: NEWSLETTER_JOB_SEND_EMAIL,
        data: item,
        opts: {
          delay: normalizedDelay + index * 5,
        },
      })),
    );

    return payload.length;
  }

  async onModuleDestroy() {
    if (this.queue) {
      await this.queue.close();
    }

    if (this.queueConnection) {
      await this.queueConnection.quit();
    }
  }
}
