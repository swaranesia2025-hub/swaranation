import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';

type SearchParamsValue = string | string[] | undefined;

type UnsubscribePageProps = {
  searchParams?: Promise<Record<string, SearchParamsValue>>;
};

function pickFirst(value: SearchParamsValue) {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

function parseMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const messageValue = (payload as { message?: string | string[] }).message;

    if (Array.isArray(messageValue) && messageValue.length > 0) {
      return messageValue[0];
    }

    if (typeof messageValue === 'string' && messageValue.trim()) {
      return messageValue;
    }
  }

  return fallback;
}

async function unsubscribeToken(token: string) {
  const apiBaseUrl =
    process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  const response = await fetch(
    `${apiBaseUrl}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`,
    {
      method: 'GET',
      cache: 'no-store',
    },
  );

  const payload = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    return {
      success: false,
      message: parseMessage(payload, 'Permintaan unsubscribe gagal. Token tidak valid.'),
    };
  }

  return {
    success: true,
    message: parseMessage(payload, 'Kamu berhasil berhenti berlangganan.'),
  };
}

export default async function NewsletterUnsubscribePage({
  searchParams,
}: UnsubscribePageProps) {
  const resolvedSearchParams = searchParams
    ? await searchParams
    : ({} as Record<string, SearchParamsValue>);

  const token = pickFirst(resolvedSearchParams.token).trim();

  const result = token
    ? await unsubscribeToken(token)
    : {
        success: false,
        message: 'Token unsubscribe tidak ditemukan.',
      };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />
      <main className="py-16">
        <Container>
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0644C0]">Newsletter</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {result.success ? 'Unsubscribe Berhasil' : 'Unsubscribe Gagal'}
            </h1>
            <p
              className={`mt-3 text-sm ${
                result.success ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {result.message}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/">Kembali ke Beranda</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/articles">Lihat Artikel</Link>
              </Button>
            </div>
          </section>
        </Container>
      </main>
      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
