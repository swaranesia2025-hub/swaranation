'use client';

import type { AxiosError } from 'axios';
import Link from 'next/link';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import api, { eventsApi, uploadApi } from '@/lib/api';
import type { ApiEventDetail, ApiEventSummary } from '@/types/blog';
import { Skeleton } from '@/components/ui/skeleton';

type CoverImageMode = 'url' | 'upload';

type EventForm = {
  title: string;
  slug: string;
  description: string;
  coverImage: string;
  isPublished: boolean;
};

type AdminPostOption = {
  id: string;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
};

type PaginatedResponse<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const EMPTY_FORM: EventForm = {
  title: '',
  slug: '',
  description: '',
  coverImage: '',
  isPublished: false,
};

const MAX_EVENT_IMAGES = 20;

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

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');

export default function AdminEventsPage() {
  const coverImageInputRef = useRef<HTMLInputElement | null>(null);
  const galleryImageInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<ApiEventSummary[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<ApiEventSummary>['meta'] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [articleLoading, setArticleLoading] = useState(false);
  const [articleSaving, setArticleSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<ApiEventDetail | null>(null);
  const [form, setForm] = useState<EventForm>(EMPTY_FORM);
  const [coverImageMode, setCoverImageMode] = useState<CoverImageMode>('url');

  const [manualImageUrl, setManualImageUrl] = useState('');
  const [manualImageCaption, setManualImageCaption] = useState('');
  const [manualImageOrder, setManualImageOrder] = useState('');

  const [articleSearch, setArticleSearch] = useState('');
  const [articleOptions, setArticleOptions] = useState<AdminPostOption[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const loadEvents = async (nextPage = page) => {
    setLoading(true);
    try {
      const response = await eventsApi.getAll({
        page: nextPage,
        limit: 10,
      });

      setItems(response.data.data);
      setMeta(response.data.meta);
      setPage(response.data.meta.page);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setLoading(false);
    }
  };

  const loadEventDetail = async (slug: string) => {
    setLoadingDetail(true);
    try {
      const response = await eventsApi.getBySlug(slug);
      const event = response.data;

      setEditingId(event.id);
      setEditingEvent(event);
      setForm({
        title: event.title,
        slug: event.slug,
        description: event.description,
        coverImage: event.coverImage,
        isPublished: event.isPublished,
      });
      setManualImageUrl('');
      setManualImageCaption('');
      setManualImageOrder('');
      setFeedback(null);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  const refreshEditingEvent = async (slug?: string) => {
    const targetSlug = slug ?? editingEvent?.slug;

    if (!targetSlug) {
      return;
    }

    await Promise.all([loadEventDetail(targetSlug), loadEvents(page)]);
  };

  const loadArticleOptions = async (searchTerm: string) => {
    if (!editingId) {
      return;
    }

    setArticleLoading(true);
    try {
      const response = await api.get<PaginatedResponse<AdminPostOption>>('/admin/posts', {
        params: {
          page: 1,
          limit: 20,
          search: searchTerm.trim() || undefined,
        },
      });

      setArticleOptions(response.data.data);
    } catch {
      setArticleOptions([]);
    } finally {
      setArticleLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents(1);
  }, []);

  useEffect(() => {
    if (!editingId) {
      return;
    }

    const timer = window.setTimeout(() => {
      void loadArticleOptions(articleSearch);
    }, 320);

    return () => {
      window.clearTimeout(timer);
    };
  }, [editingId, articleSearch]);

  const uploadCoverImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFeedback({
        type: 'error',
        message: 'File harus berupa gambar.',
      });
      return;
    }

    setCoverUploading(true);

    try {
      const uploadedUrl = await uploadApi.uploadImage(file);
      setForm((current) => ({
        ...current,
        coverImage: uploadedUrl,
      }));
      setCoverImageMode('upload');
      setFeedback({
        type: 'success',
        message: 'Upload cover event berhasil.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setCoverUploading(false);
    }
  };

  const handleCoverFilePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadCoverImage(file);
    event.target.value = '';
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setFeedback({ type: 'error', message: 'Judul event wajib diisi.' });
      return;
    }

    if (!form.description.trim() || form.description.trim().length < 10) {
      setFeedback({
        type: 'error',
        message: 'Deskripsi event minimal 10 karakter.',
      });
      return;
    }

    if (!form.coverImage.trim()) {
      setFeedback({ type: 'error', message: 'Cover image wajib diisi.' });
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(form.coverImage.trim())) {
      setFeedback({
        type: 'error',
        message: 'URL cover image tidak valid.',
      });
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        coverImage: form.coverImage.trim(),
        isPublished: form.isPublished,
      };

      if (editingId) {
        const response = await eventsApi.update(editingId, payload);
        setFeedback({ type: 'success', message: 'Event berhasil diperbarui.' });
        await refreshEditingEvent(response.data.slug);
      } else {
        const response = await eventsApi.create(payload);
        setFeedback({ type: 'success', message: 'Event baru berhasil dibuat.' });
        await loadEvents(1);
        await loadEventDetail(response.data.slug);
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (item: ApiEventSummary) => {
    if (!confirm(`Hapus event ${item.title}?`)) {
      return;
    }

    try {
      await eventsApi.remove(item.id);
      if (editingId === item.id) {
        setEditingId(null);
        setEditingEvent(null);
        setForm(EMPTY_FORM);
      }
      setFeedback({ type: 'success', message: 'Event berhasil dihapus.' });
      await loadEvents(page);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    }
  };

  const handleUploadGalleryFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];

    if (!editingEvent || !editingId || files.length === 0) {
      return;
    }

    if (editingEvent.images.length + files.length > MAX_EVENT_IMAGES) {
      setFeedback({
        type: 'error',
        message: `Maksimal ${MAX_EVENT_IMAGES} gambar per event.`,
      });
      event.target.value = '';
      return;
    }

    setGalleryUploading(true);

    try {
      const uploadedUrls: string[] = [];

      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          throw new Error('Semua file gallery harus berupa gambar.');
        }

        const url = await uploadApi.uploadImage(file);
        uploadedUrls.push(url);
      }

      const maxOrder =
        editingEvent.images.length > 0
          ? Math.max(...editingEvent.images.map((image) => image.order))
          : -1;

      await eventsApi.addImages(editingId, {
        images: uploadedUrls.map((url, index) => ({
          imageUrl: url,
          order: maxOrder + index + 1,
        })),
      });

      setFeedback({ type: 'success', message: 'Gallery event berhasil diperbarui.' });
      await refreshEditingEvent();
    } catch (error) {
      const message = error instanceof Error ? error.message : mapAxiosMessage(error);
      setFeedback({ type: 'error', message });
    } finally {
      setGalleryUploading(false);
      event.target.value = '';
    }
  };

  const handleAddManualImage = async () => {
    if (!editingId || !editingEvent) {
      return;
    }

    if (editingEvent.images.length >= MAX_EVENT_IMAGES) {
      setFeedback({
        type: 'error',
        message: `Maksimal ${MAX_EVENT_IMAGES} gambar per event.`,
      });
      return;
    }

    const imageUrl = manualImageUrl.trim();
    if (!imageUrl) {
      setFeedback({ type: 'error', message: 'URL gambar gallery wajib diisi.' });
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(imageUrl)) {
      setFeedback({ type: 'error', message: 'URL gambar gallery tidak valid.' });
      return;
    }

    const orderValue = manualImageOrder.trim();
    const parsedOrder = orderValue.length > 0 ? Number(orderValue) : undefined;

    if (parsedOrder !== undefined && (!Number.isInteger(parsedOrder) || parsedOrder < 0)) {
      setFeedback({ type: 'error', message: 'Order gambar harus bilangan >= 0.' });
      return;
    }

    setGalleryUploading(true);

    try {
      await eventsApi.addImages(editingId, {
        images: [
          {
            imageUrl,
            caption: manualImageCaption.trim() || undefined,
            order: parsedOrder,
          },
        ],
      });

      setManualImageUrl('');
      setManualImageCaption('');
      setManualImageOrder('');
      setFeedback({ type: 'success', message: 'Gambar gallery berhasil ditambahkan.' });
      await refreshEditingEvent();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleRemoveImage = async (imageId: string) => {
    if (!editingId) {
      return;
    }

    try {
      await eventsApi.removeImage(imageId);
      setFeedback({ type: 'success', message: 'Gambar berhasil dihapus.' });
      await refreshEditingEvent();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    }
  };

  const handleAddArticle = async () => {
    if (!editingId || !selectedArticleId) {
      return;
    }

    setArticleSaving(true);

    try {
      await eventsApi.addArticle(editingId, { articleId: selectedArticleId });
      setSelectedArticleId('');
      setFeedback({ type: 'success', message: 'Artikel berhasil ditambahkan ke event.' });
      await refreshEditingEvent();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setArticleSaving(false);
    }
  };

  const handleRemoveArticle = async (relationId: string) => {
    if (!editingId) {
      return;
    }

    setArticleSaving(true);

    try {
      await eventsApi.removeArticle(relationId);
      setFeedback({ type: 'success', message: 'Artikel berhasil dilepas dari event.' });
      await refreshEditingEvent();
    } catch (error) {
      setFeedback({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setArticleSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <input
        ref={coverImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleCoverFilePick(event)}
      />

      <input
        ref={galleryImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        multiple
        onChange={(event) => void handleUploadGalleryFiles(event)}
      />

      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Events Management</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola landing event, album foto, dan artikel terkait.
        </p>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-3 py-2 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
              : 'border-red-500/30 bg-red-500/10 text-red-500'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            placeholder="Judul event"
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
            required
          />
          <input
            value={form.slug}
            onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))}
            placeholder="Slug (opsional, auto-generate jika kosong)"
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
          />
        </div>

        <textarea
          value={form.description}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
          placeholder="Deskripsi lengkap event"
          className="mt-3 h-32 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
          required
        />

        <div className="mt-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Cover Event</p>

          <div className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setCoverImageMode('url')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                coverImageMode === 'url'
                  ? 'bg-white text-[#0644C0] shadow-sm dark:bg-neutral-800 dark:text-[#5ea0ff]'
                  : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              URL
            </button>
            <button
              type="button"
              onClick={() => setCoverImageMode('upload')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                coverImageMode === 'upload'
                  ? 'bg-white text-[#0644C0] shadow-sm dark:bg-neutral-800 dark:text-[#5ea0ff]'
                  : 'text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              Upload Cloudinary
            </button>
          </div>

          {coverImageMode === 'url' ? (
            <input
              value={form.coverImage}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  coverImage: event.target.value,
                }))
              }
              placeholder="https://example.com/cover-event.jpg"
              className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
              disabled={saving || coverUploading}
              required
            />
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => coverImageInputRef.current?.click()}
                disabled={saving || coverUploading}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-semibold hover:border-[#0644C0]/50 disabled:opacity-60 dark:border-white/10 dark:bg-neutral-900"
              >
                {coverUploading ? 'Uploading...' : 'Upload Cover Event'}
              </button>
              <p className="text-xs text-neutral-500 break-all">
                {form.coverImage ? `URL cover: ${form.coverImage}` : 'Belum ada cover event.'}
              </p>
            </div>
          )}

          {form.coverImage ? (
            <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-neutral-900/60">
              <img src={form.coverImage} alt="Preview cover event" className="h-48 w-full object-cover" />
            </div>
          ) : null}
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <select
            value={form.isPublished ? 'published' : 'draft'}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                isPublished: event.target.value === 'published',
              }))
            }
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving || coverUploading}
              className="rounded-lg bg-[#22c1d6] px-4 py-2 text-sm font-bold text-neutral-950 hover:bg-[#1da9bd] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
            </button>

            {editingId ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setEditingEvent(null);
                  setForm(EMPTY_FORM);
                  setManualImageUrl('');
                  setManualImageCaption('');
                  setManualImageOrder('');
                  setSelectedArticleId('');
                  setArticleSearch('');
                }}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-sm dark:border-white/10"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-neutral-900/40">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-neutral-100/80 dark:bg-white/5">
            <tr>
              <th className="px-4 py-3 text-left">Event</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Created</th>
              <th className="px-4 py-3 text-left">Artikel</th>
              <th className="px-4 py-3 text-left">Gambar</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="border-t border-neutral-200 dark:border-white/10">
                  <td colSpan={6} className="px-4 py-3">
                    <Skeleton className="h-12 w-full" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  Belum ada event.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">{item.title}</p>
                    <p className="text-xs text-neutral-500">/{item.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        item.isPublished
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-amber-500/15 text-amber-600'
                      }`}
                    >
                      {item.isPublished ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                    {new Date(item.createdAt).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                    {NUMBER_FORMAT.format(item.articleCount)}
                  </td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                    {NUMBER_FORMAT.format(item.imageCount)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void loadEventDetail(item.slug)}
                        className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-white/10"
                      >
                        Edit
                      </button>
                      <Link
                        href={`/events/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-white/10"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDeleteEvent(item)}
                        className="rounded-md border border-red-500/30 px-2 py-1 text-xs text-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <p className="text-neutral-500">
            Halaman {meta.page} dari {meta.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => void loadEvents(page - 1)}
              className="rounded-lg border border-neutral-200 px-3 py-1.5 disabled:opacity-50 dark:border-white/10"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages || loading}
              onClick={() => void loadEvents(page + 1)}
              className="rounded-lg border border-neutral-200 px-3 py-1.5 disabled:opacity-50 dark:border-white/10"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {editingId ? (
        <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-neutral-900 dark:text-white">Gallery Event</h2>
              <p className="text-sm text-neutral-500">
                Upload multiple image, tambah caption, dan hapus gambar event.
              </p>
            </div>

            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
              {editingEvent ? `${editingEvent.images.length}/${MAX_EVENT_IMAGES} gambar` : '-'}
            </div>
          </div>

          {loadingDetail ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => galleryImageInputRef.current?.click()}
                  disabled={galleryUploading}
                  className="rounded-lg border border-neutral-200 px-3 py-2 text-sm font-semibold hover:border-[#0644C0]/50 disabled:opacity-60 dark:border-white/10"
                >
                  {galleryUploading ? 'Uploading...' : 'Upload Banyak Gambar'}
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_130px_auto]">
                <input
                  value={manualImageUrl}
                  onChange={(event) => setManualImageUrl(event.target.value)}
                  placeholder="https://example.com/gallery.jpg"
                  className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
                />
                <input
                  value={manualImageCaption}
                  onChange={(event) => setManualImageCaption(event.target.value)}
                  placeholder="Caption (opsional)"
                  className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
                />
                <input
                  value={manualImageOrder}
                  onChange={(event) => setManualImageOrder(event.target.value)}
                  placeholder="Order"
                  className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
                />
                <button
                  type="button"
                  onClick={() => void handleAddManualImage()}
                  disabled={galleryUploading}
                  className="rounded-lg bg-[#22c1d6] px-4 py-2 text-sm font-bold text-neutral-950 hover:bg-[#1da9bd] disabled:opacity-60"
                >
                  Add Image
                </button>
              </div>

              {editingEvent && editingEvent.images.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {editingEvent.images
                    .slice()
                    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
                    .map((image) => (
                      <div
                        key={image.id}
                        className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-neutral-900/60"
                      >
                        <img src={image.imageUrl} alt={image.caption ?? 'Event image'} className="h-40 w-full object-cover" />
                        <div className="space-y-2 p-3">
                          <p className="line-clamp-2 text-xs text-neutral-600 dark:text-neutral-300">
                            {image.caption || 'Tanpa caption'}
                          </p>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                              Order {image.order}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleRemoveImage(image.id)}
                              className="rounded-md border border-red-500/30 px-2 py-1 text-xs text-red-500"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-neutral-900/30">
                  Belum ada gambar.
                </div>
              )}
            </>
          )}
        </section>
      ) : null}

      {editingId ? (
        <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <div>
            <h2 className="text-lg font-black text-neutral-900 dark:text-white">Artikel dalam Event</h2>
            <p className="text-sm text-neutral-500">Cari artikel, tambahkan, lalu kelola relasi artikel-event.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <input
              value={articleSearch}
              onChange={(event) => setArticleSearch(event.target.value)}
              placeholder="Cari artikel..."
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
            />

            <select
              value={selectedArticleId}
              onChange={(event) => setSelectedArticleId(event.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900"
            >
              <option value="">Pilih artikel</option>
              {articleOptions.map((article) => (
                <option key={article.id} value={article.id}>
                  {article.title} ({article.status})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleAddArticle()}
              disabled={!selectedArticleId || articleSaving || articleLoading}
              className="rounded-lg bg-[#22c1d6] px-4 py-2 text-sm font-bold text-neutral-950 hover:bg-[#1da9bd] disabled:opacity-60"
            >
              Add Artikel
            </button>
          </div>

          {articleLoading ? <Skeleton className="h-10 w-full" /> : null}

          {editingEvent && editingEvent.articles.length > 0 ? (
            <div className="space-y-2">
              {editingEvent.articles.map((relation) => (
                <div
                  key={relation.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-white/10 dark:bg-neutral-900/60"
                >
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {relation.article.title}
                    </p>
                    <p className="text-xs text-neutral-500">/{relation.article.slug}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/posts/${relation.article.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-white/10"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleRemoveArticle(relation.id)}
                      disabled={articleSaving}
                      className="rounded-md border border-red-500/30 px-2 py-1 text-xs text-red-500 disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-neutral-900/30">
              Belum ada artikel.
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
