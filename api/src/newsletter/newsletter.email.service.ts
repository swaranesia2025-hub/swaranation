import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { AppLoggerService } from '../logging/app-logger.service';
import type { NewsletterEmailJobData, VerificationEmailJobData } from './newsletter.types';

const DEFAULT_FROM_EMAIL = 'Urgenz Newsletter <newsletter@urgenz.blog>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class NewsletterEmailService {
  private readonly resend: Resend | null;
  private readonly fromEmail: string;
  private readonly isProduction: boolean;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: AppLoggerService,
  ) {
    const resendApiKey = (this.configService.get<string>('RESEND_API_KEY') ?? '').trim();

    this.fromEmail =
      (this.configService.get<string>('NEWSLETTER_FROM_EMAIL') ?? '').trim() || DEFAULT_FROM_EMAIL;
    this.isProduction =
      (this.configService.get<string>('NODE_ENV') ?? 'development').toLowerCase() === 'production';
    this.resend = resendApiKey ? new Resend(resendApiKey) : null;
  }

  async sendVerificationEmail(payload: VerificationEmailJobData) {
    const escapedUrl = escapeHtml(payload.verificationUrl);
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 10px;">Verifikasi Langganan Buletin Urgenz</h2>
        <p style="line-height: 1.6;">
          Terima kasih sudah berlangganan. Konfirmasi email kamu untuk mulai menerima buletin mingguan.
        </p>
        <p style="margin: 22px 0;">
          <a href="${escapedUrl}" style="display: inline-block; background: #0644C0; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 8px; font-weight: 600;">
            Verifikasi Email
          </a>
        </p>
        <p style="line-height: 1.6; font-size: 14px; color: #475569;">
          Jika tombol tidak bisa diklik, salin tautan berikut:
          <br />
          <a href="${escapedUrl}">${escapedUrl}</a>
        </p>
      </div>
    `;

    const text = [
      'Verifikasi Langganan Buletin Urgenz',
      'Silakan verifikasi email kamu melalui tautan berikut:',
      payload.verificationUrl,
    ].join('\n');

    await this.sendEmail({
      to: payload.email,
      subject: 'Verifikasi Buletin Urgenz',
      html,
      text,
    });
  }

  async sendNewsletterEmail(payload: NewsletterEmailJobData) {
    const escapedTitle = escapeHtml(payload.content.title);
    const escapedDescription = escapeHtml(payload.content.description);
    const escapedCtaLabel = escapeHtml(payload.content.ctaLabel);
    const escapedCtaUrl = escapeHtml(payload.content.ctaUrl);
    const escapedUnsubscribe = escapeHtml(payload.unsubscribeUrl);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; color: #0f172a;">
        <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #0644C0; font-weight: 700;">Buletin Urgenz</p>
        <h2 style="margin: 8px 0 12px;">${escapedTitle}</h2>
        <p style="line-height: 1.65; color: #334155;">${escapedDescription}</p>

        <p style="margin: 24px 0;">
          <a href="${escapedCtaUrl}" style="display: inline-block; background: #0644C0; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 8px; font-weight: 600;">
            ${escapedCtaLabel}
          </a>
        </p>

        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />

        <p style="font-size: 12px; line-height: 1.6; color: #64748b;">
          Kamu menerima email ini karena terdaftar di Buletin Urgenz.
          Jika ingin berhenti berlangganan, klik
          <a href="${escapedUnsubscribe}">unsubscribe</a>.
        </p>
      </div>
    `;

    const text = [
      payload.content.title,
      payload.content.description,
      `${payload.content.ctaLabel}: ${payload.content.ctaUrl}`,
      `Unsubscribe: ${payload.unsubscribeUrl}`,
    ].join('\n\n');

    await this.sendEmail({
      to: payload.email,
      subject: payload.subject,
      html,
      text,
    });
  }

  private async sendEmail(payload: {
    to: string;
    subject: string;
    html: string;
    text: string;
  }) {
    if (!this.resend) {
      if (this.isProduction) {
        throw new InternalServerErrorException('Email provider is not configured');
      }

      this.logger.warn(
        {
          event: 'newsletter.email.dev_fallback',
          message: 'RESEND_API_KEY not configured. Email is logged instead of sent.',
          to: payload.to,
          subject: payload.subject,
        },
        'NewsletterEmailService',
      );
      return;
    }

    const response = await this.resend.emails.send({
      from: this.fromEmail,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    if (response.error) {
      throw new InternalServerErrorException(response.error.message);
    }
  }
}
