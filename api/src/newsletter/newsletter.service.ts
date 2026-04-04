import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NewsletterStatus, Prisma, Role } from '@prisma/client';
import * as Joi from 'joi';
import { randomBytes } from 'crypto';
import { AppLoggerService } from '../logging/app-logger.service';
import { PrismaService } from '../prisma/prisma.service';
import { NewsletterEmailService } from './newsletter.email.service';
import { NewsletterQueueService } from './newsletter.queue.service';
import {
  NewsletterContent,
  NewsletterEmailJobData,
  NewsletterPublicStatus,
} from './newsletter.types';

type SubscribePayload = {
  email: string;
};

type VerifyQueryPayload = {
  token: string;
};

type SubscriberQueryPayload = {
  page?: number;
  limit?: number;
  search?: string;
  status?: NewsletterPublicStatus;
};

type SendNewsletterPayload = {
  articleId?: string;
  customTitle?: string;
  customDescription?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  subject?: string;
  scheduleAt?: string;
};

const subscribeSchema = Joi.object<SubscribePayload>({
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
}).required();

const verifyTokenSchema = Joi.object<VerifyQueryPayload>({
  token: Joi.string().trim().min(24).max(255).required(),
}).required();

const listSubscribersSchema = Joi.object<SubscriberQueryPayload>({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow('').optional(),
  status: Joi.string().valid('pending', 'subscribed', 'unsubscribed').optional(),
}).required();

const sendNewsletterSchema = Joi.object<SendNewsletterPayload>({
  articleId: Joi.string().uuid().optional(),
  customTitle: Joi.string().trim().min(3).max(180).optional(),
  customDescription: Joi.string().trim().min(10).max(1500).optional(),
  ctaLabel: Joi.string().trim().min(2).max(60).optional(),
  ctaUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).optional(),
  subject: Joi.string().trim().min(3).max(180).optional(),
  scheduleAt: Joi.string().isoDate().optional(),
}).required();

const STATUS_TO_PRISMA: Record<NewsletterPublicStatus, NewsletterStatus> = {
  pending: NewsletterStatus.PENDING,
  subscribed: NewsletterStatus.SUBSCRIBED,
  unsubscribed: NewsletterStatus.UNSUBSCRIBED,
};

const STATUS_FROM_PRISMA: Record<NewsletterStatus, NewsletterPublicStatus> = {
  [NewsletterStatus.PENDING]: 'pending',
  [NewsletterStatus.SUBSCRIBED]: 'subscribed',
  [NewsletterStatus.UNSUBSCRIBED]: 'unsubscribed',
};

const subscriberSelect = {
  id: true,
  email: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.NewsletterSubscriberSelect;

type SubscriberListRecord = Prisma.NewsletterSubscriberGetPayload<{
  select: typeof subscriberSelect;
}>;

const newsletterPostSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  publishedAt: true,
  createdAt: true,
} satisfies Prisma.PostSelect;

