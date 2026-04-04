export const NEWSLETTER_QUEUE_NAME = 'newsletter-email-queue';
export const NEWSLETTER_JOB_VERIFICATION_EMAIL = 'newsletter.verification-email';
export const NEWSLETTER_JOB_SEND_EMAIL = 'newsletter.send-email';

export type NewsletterPublicStatus = 'pending' | 'subscribed' | 'unsubscribed';

export type NewsletterContent = {
  title: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
};

export type VerificationEmailJobData = {
  email: string;
  verificationUrl: string;
};

export type NewsletterEmailJobData = {
  email: string;
  subject: string;
  unsubscribeUrl: string;
  content: NewsletterContent;
};

export type NewsletterQueueJobData = VerificationEmailJobData | NewsletterEmailJobData;
