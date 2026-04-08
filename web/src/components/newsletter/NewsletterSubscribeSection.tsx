'use client';

import type { AxiosError } from 'axios';
import { FormEvent, useState } from 'react';
import { newsletterApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { Input } from '@/components/ui/input';

type FeedbackState = {
  type: 'success' | 'error';
  message: string;
} | null;

function mapAxiosMessage(error: unknown): string {
  const axiosError = error as AxiosError<{ message?: string | string[] }>;
  const payloadMessage = axiosError.response?.data?.message;

  if (Array.isArray(payloadMessage) && payloadMessage.length > 0) {
    return payloadMessage[0];
  }

  if (typeof payloadMessage === 'string' && payloadMessage.trim()) {
    return payloadMessage;
  }

  return 'Terjadi kesalahan. Silakan coba lagi.';
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function NewsletterSubscribeSection() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      setFeedback({
        type: 'error',
        message: 'Email tidak valid',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await newsletterApi.subscribe({
        email: normalizedEmail,
      });

      setFeedback({
        type: 'success',
        message: response.data.message || 'Cek email kamu untuk verifikasi',
      });
      setEmail('');
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#f4f7fb] dark:bg-neutral-950 py-14 sm:py-16" aria-labelledby="newsletter-heading">
      <Container>
        <div className="rounded-3xl border border-[#ccdaff] dark:border-neutral-800 bg-gradient-to-r from-[#edf3ff] to-[#f8fbff] dark:from-neutral-900 dark:to-neutral-900/50 p-6 sm:p-8 lg:p-10">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0644C0] dark:text-blue-400">Buletin</p>
              <h2 id="newsletter-heading" className="text-2xl text-slate-900 dark:text-white sm:text-3xl">
                Dapatkan sorotan mingguan langsung ke kontak masuk Anda.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
                Cerita pilihan, tips praktis, dan diskusi yang sedang tren tanpa gangguan.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
              <label htmlFor="newsletter-email" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Email
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Masukkan email Anda"
                  className="h-11 flex-1 rounded-xl border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 text-sm text-slate-700 dark:text-slate-200"
                  aria-invalid={feedback?.type === 'error'}
                  aria-describedby="newsletter-feedback"
                  disabled={submitting}
                  required
                />
                <Button
                  id="newsletter-submit"
                  type="submit"
                  className="h-11 rounded-xl bg-[#0644C0] px-5 text-sm font-semibold text-white hover:bg-[#0a3ca2]"
                  disabled={submitting}
                >
                  {submitting ? 'Menyimpan...' : 'Subscribe'}
                </Button>
              </div>

              <p
                id="newsletter-feedback"
                aria-live="polite"
                className={`text-sm ${
                  feedback?.type === 'success'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : feedback?.type === 'error'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {feedback?.message || 'Kami hanya mengirim sorotan penting, tanpa spam.'}
              </p>
            </form>
          </div>
        </div>
      </Container>
    </section>
  );
}