@Injectable()
export class NewsletterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly queueService: NewsletterQueueService,
    private readonly emailService: NewsletterEmailService,
    private readonly logger: AppLoggerService,
  ) {}

  async subscribe(rawPayload: unknown) {
    const payload = this.validatePayload<SubscribePayload>(subscribeSchema, rawPayload);
    const normalizedEmail = payload.email.trim().toLowerCase();

    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        status: true,
        unsubscribeToken: true,
      },
    });

    if (existing?.status === NewsletterStatus.SUBSCRIBED) {
      throw new ConflictException('Email sudah terdaftar');
    }

    if (existing?.status === NewsletterStatus.PENDING) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const verificationToken = this.generateToken();
    const unsubscribeToken = existing?.unsubscribeToken ?? this.generateToken();

    try {
      if (existing) {
        await this.prisma.newsletterSubscriber.update({
          where: { id: existing.id },
          data: {
            status: NewsletterStatus.PENDING,
            verificationToken,
            unsubscribeToken,
          },
        });
      } else {
        await this.prisma.newsletterSubscriber.create({
          data: {
            email: normalizedEmail,
            status: NewsletterStatus.PENDING,
            verificationToken,
            unsubscribeToken,
          },
        });
      }
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Email sudah terdaftar');
      }
      throw error;
    }

    const verificationUrl = this.buildPublicUrl('/newsletter/verify', {
      token: verificationToken,
    });

    const queued = await this.queueService.enqueueVerificationEmail({
      email: normalizedEmail,
      verificationUrl,
    });

    if (!queued) {
      await this.emailService.sendVerificationEmail({
        email: normalizedEmail,
        verificationUrl,
      });
    }

    return {
      message: 'Cek email kamu untuk verifikasi',
    };
  }

  async verifyEmail(rawQuery: Record<string, unknown>) {
    const query = this.validatePayload<VerifyQueryPayload>(verifyTokenSchema, rawQuery);

    const subscriber = await this.prisma.newsletterSubscriber.findFirst({
      where: {
        verificationToken: query.token,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!subscriber) {
      throw new BadRequestException('Token verifikasi tidak valid');
    }

    if (subscriber.status === NewsletterStatus.SUBSCRIBED) {
      return {
        message: 'Email sudah terverifikasi',
      };
    }

    await this.prisma.newsletterSubscriber.update({
      where: {
        id: subscriber.id,
      },
      data: {
        status: NewsletterStatus.SUBSCRIBED,
        verificationToken: null,
      },
    });

    return {
      message: 'Email berhasil diverifikasi. Kamu sudah berlangganan.',
    };
  }

  async unsubscribe(rawQuery: Record<string, unknown>) {
    const query = this.validatePayload<VerifyQueryPayload>(verifyTokenSchema, rawQuery);

    const subscriber = await this.prisma.newsletterSubscriber.findFirst({
      where: {
        unsubscribeToken: query.token,
      },
      select: {
        id: true,
      },
    });

    if (!subscriber) {
      throw new BadRequestException('Token unsubscribe tidak valid');
    }

    await this.prisma.newsletterSubscriber.update({
      where: {
        id: subscriber.id,
      },
      data: {
        status: NewsletterStatus.UNSUBSCRIBED,
        verificationToken: null,
      },
    });

    return {
      message: 'Kamu berhasil berhenti berlangganan newsletter.',
    };
  }

  async listSubscribers(rawQuery: Record<string, unknown>) {
    const query = this.validatePayload<SubscriberQueryPayload>(
      listSubscribersSchema,
      rawQuery,
    );

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const where: Prisma.NewsletterSubscriberWhereInput = {};

    if (query.status) {
      where.status = STATUS_TO_PRISMA[query.status];
    }

    if (query.search?.trim()) {
      where.email = {
        contains: query.search.trim().toLowerCase(),
        mode: 'insensitive',
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.newsletterSubscriber.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        select: subscriberSelect,
      }),
      this.prisma.newsletterSubscriber.count({ where }),
    ]);

    return {
      data: data.map((item) => this.mapSubscriber(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getStats() {
    const [total, pending, subscribed, unsubscribed] = await Promise.all([
      this.prisma.newsletterSubscriber.count(),
      this.prisma.newsletterSubscriber.count({
        where: { status: NewsletterStatus.PENDING },
      }),
      this.prisma.newsletterSubscriber.count({
        where: { status: NewsletterStatus.SUBSCRIBED },
      }),
      this.prisma.newsletterSubscriber.count({
        where: { status: NewsletterStatus.UNSUBSCRIBED },
      }),
    ]);

    return {
      total,
      pending,
      subscribed,
      unsubscribed,
    };
  }

  async removeSubscriber(id: string) {
    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Subscriber tidak ditemukan');
    }

    await this.prisma.newsletterSubscriber.delete({
      where: { id },
    });

    return {
      message: 'Subscriber berhasil dihapus',
    };
  }

  async listAvailableArticles() {
    const data = await this.prisma.post.findMany({
      where: {
        status: 'PUBLISHED',
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: newsletterPostSelect,
      take: 50,
    });

    return data.map((item) => ({
      id: item.id,
      title: item.title,
      slug: item.slug,
      publishedAt: item.publishedAt,
      createdAt: item.createdAt,
      excerpt: this.buildExcerpt(item.content, 140),
    }));
  }

  async sendNewsletter(rawPayload: unknown, actorId: string) {
    const payload = this.validatePayload<SendNewsletterPayload>(
      sendNewsletterSchema,
      rawPayload,
    );

    const hasArticle = Boolean(payload.articleId);
    const hasCustom =
      Boolean(payload.customTitle) ||
      Boolean(payload.customDescription) ||
      Boolean(payload.ctaLabel) ||
      Boolean(payload.ctaUrl);

    if ((hasArticle && hasCustom) || (!hasArticle && !hasCustom)) {
      throw new BadRequestException(
        'Pilih salah satu mode: artikel atau custom content',
      );
    }

    let content: NewsletterContent;
    let subject: string;

    if (hasArticle && payload.articleId) {
      const article = await this.getPublishedArticleForNewsletter(payload.articleId);

      content = {
        title: article.title,
        description: this.buildExcerpt(article.content, 260),
        ctaLabel: 'Baca artikel',
        ctaUrl: this.buildPublicUrl(`/posts/${article.slug}`),
      };
      subject = payload.subject?.trim() || `Buletin Urgenz: ${article.title}`;
    } else {
      const customTitle = payload.customTitle?.trim();
      const customDescription = payload.customDescription?.trim();
      const ctaLabel = payload.ctaLabel?.trim();
      const ctaUrl = payload.ctaUrl?.trim();

      if (!customTitle || !customDescription || !ctaLabel || !ctaUrl) {
        throw new BadRequestException('Konten custom belum lengkap');
      }

      content = {
        title: customTitle,
        description: customDescription,
        ctaLabel,
        ctaUrl,
      };
      subject = payload.subject?.trim() || `Buletin Urgenz: ${customTitle}`;
    }

    const scheduleAt = payload.scheduleAt ? new Date(payload.scheduleAt) : null;
    if (scheduleAt && Number.isNaN(scheduleAt.getTime())) {
      throw new BadRequestException('scheduleAt tidak valid');
    }

    if (scheduleAt && scheduleAt.getTime() <= Date.now()) {
      throw new BadRequestException('scheduleAt harus lebih besar dari waktu sekarang');
    }

    const dispatchResult = await this.dispatchNewsletter(subject, content, scheduleAt);

    this.logger.log(
      {
        event: 'newsletter.send.request',
        actorId,
        totalRecipients: dispatchResult.totalRecipients,
        queued: dispatchResult.queued,
        deliveredFallback: dispatchResult.deliveredFallback,
        scheduleAt: scheduleAt?.toISOString() ?? null,
      },
      'NewsletterService',
    );

    return {
      message:
        scheduleAt !== null
          ? 'Newsletter dijadwalkan untuk dikirim.'
          : 'Newsletter sedang diproses untuk dikirim.',
      ...dispatchResult,
      scheduleAt: scheduleAt?.toISOString() ?? null,
    };
  }

  async sendWeeklyDigest() {
    const digestEnabled = this.isEnabledFlag('NEWSLETTER_DIGEST_ENABLED');

    if (!digestEnabled) {
      return {
        message: 'Weekly digest nonaktif',
        skipped: true,
        queued: 0,
        deliveredFallback: 0,
        totalRecipients: 0,
      };
    }

    const rangeStart = new Date();
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 7);

    const recentPosts = await this.prisma.post.findMany({
      where: {
        status: 'PUBLISHED',
        author: {
          role: Role.SUPERADMIN,
        },
        publishedAt: {
          gte: rangeStart,
        },
      },
      orderBy: [{ publishedAt: 'desc' }],
      select: newsletterPostSelect,
      take: 5,
    });

    if (recentPosts.length === 0) {
      return {
        message: 'Tidak ada artikel superadmin dalam 7 hari terakhir',
        skipped: true,
        queued: 0,
        deliveredFallback: 0,
        totalRecipients: 0,
      };
    }

    const highlightedPost = recentPosts[0];
    const titles = recentPosts
      .map((item, index) => `${index + 1}. ${item.title}`)
      .join(' | ');

    const content: NewsletterContent = {
      title: `Weekly Digest: ${highlightedPost.title}`,
      description: `Sorotan minggu ini: ${titles}`,
      ctaLabel: 'Lihat artikel terbaru',
      ctaUrl: this.buildPublicUrl('/articles'),
    };

    const now = new Date();
    const subject = `Weekly Digest Urgenz - ${now.toLocaleDateString('id-ID')}`;

    const dispatchResult = await this.dispatchNewsletter(subject, content, null);

    return {
      message: 'Weekly digest diproses',
      skipped: false,
      ...dispatchResult,
    };
  }

  private async dispatchNewsletter(
    subject: string,
    content: NewsletterContent,
    scheduleAt: Date | null,
  ) {
    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      where: {
        status: NewsletterStatus.SUBSCRIBED,
      },
      select: {
        email: true,
        unsubscribeToken: true,
      },
    });

    if (subscribers.length === 0) {
      return {
        totalRecipients: 0,
        queued: 0,
        deliveredFallback: 0,
      };
    }

    const delayMs = scheduleAt ? Math.max(0, scheduleAt.getTime() - Date.now()) : 0;

    const jobs: NewsletterEmailJobData[] = subscribers.map((subscriber) => ({
      email: subscriber.email,
      subject,
      unsubscribeUrl: this.buildPublicUrl('/newsletter/unsubscribe', {
        token: subscriber.unsubscribeToken,
      }),
      content,
    }));

    const queued = await this.queueService.enqueueNewsletterEmails(jobs, delayMs);

    if (queued > 0) {
      return {
        totalRecipients: subscribers.length,
        queued,
        deliveredFallback: 0,
      };
    }

    const deliveredFallback = await this.sendDirectly(jobs);

    return {
      totalRecipients: subscribers.length,
      queued: 0,
      deliveredFallback,
    };
  }

  private async sendDirectly(payload: NewsletterEmailJobData[]) {
    let delivered = 0;
    const chunkSize = 20;

    for (let index = 0; index < payload.length; index += chunkSize) {
      const chunk = payload.slice(index, index + chunkSize);
      const result = await Promise.allSettled(
        chunk.map((item) => this.emailService.sendNewsletterEmail(item)),
      );

      delivered += result.filter((entry) => entry.status === 'fulfilled').length;
    }

    return delivered;
  }

  private async getPublishedArticleForNewsletter(articleId: string) {
    const article = await this.prisma.post.findFirst({
      where: {
        id: articleId,
        status: 'PUBLISHED',
      },
      select: newsletterPostSelect,
    });

    if (!article) {
      throw new NotFoundException('Artikel tidak ditemukan atau belum dipublish');
    }

    return article;
  }

  private mapSubscriber(item: SubscriberListRecord) {
    return {
      id: item.id,
      email: item.email,
      status: STATUS_FROM_PRISMA[item.status],
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private buildExcerpt(content: string, maxLength: number) {
    const plain = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (plain.length <= maxLength) {
      return plain;
    }

    return `${plain.slice(0, maxLength).trimEnd()}...`;
  }

  private generateToken() {
    return randomBytes(32).toString('hex');
  }

  private buildPublicUrl(path: string, query?: Record<string, string>) {
    const baseUrl =
      (this.configService.get<string>('WEB_BASE_URL') ?? '').trim() ||
      'http://localhost:3002';

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(normalizedPath, baseUrl);

    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }

    return url.toString();
  }

  private validatePayload<T>(schema: Joi.ObjectSchema, payload: unknown): T {
    const { value, error } = schema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      throw new BadRequestException(error.details.map((item) => item.message));
    }

    return value as T;
  }

  private isUniqueConstraintError(error: unknown) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private isEnabledFlag(key: string) {
    return (this.configService.get<string>(key) ?? 'false').toLowerCase() === 'true';
  }
}
