import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { AppLoggerService } from '../logging/app-logger.service';
import { NewsletterEmailService } from './newsletter.email.service';
import { NewsletterQueueService } from './newsletter.queue.service';
import {
  NEWSLETTER_JOB_SEND_EMAIL,
  NEWSLETTER_JOB_VERIFICATION_EMAIL,
  NEWSLETTER_QUEUE_NAME,
  NewsletterEmailJobData,
  NewsletterQueueJobData,
  VerificationEmailJobData,
} from './newsletter.types';

@Injectable()
export class NewsletterWorkerService implements OnModuleInit, OnModuleDestroy {
  private worker: Worker<NewsletterQueueJobData> | null = null;
  private workerConnection: IORedis | null = null;

  constructor(
    private readonly queueService: NewsletterQueueService,
    private readonly emailService: NewsletterEmailService,
    private readonly logger: AppLoggerService,
  ) {}

  async onModuleInit() {
    const redisUrl = this.queueService.getRedisUrl();

    if (!redisUrl) {
      return;
    }

    this.workerConnection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    this.worker = new Worker<NewsletterQueueJobData>(
      NEWSLETTER_QUEUE_NAME,
      async (job) => {
        if (job.name === NEWSLETTER_JOB_VERIFICATION_EMAIL) {
          await this.emailService.sendVerificationEmail(job.data as VerificationEmailJobData);
          return;
        }

        if (job.name === NEWSLETTER_JOB_SEND_EMAIL) {
          await this.emailService.sendNewsletterEmail(job.data as NewsletterEmailJobData);
          return;
        }

        throw new Error(`Unsupported newsletter job: ${job.name}`);
      },
      {
        connection: this.workerConnection,
        concurrency: 6,
      },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        {
          event: 'newsletter.worker.failed',
          jobName: job?.name,
          jobId: job?.id,
          message: error.message,
        },
        undefined,
        'NewsletterWorkerService',
      );
    });

    this.worker.on('completed', (job) => {
      this.logger.debug(
        {
          event: 'newsletter.worker.completed',
          jobName: job.name,
          jobId: job.id,
        },
        'NewsletterWorkerService',
      );
    });

    this.logger.log(
      {
        event: 'newsletter.worker.started',
        queueName: NEWSLETTER_QUEUE_NAME,
      },
      'NewsletterWorkerService',
    );
  }

  async onModuleDestroy() {
    if (this.worker) {
      await this.worker.close();
    }

    if (this.workerConnection) {
      await this.workerConnection.quit();
    }
  }
}
