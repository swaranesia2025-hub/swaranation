'use client';

import type { AxiosError } from 'axios';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { newsletterApi } from '@/lib/api';
import type {
  ApiNewsletterArticleOption,
  ApiNewsletterStats,
  ApiNewsletterSubscriber,
  ApiNewsletterSubscriberListResponse,
  NewsletterSubscriberStatus,
} from '@/types/blog';

type FilterStatus = 'all' | NewsletterSubscriberStatus;

type ActionNotice = {
  type: 'success' | 'error';
  message: string;
} | null;

type ComposerMode = 'article' | 'custom';

type SendFormState = {
  articleId: string;
  customTitle: string;
  customDescription: string;
  ctaLabel: string;
  ctaUrl: string;
  subject: string;
  scheduleAt: string;
};

const EMPTY_SEND_FORM: SendFormState = {
  articleId: '',
  customTitle: '',
  customDescription: '',
  ctaLabel: '',
  ctaUrl: '',
  subject: '',
  scheduleAt: '',
};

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

function escapeCsvValue(value: string) {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export default function AdminNewsletterPage() {
  const [items, setItems] = useState<ApiNewsletterSubscriber[]>([]);
  const [meta, setMeta] = useState<ApiNewsletterSubscriberListResponse['meta'] | null>(null);
  const [stats, setStats] = useState<ApiNewsletterStats | null>(null);
  const [articles, setArticles] = useState<ApiNewsletterArticleOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');

  const [notice, setNotice] = useState<ActionNotice>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiNewsletterSubscriber | null>(null);

  const [composerMode, setComposerMode] = useState<ComposerMode>('article');
  const [sendForm, setSendForm] = useState<SendFormState>(EMPTY_SEND_FORM);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = setTimeout(() => {
      setNotice(null);
    }, 4200);

    return () => clearTimeout(timer);
  }, [notice]);

  const loadSubscribers = async ({
    nextPage = page,
    nextSearch = search,
    nextStatus = statusFilter,
  }: {
    nextPage?: number;
    nextSearch?: string;
    nextStatus?: FilterStatus;
  } = {}) => {
    setLoading(true);

    try {
      const [subscribersRes, statsRes] = await Promise.all([
        newsletterApi.listSubscribers({
          page: nextPage,
          limit: 15,
          search: nextSearch || undefined,
          status: nextStatus === 'all' ? undefined : nextStatus,
        }),
        newsletterApi.getStats(),
      ]);

      setItems(subscribersRes.data.data);
      setMeta(subscribersRes.data.meta);
      setStats(statsRes.data);
      setPage(subscribersRes.data.meta.page);
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setLoading(false);
    }
  };

  const loadArticles = async () => {
    setArticlesLoading(true);

    try {
      const response = await newsletterApi.listArticles();
      setArticles(response.data);
      setSendForm((current) => ({
        ...current,
        articleId: current.articleId || response.data[0]?.id || '',
      }));
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setArticlesLoading(false);
    }
  };

  useEffect(() => {
    void loadSubscribers({ nextPage: 1, nextSearch: '', nextStatus: 'all' });
    void loadArticles();
  }, []);

  const summary = useMemo(
    () => ({
      total: stats?.total ?? 0,
      subscribed: stats?.subscribed ?? 0,
      pending: stats?.pending ?? 0,
      unsubscribed: stats?.unsubscribed ?? 0,
    }),
    [stats],
  );

  const handleFilter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    setSearch(nextSearch);
    void loadSubscribers({
      nextPage: 1,
      nextSearch,
      nextStatus: statusFilter,
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await newsletterApi.removeSubscriber(deleteTarget.id);
      setNotice({
        type: 'success',
        message: 'Subscriber berhasil dihapus.',
      });
      setDeleteTarget(null);
      await loadSubscribers({
        nextPage: page,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);

    try {
      const response = await newsletterApi.listSubscribers({
        page: 1,
        limit: 1000,
        search: search || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
      });

      const header = ['Email', 'Status', 'Tanggal Subscribe'];
      const rows = response.data.data.map((item) => [
        item.email,
        item.status,
        new Date(item.createdAt).toISOString(),
      ]);

      const csvContent = [header, ...rows]
        .map((row) => row.map((cell) => escapeCsvValue(String(cell))).join(','))
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `newsletter-subscribers-${Date.now()}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setNotice({
        type: 'success',
        message: 'Export CSV berhasil.',
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setExporting(false);
    }
  };

  const handleSendNewsletter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let scheduleAtIso: string | undefined;
    if (sendForm.scheduleAt.trim()) {
      const parsed = new Date(sendForm.scheduleAt);
      if (Number.isNaN(parsed.getTime())) {
        setNotice({
          type: 'error',
          message: 'Format jadwal kirim tidak valid.',
        });
        return;
      }

      scheduleAtIso = parsed.toISOString();
    }

    const payload =
      composerMode === 'article'
        ? {
            articleId: sendForm.articleId,
            subject: sendForm.subject.trim() || undefined,
            scheduleAt: scheduleAtIso,
          }
        : {
            customTitle: sendForm.customTitle.trim(),
            customDescription: sendForm.customDescription.trim(),
            ctaLabel: sendForm.ctaLabel.trim(),
            ctaUrl: sendForm.ctaUrl.trim(),
            subject: sendForm.subject.trim() || undefined,
            scheduleAt: scheduleAtIso,
          };

    if (composerMode === 'article' && !sendForm.articleId) {
      setNotice({
        type: 'error',
        message: 'Pilih artikel terlebih dahulu.',
      });
      return;
    }

    if (
      composerMode === 'custom' &&
      (!payload.customTitle ||
        !payload.customDescription ||
        !payload.ctaLabel ||
        !payload.ctaUrl)
    ) {
      setNotice({
        type: 'error',
        message: 'Lengkapi semua field custom content.',
      });
      return;
    }

    setSending(true);

    try {
      const response = await newsletterApi.send(payload);
      setNotice({
        type: 'success',
        message: `${response.data.message} Target: ${response.data.totalRecipients} subscriber.`,
      });
      setSendForm((current) => ({
        ...EMPTY_SEND_FORM,
        articleId: articles[0]?.id || current.articleId,
      }));
      await loadSubscribers({
        nextPage: page,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Newsletter Management</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola subscriber, kirim buletin, dan monitor status langganan.
        </p>
      </div>

      {notice ? (
        <div
          className={`rounded-lg border px-3 py-2 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
              : 'border-red-500/30 bg-red-500/10 text-red-500'
          }`}
        >
          {notice.message}
        </div>
      ) : null}

      <section className="grid gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">Total</p>
          <p className="mt-2 text-3xl font-black text-neutral-900 dark:text-white">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">Subscribed</p>
          <p className="mt-2 text-3xl font-black text-emerald-600">{summary.subscribed}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">Pending</p>
          <p className="mt-2 text-3xl font-black text-amber-600">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs uppercase tracking-[0.14em] text-neutral-500">Unsubscribed</p>
          <p className="mt-2 text-3xl font-black text-rose-600">{summary.unsubscribed}</p>
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Send Newsletter</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Kirim newsletter sekarang atau jadwalkan pengiriman. Hanya subscriber aktif yang akan menerima email.
        </p>

        <form onSubmit={handleSendNewsletter} className="mt-4 space-y-4">
          <div className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setComposerMode('article')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                composerMode === 'article'
                  ? 'bg-white text-[#0644C0] shadow-sm dark:bg-neutral-800 dark:text-[#5ea0ff]'
                  : 'text-neutral-500'
              }`}
            >
              Pilih Artikel
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('custom')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                composerMode === 'custom'
                  ? 'bg-white text-[#0644C0] shadow-sm dark:bg-neutral-800 dark:text-[#5ea0ff]'
                  : 'text-neutral-500'
              }`}
            >
              Custom Content
            </button>
          </div>

          {composerMode === 'article' ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Artikel Published (Superadmin)</p>
              <select
                value={sendForm.articleId}
                onChange={(event) =>
                  setSendForm((current) => ({
                    ...current,
                    articleId: event.target.value,
                  }))
                }
                className="h-10 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
                disabled={sending || articlesLoading}
              >
                {articles.length === 0 ? <option value="">Tidak ada artikel</option> : null}
                {articles.map((article) => (
                  <option key={article.id} value={article.id}>
                    {article.title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                value={sendForm.customTitle}
                onChange={(event) =>
                  setSendForm((current) => ({
                    ...current,
                    customTitle: event.target.value,
                  }))
                }
                placeholder="Judul newsletter"
                disabled={sending}
              />
              <Input
                value={sendForm.ctaLabel}
                onChange={(event) =>
                  setSendForm((current) => ({
                    ...current,
                    ctaLabel: event.target.value,
                  }))
                }
                placeholder="Label CTA"
                disabled={sending}
              />
              <div className="md:col-span-2">
                <Textarea
                  value={sendForm.customDescription}
                  onChange={(event) =>
                    setSendForm((current) => ({
                      ...current,
                      customDescription: event.target.value,
                    }))
                  }
                  placeholder="Ringkasan newsletter"
                  className="min-h-[100px]"
                  disabled={sending}
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  value={sendForm.ctaUrl}
                  onChange={(event) =>
                    setSendForm((current) => ({
                      ...current,
                      ctaUrl: event.target.value,
                    }))
                  }
                  placeholder="https://..."
                  disabled={sending}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <Input
              value={sendForm.subject}
              onChange={(event) =>
                setSendForm((current) => ({
                  ...current,
                  subject: event.target.value,
                }))
              }
              placeholder="Subject email (opsional)"
              disabled={sending}
            />
            <Input
              type="datetime-local"
              value={sendForm.scheduleAt}
              onChange={(event) =>
                setSendForm((current) => ({
                  ...current,
                  scheduleAt: event.target.value,
                }))
              }
              disabled={sending}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={sending || articlesLoading}>
              {sending ? 'Memproses...' : 'Send Now'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setSendForm((current) => ({
                  ...EMPTY_SEND_FORM,
                  articleId: articles[0]?.id || current.articleId,
                }))
              }
              disabled={sending}
            >
              Reset
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Subscriber Management</h2>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleExportCsv()}
            disabled={exporting}
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </div>

        <form onSubmit={handleFilter} className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_auto]">
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Cari email subscriber"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as FilterStatus)}
            className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
          >
            <option value="all">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="subscribed">Subscribed</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
          <Button type="submit">Filter</Button>
        </form>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-neutral-100/80 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Tanggal Subscribe</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">Loading...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">Belum ada subscriber.</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-t border-neutral-200 dark:border-white/10">
                    <td className="px-4 py-3 font-medium text-neutral-900 dark:text-neutral-100">{item.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          item.status === 'subscribed'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : item.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-600'
                              : 'bg-rose-500/10 text-rose-600'
                        }`}
                      >
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                      {new Date(item.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(item)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm">
            <p className="text-neutral-500">
              Halaman {meta.page} dari {meta.totalPages} (Total {meta.total})
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() =>
                  void loadSubscribers({
                    nextPage: page - 1,
                  })
                }
              >
                Prev
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={page >= meta.totalPages || loading}
                onClick={() =>
                  void loadSubscribers({
                    nextPage: page + 1,
                  })
                }
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Hapus subscriber ${deleteTarget?.email ?? ''}?`}
        description="Subscriber akan dihapus permanen dari daftar newsletter."
        confirmLabel="Hapus"
        confirmVariant="destructive"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
