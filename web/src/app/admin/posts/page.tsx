'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import api, { uploadApi } from '@/lib/api';

type PostStatus = 'DRAFT' | 'PUBLISHED';
type CoverImageMode = 'url' | 'upload';

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
};

type PostItem = {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  views: number;
  uniqueViews: number;
  viewEvents: number;
  status: PostStatus;
  createdAt: string;
  publishedAt: string | null;
  tags: string[];
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: {
    username: string;
  };
  _count: {
    comments: number;
    likes?: number;
    bookmarks?: number;
  };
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

type PostForm = {
  title: string;
  slug: string;
  content: string;
  thumbnailUrl: string;
  categoryId: string;
  tags: string;
  status: PostStatus;
};

const EMPTY_FORM: PostForm = {
  title: '',
  slug: '',
  content: '',
  thumbnailUrl: '',
  categoryId: '',
  tags: '',
  status: 'DRAFT',
};

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');

export default function AdminPostsPage() {
  const coverImageInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<PostItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<PostItem>['meta'] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [coverImageMode, setCoverImageMode] = useState<CoverImageMode>('url');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PostForm>(EMPTY_FORM);
  const [searchTerm, setSearchTerm] = useState('');

  const loadCategories = async () => {
    const res = await api.get<CategoryItem[]>('/categories');
    setCategories(res.data);
    if (!form.categoryId && res.data.length > 0) {
      setForm((s) => ({ ...s, categoryId: res.data[0].id }));
    }
  };

  const loadPosts = async (nextPage = page, query = searchTerm) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<PostItem>>('/admin/posts', {
        params: { page: nextPage, limit: 10, ...(query ? { search: query } : {}) },
      });
      setItems(res.data.data);
      setMeta(res.data.meta);
      setPage(res.data.meta.page);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
    void loadPosts(1, '');
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void loadPosts(1, searchTerm);
  };

  const toPayload = () => ({
    title: form.title.trim(),
    slug: form.slug.trim() || undefined,
    thumbnailUrl: form.thumbnailUrl.trim(),
    categoryId: form.categoryId,
    tags: form.tags
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean),
    status: form.status,
  });

  const uploadCoverImage = async (file: File) => {
    if (saving) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setCoverUploadError('File harus berupa gambar.');
      return;
    }

    setCoverUploadError(null);
    setFormError(null);
    setCoverUploading(true);

    try {
      const uploadedUrl = await uploadApi.uploadImage(file);
      setForm((current) => ({
        ...current,
        thumbnailUrl: uploadedUrl,
      }));
      setCoverImageMode('upload');
    } catch {
      setCoverUploadError('Upload gambar utama gagal. Silakan coba lagi.');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleCoverFilePick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadCoverImage(file);
    event.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!editingId) {
      setFormError('Mode create artikel dinonaktifkan di halaman ini.');
      return;
    }

    const trimmedThumbnail = form.thumbnailUrl.trim();
    if (!trimmedThumbnail) {
      setFormError('Gambar utama artikel wajib diisi.');
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(trimmedThumbnail)) {
      setFormError('URL gambar utama tidak valid.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const basePayload = toPayload();
      const trimmedContent = form.content.trim();

      const updatePayload = {
        ...basePayload,
        ...(trimmedContent ? { content: trimmedContent } : {}),
      };
      await api.patch(`/admin/posts/${editingId}`, updatePayload);

      setForm((s) => ({ ...EMPTY_FORM, categoryId: s.categoryId || categories[0]?.id || '' }));
      setEditingId(null);
      await loadPosts(page);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (post: PostItem) => {
    setEditingId(post.id);
    setCoverImageMode('url');
    setCoverUploadError(null);
    setFormError(null);
    setForm({
      title: post.title,
      slug: post.slug,
      content: '',
      thumbnailUrl: post.thumbnailUrl ?? '',
      categoryId: post.category.id,
      tags: post.tags.join(', '),
      status: post.status,
    });
  };

  const quickSetStatus = async (post: PostItem, status: PostStatus) => {
    await api.patch(`/admin/posts/${post.id}`, { status });
    await loadPosts(page);
  };

  const removePost = async (post: PostItem) => {
    if (!confirm(`Hapus artikel ${post.title}?`)) return;
    await api.delete(`/admin/posts/${post.id}`);
    await loadPosts(page);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Post Management</h1>
        <p className="text-sm text-neutral-500 mt-1">Kelola artikel: edit metadata, publish/unpublish, dan hapus.</p>
      </div>

      {editingId ? (
        <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-4 space-y-3">
          <input
            ref={coverImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void handleCoverFilePick(event)}
          />

          <div className="grid md:grid-cols-2 gap-3">
            <input
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="Judul artikel"
              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
              required
            />
            <input
              value={form.slug}
              onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))}
              placeholder="Slug (opsional)"
              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            />
          </div>

          <textarea
            value={form.content}
            onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))}
            placeholder="Isi baru (minimal 20 karakter). Kosongkan jika hanya update status/kategori/tags."
            className="w-full h-32 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
          />

          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Gambar Utama Artikel
              </p>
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
                  value={form.thumbnailUrl}
                  onChange={(e) => {
                    setForm((s) => ({ ...s, thumbnailUrl: e.target.value }));
                    if (coverUploadError) {
                      setCoverUploadError(null);
                    }
                    if (formError) {
                      setFormError(null);
                    }
                  }}
                  placeholder="https://example.com/main-cover.jpg"
                  className="w-full rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                  disabled={saving || coverUploading}
                />
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => coverImageInputRef.current?.click()}
                    disabled={saving || coverUploading}
                    className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm font-semibold hover:border-[#0644C0]/50 disabled:opacity-60"
                  >
                    {coverUploading ? 'Uploading...' : 'Upload Gambar Utama'}
                  </button>
                  <p className="text-xs text-neutral-500 break-all">
                    {form.thumbnailUrl
                      ? `URL cloudinary: ${form.thumbnailUrl}`
                      : 'Belum ada gambar yang diupload.'}
                  </p>
                </div>
              )}

              {coverUploadError ? <p className="text-xs text-red-500">{coverUploadError}</p> : null}
            </div>
            <input
              value={form.tags}
              onChange={(e) => setForm((s) => ({ ...s, tags: e.target.value }))}
              placeholder="Tags dipisah koma"
              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            />
          </div>

          {form.thumbnailUrl ? (
            <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-neutral-900/60">
              <img
                src={form.thumbnailUrl}
                alt="Preview gambar utama"
                className="h-44 w-full object-cover"
              />
            </div>
          ) : null}

          {formError ? (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500">
              {formError}
            </div>
          ) : null}

          <div className="grid md:grid-cols-2 gap-3">
            <select
              value={form.categoryId}
              onChange={(e) => setForm((s) => ({ ...s, categoryId: e.target.value }))}
              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
              required
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as PostStatus }))}
              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving || coverUploading}
              className="px-4 py-2 rounded-lg bg-[#22c1d6] text-neutral-950 font-bold text-sm hover:bg-[#1da9bd] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Update Post'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setCoverImageMode('url');
                setCoverUploadError(null);
                setFormError(null);
                setForm((s) => ({ ...EMPTY_FORM, categoryId: s.categoryId || categories[0]?.id || '' }));
              }}
              className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-white/10 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-neutral-900/30 p-4">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            Form create artikel telah dinonaktifkan di halaman superadmin.
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Pilih artikel dari tabel, lalu klik tombol Edit untuk memperbarui konten atau metadata.
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <form className="flex w-full md:w-1/2 gap-2" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            placeholder="Cari judul, konten, atau tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#0644C0] hover:bg-[#0644C0]/90 text-white dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
          >
            Cari
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              void loadPosts(1, '');
            }}
            className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 dark:border-white/10 dark:hover:bg-white/5 text-neutral-700 dark:text-neutral-300 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
          >
            Reset
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 overflow-x-auto">
        <table className="w-full text-sm whitespace-nowrap">
          <thead className="bg-neutral-100/80 dark:bg-white/5">
            <tr>
              <th className="text-left px-4 py-3">Post</th>
              <th className="text-left px-4 py-3">Kategori</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Views</th>
              <th className="text-left px-4 py-3">Unique</th>
              <th className="text-left px-4 py-3">Events</th>
              <th className="text-left px-4 py-3">Likes</th>
              <th className="text-left px-4 py-3">Saves</th>
              <th className="text-left px-4 py-3">Komentar</th>
              <th className="text-right px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-neutral-500">Loading...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-neutral-500">Belum ada post.</td>
              </tr>
            ) : (
              items.map((post) => (
                <tr key={post.id} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{post.title}</p>
                    <p className="text-xs text-neutral-500">/{post.slug}</p>
                  </td>
                  <td className="px-4 py-3">{post.category.name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${post.status === 'PUBLISHED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {post.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post.views ?? 0)}</td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post.uniqueViews ?? 0)}</td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post.viewEvents ?? 0)}</td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post._count.likes ?? 0)}</td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post._count.bookmarks ?? 0)}</td>
                  <td className="px-4 py-3">{NUMBER_FORMAT.format(post._count.comments ?? 0)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/preview/${post.id}`}
                        target="_blank"
                        className="px-2 py-1 rounded-md border text-blue-600 border-blue-200 dark:border-blue-900/30 text-xs"
                      >
                        Preview
                      </Link>
                      <a
                        href={`/posts/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-1 rounded-md border border-neutral-200 dark:border-white/10 text-xs"
                      >
                        Detail
                      </a>
                      <button onClick={() => startEdit(post)} className="px-2 py-1 rounded-md border border-neutral-200 dark:border-white/10 text-xs">Edit</button>
                      <button
                        onClick={() => void quickSetStatus(post, post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}
                        className="px-2 py-1 rounded-md border border-neutral-200 dark:border-white/10 text-xs"
                      >
                        {post.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button onClick={() => void removePost(post)} className="px-2 py-1 rounded-md border border-red-500/30 text-red-500 text-xs">Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-neutral-500">Page {meta.page} / {meta.totalPages}</p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => void loadPosts(page - 1)}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/10 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => void loadPosts(page + 1)}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/10 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
