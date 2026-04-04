import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AppLoggerService } from '../logging/app-logger.service';
import { NewsletterService } from './newsletter.service';

@Injectable()
export class NewsletterCronService {
  constructor(
    private readonly newsletterService: NewsletterService,
    private readonly logger: AppLoggerService,
  ) {}

  @Cron('0 0 9 * * 1')
  async handleWeeklyDigest() {
    try {
      const result = await this.newsletterService.sendWeeklyDigest();

      this.logger.log(
        {
          event: 'newsletter.cron.weekly_digest',
          ...result,
        },
        'NewsletterCronService',
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown cron error';
      this.logger.error(
        {
          event: 'newsletter.cron.error',
          message,
        },
        undefined,
        'NewsletterCronService',
      );
    }
  }
}
