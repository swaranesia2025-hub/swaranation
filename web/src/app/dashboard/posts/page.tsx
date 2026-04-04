'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { AxiosError } from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import Navbar from '@/components/layout/Navbar';
import { ArticleContentViewer } from '@/components/post-editor/article-content-viewer';
import { ArticleRichEditor } from '@/components/post-editor/article-rich-editor';
import {
  countArticleCharacters,
  normalizeSlug,
} from '@/components/post-editor/article-editor-extensions';
import { normalizeTag, TagChipInput } from '@/components/post-editor/tag-chip-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api, { profileApi, type ProfilePostItem, uploadApi } from '@/lib/api';
import { canCreatePost } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

type PostStatus = 'DRAFT' | 'PUBLISHED';

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
};

type SlugCheckResponse = {
  slug: string;
  available: boolean;
  suggestion: string | null;
};

type SlugCheckState = {
  checking: boolean;
  available: boolean | null;
  suggestion: string | null;
  error: string | null;
};

type ComposerMode = 'write' | 'preview';
type CoverImageMode = 'url' | 'upload';

type DraftPayload = {
  title: string;
  slug: string;
  content: string;
  thumbnailUrl: string;
  categoryId: string;
  tags: string[];
  status: PostStatus;
  slugManuallyEdited: boolean;
};

const DRAFT_STORAGE_KEY = 'author-post-draft-v2';

const postSchema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter').max(180),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug wajib diisi')
    .max(220)
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda -'),
  content: z.string(),
  thumbnailUrl: z
    .string()
    .trim()
    .min(1, 'Gambar utama artikel wajib diisi')
    .refine((value) => /^https?:\/\/\S+$/i.test(value), {
      message: 'URL gambar utama tidak valid',
    }),
  categoryId: z.string().uuid('Kategori wajib dipilih'),
  tags: z.array(z.string().max(30)).max(12),
  status: z.enum(['DRAFT', 'PUBLISHED']),
});

type PostFormValues = z.infer<typeof postSchema>;

const DEFAULT_FORM_VALUES: PostFormValues = {
  title: '',
  slug: '',
  content: '',
  thumbnailUrl: '',
  categoryId: '',
  tags: [],
  status: 'DRAFT',
};

const EMPTY_SLUG_STATE: SlugCheckState = {
  checking: false,
  available: null,
  suggestion: null,
  error: null,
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

function isSlugPatternValid(slug: string): boolean {
  return /^[a-z0-9-]+$/.test(slug);
}

export default function AuthorPostsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, openAuthModal } = useAuthStore();
  const coverImageInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<ProfilePostItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [coverImageMode, setCoverImageMode] = useState<CoverImageMode>('url');
  const [editorUploading, setEditorUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [composerMode, setComposerMode] = useState<ComposerMode>('write');
  const [slugState, setSlugState] = useState<SlugCheckState>(EMPTY_SLUG_STATE);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ProfilePostItem | null>(null);

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postSchema),
    mode: 'onChange',
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const {
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = form;

  const titleValue = watch('title');
  const slugValue = watch('slug');
  const contentValue = watch('content');
  const categoryValue = watch('categoryId');
  const thumbnailUrlValue = watch('thumbnailUrl');
  const statusValue = watch('status');
  const tagsValue = watch('tags');

  const editorCharacterCount = useMemo(
    () => countArticleCharacters(contentValue),
    [contentValue],
  );

  const tagSuggestions = useMemo(
    () =>
      [...new Set(items.flatMap((post) => post.tags.map((tag) => normalizeTag(tag)).filter(Boolean)))].slice(0, 80),
    [items],
  );

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace('/');
      openAuthModal('login');
      return;
    }

    if (!canCreatePost(user?.role)) {
      router.replace('/dashboard');
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const [categoriesRes, myPostsRes] = await Promise.all([
          api.get<CategoryItem[]>('/categories'),
          profileApi.getMyPosts({ page: 1, limit: 50 }),
        ]);

        setCategories(categoriesRes.data);
        setItems(myPostsRes.data.data ?? []);

        const fallbackCategoryId = categoriesRes.data[0]?.id ?? '';
        const activeCategoryId = getValues('categoryId') || fallbackCategoryId;

        if (activeCategoryId) {
          setValue('categoryId', activeCategoryId, { shouldDirty: false });
        }

        if (!draftReady && typeof window !== 'undefined') {
          const rawDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
          if (rawDraft) {
            const draft = JSON.parse(rawDraft) as Partial<DraftPayload>;
            const restoredCategoryId =
              categoriesRes.data.find((item) => item.id === draft.categoryId)?.id ??
              activeCategoryId;

            reset({
              title: typeof draft.title === 'string' ? draft.title : '',
              slug: normalizeSlug(
                typeof draft.slug === 'string'
                  ? draft.slug
                  : typeof draft.title === 'string'
                    ? draft.title
                    : '',
              ),
              content: typeof draft.content === 'string' ? draft.content : '',
              thumbnailUrl: typeof draft.thumbnailUrl === 'string' ? draft.thumbnailUrl : '',
              categoryId: restoredCategoryId,
              tags: Array.isArray(draft.tags)
                ? draft.tags
                    .map((tag) => normalizeTag(String(tag)))
                    .filter(Boolean)
                    .slice(0, 12)
                : [],
              status: draft.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
            });
            setSlugManuallyEdited(Boolean(draft.slugManuallyEdited));
          }
        }
      } finally {
        setLoading(false);
        setDraftReady(true);
      }
    };

    void load();
  }, [
    draftReady,
    getValues,
    isAuthenticated,
    isLoading,
    openAuthModal,
    reset,
    router,
    setValue,
    user?.role,
  ]);

  const reloadPosts = async () => {
    const myPostsRes = await profileApi.getMyPosts({ page: 1, limit: 50 });
    setItems(myPostsRes.data.data ?? []);
  };

  useEffect(() => {
    if (slugManuallyEdited) {
      return;
    }

    const timer = setTimeout(() => {
      const generatedSlug = normalizeSlug(titleValue);
      setValue('slug', generatedSlug, {
        shouldDirty: Boolean(generatedSlug),
        shouldValidate: false,
      });
    }, 320);

    return () => clearTimeout(timer);
  }, [titleValue, slugManuallyEdited, setValue]);

  useEffect(() => {
    const currentSlug = slugValue.trim();

    if (!currentSlug) {
      setSlugState(EMPTY_SLUG_STATE);
      return;
    }

    if (!isSlugPatternValid(currentSlug)) {
      setSlugState({
        checking: false,
        available: false,
        suggestion: null,
        error: 'Slug hanya boleh huruf kecil, angka, dan tanda -',
      });
      return;
    }

    let canceled = false;
    const timer = setTimeout(async () => {
      setSlugState((prev) => ({ ...prev, checking: true, error: null }));
      const localSlug = currentSlug;

      try {
        const response = await api.get<SlugCheckResponse>('/posts/slug/check', {
          params: {
            value: localSlug,
            excludeId: editingId ?? undefined,
          },
        });

         if (canceled) {
           return;
         }

         setSlugState({
           checking: false,
           available: response.data.available,
           suggestion: response.data.suggestion,
           error: null,
         });

         if (!response.data.available) {
           const suggestionText = response.data.suggestion
             ? `Slug sudah dipakai. Coba ${response.data.suggestion}.`
             : 'Slug sudah dipakai.';
           setError('slug', { type: 'manual', message: suggestionText });
         } else if (errors.slug?.type === 'manual') {
           clearErrors('slug');
         }
       } catch (error) {
         const axiosError = error as AxiosError;
         if (axiosError.code === 'ERR_CANCELED' || canceled) {
           return;
         }

         setSlugState({
           checking: false,
           available: null,
           suggestion: null,
           error: 'Gagal mengecek slug saat ini.',
         });
       }
     }, 460);

     return () => {
       canceled = true;
       clearTimeout(timer);
     };
   }, [clearErrors, editingId, errors.slug?.type, setError, slugValue]);

  useEffect(() => {
    if (!draftReady || editingId || typeof window === 'undefined') {
      return;
    }

    const timer = setTimeout(() => {
      const values = getValues();
      const hasMeaningfulDraft =
        values.title.trim().length > 0 ||
        values.slug.trim().length > 0 ||
        values.thumbnailUrl.trim().length > 0 ||
        values.tags.length > 0 ||
        countArticleCharacters(values.content) > 0;

      if (!hasMeaningfulDraft) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        setLastSavedAt(null);
        return;
      }

      const draftPayload: DraftPayload = {
        ...values,
        slugManuallyEdited,
      };

      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
      setLastSavedAt(new Date());
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    categoryValue,
    contentValue,
    draftReady,
    editingId,
    getValues,
    slugManuallyEdited,
    slugValue,
    statusValue,
    tagsValue,
    thumbnailUrlValue,
    titleValue,
  ]);

  const resetComposer = (categoryIdOverride?: string) => {
    const nextCategoryId =
      categoryIdOverride ?? getValues('categoryId') ?? categories[0]?.id ?? '';

    reset({
      ...DEFAULT_FORM_VALUES,
      categoryId: nextCategoryId,
    });

    setEditingId(null);
    setComposerMode('write');
    setCoverImageMode('url');
    setCoverUploadError(null);
    setSlugManuallyEdited(false);
    setSlugState(EMPTY_SLUG_STATE);
    setSubmitError(null);
    clearErrors();
  };

  const startEdit = (post: ProfilePostItem) => {
    const fallbackCategory = categories[0]?.id ?? getValues('categoryId') ?? '';

    reset({
      title: post.title,
      slug: post.slug,
      content: '',
      thumbnailUrl: post.thumbnailUrl ?? '',
      categoryId: post.category?.id ?? fallbackCategory,
      tags: post.tags,
      status: post.status,
    });

    setEditingId(post.id);
    setComposerMode('write');
    setCoverImageMode('url');
    setCoverUploadError(null);
    setSlugManuallyEdited(true);
    setSubmitError(null);
    setSlugState(EMPTY_SLUG_STATE);
  };

  const uploadCoverImage = async (file: File) => {
    if (saving) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setCoverUploadError('File harus berupa gambar.');
      return;
    }

    setCoverUploadError(null);
    setCoverUploading(true);

    try {
      const uploadedUrl = await uploadApi.uploadImage(file);
      setValue('thumbnailUrl', uploadedUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      clearErrors('thumbnailUrl');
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

  const quickSetStatus = async (post: ProfilePostItem, status: PostStatus) => {
    await api.patch(`/posts/${post.id}`, { status });
    await reloadPosts();
  };

  const removePost = async (post: ProfilePostItem) => {
    setConfirmDelete(post);
  };

  const confirmDeletePost = async () => {
    if (!confirmDelete) return;
    await api.delete(`/posts/${confirmDelete.id}`);
    setConfirmDelete(null);
    await reloadPosts();
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!canCreatePost(user?.role)) {
      return;
    }

    setSubmitError(null);

    const contentLength = countArticleCharacters(values.content);

    if (!editingId && contentLength < 20) {
      setError('content', {
        type: 'manual',
        message: 'Konten artikel minimal 20 karakter.',
      });
      return;
    }

    if (editingId && contentLength > 0 && contentLength < 20) {
      setError('content', {
        type: 'manual',
        message: 'Jika mengubah konten, minimal 20 karakter.',
      });
      return;
    }

    if (slugState.available === false) {
      setError('slug', {
        type: 'manual',
        message: 'Slug belum tersedia. Ubah slug atau gunakan saran.',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: values.title.trim(),
        slug: values.slug.trim(),
        thumbnailUrl: values.thumbnailUrl.trim(),
        categoryId: values.categoryId,
        tags: values.tags.map((tag) => normalizeTag(tag)).filter(Boolean),
        status: values.status,
      };

      if (editingId) {
        const updatePayload = {
          ...payload,
          ...(contentLength >= 20 ? { content: values.content } : {}),
        };

        await api.patch(`/posts/${editingId}`, updatePayload);
      } else {
        await api.post('/posts', {
          ...payload,
          content: values.content,
        });
      }

      await reloadPosts();
      resetComposer(values.categoryId);

      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
      setLastSavedAt(null);
    } catch (error) {
      setSubmitError(mapAxiosMessage(error));
    } finally {
      setSaving(false);
    }
  });

  if (isLoading || !isAuthenticated || !canCreatePost(user?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="w-10 h-10 border-4 border-[#0644C0]/20 border-t-[#0644C0] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e6eefc_0%,_#f8fafc_42%,_#eef4fb_100%)] text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#3d63b9]">Create Article</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Tulis artikel seperti platform blog profesional
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Rich editor modern dengan inline image, auto slug, tag chips, dan autosave.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-[#0644C0]/40 hover:text-[#0644C0]"
          >
            Kembali ke Dashboard
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? 'Edit Artikel' : 'Draft Artikel Baru'}
                </h2>
                <p className="text-xs text-slate-500">
                  {editingId
                    ? 'Konten opsional saat edit. Kosongkan editor jika hanya update metadata.'
                    : 'Tulis konten minimal 20 karakter untuk publish atau simpan draft.'}
                </p>
              </div>
              <div className="inline-flex rounded-full border border-slate-200 bg-transparent p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setComposerMode('write')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    composerMode === 'write'
                      ? 'bg-white text-[#0644C0] shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Write
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setComposerMode('preview')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    composerMode === 'preview'
                      ? 'bg-white text-[#0644C0] shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Preview
                </Button>
              </div>
            </div>

            <Form {...form}>
              <form className="space-y-5" onSubmit={(event) => void onSubmit(event)}>
              <input
                ref={coverImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void handleCoverFilePick(event)}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Judul Artikel
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Contoh: Belajar Next.js untuk Pemula"
                        className="h-11 rounded-xl border-slate-200 px-4 text-base font-semibold"
                        disabled={saving}
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          setValue('title', event.target.value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Slug
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="belajar-nextjs-untuk-pemula"
                          className="h-11 rounded-xl border-slate-200 px-4"
                          disabled={saving}
                          {...field}
                          onChange={(event) => {
                            setSlugManuallyEdited(true);
                            const val = normalizeSlug(event.target.value);
                            field.onChange(val);
                            setValue('slug', val, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }}
                        />
                      </FormControl>
                      {errors.slug ? <FormMessage /> : (
                        <p
                          className={`text-xs ${
                            slugState.checking
                              ? 'text-slate-500'
                              : slugState.available === true
                                ? 'text-emerald-600'
                                : slugState.available === false
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                          }`}
                        >
                          {slugState.checking
                            ? 'Mengecek ketersediaan slug...'
                            : slugState.error
                              ? slugState.error
                              : slugState.available === true
                                ? 'Slug tersedia'
                                : slugState.available === false
                                  ? `Slug sudah dipakai${
                                      slugState.suggestion ? `, saran: ${slugState.suggestion}` : ''
                                    }`
                                  : 'Slug akan dibuat otomatis dari judul (bisa diedit manual).'}
                        </p>
                      )}
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="thumbnailUrl"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Gambar Utama Artikel
                      </FormLabel>
                      
                      <div className="inline-flex rounded-full border border-slate-200 bg-transparent p-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCoverImageMode('url')}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            coverImageMode === 'url'
                              ? 'bg-white text-[#0644C0] shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          URL
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCoverImageMode('upload')}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            coverImageMode === 'upload'
                              ? 'bg-white text-[#0644C0] shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Upload Cloudinary
                        </Button>
                      </div>

                      {coverImageMode === 'url' ? (
                        <FormControl>
                          <Input
                            placeholder="https://example.com/main-cover.jpg"
                            className="h-11 rounded-xl border-slate-200 px-4"
                            disabled={saving || coverUploading}
                            {...field}
                            onChange={(event) => {
                              field.onChange(event);
                              setValue('thumbnailUrl', event.target.value, {
                                shouldDirty: true,
                                shouldValidate: true,
                              });
                              if (coverUploadError) {
                                setCoverUploadError(null);
                              }
                            }}
                          />
                        </FormControl>
                      ) : (
                        <div className="space-y-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => coverImageInputRef.current?.click()}
                            disabled={saving || coverUploading}
                            className="h-10 rounded-full px-4"
                          >
                            {coverUploading ? 'Uploading...' : 'Upload Gambar Utama'}
                          </Button>
                          {field.value ? (
                            <p className="text-xs text-slate-500">URL cloudinary tersimpan: {field.value}</p>
                          ) : (
                            <p className="text-xs text-slate-500">Belum ada gambar yang diupload.</p>
                          )}
                        </div>
                      )}

                      {field.value ? (
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-transparent">
                          <img
                            src={field.value}
                            alt="Preview gambar utama"
                            className="h-36 w-full object-cover"
                          />
                        </div>
                      ) : null}

                      {coverUploadError ? <p className="text-xs text-rose-600">{coverUploadError}</p> : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Kategori
                      </FormLabel>
                      <Select
                        disabled={saving}
                        onValueChange={(val) => {
                          const value = val ?? '';
                          field.onChange(value);
                          setValue('categoryId', value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
                            <SelectValue placeholder="Pilih Kategori" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Status
                      </FormLabel>
                      <Select
                        disabled={saving}
                        onValueChange={(val) => {
                          const value = (val ?? 'DRAFT') as PostStatus;
                          field.onChange(value);
                          setValue('status', value, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
                            <SelectValue placeholder="Pilih Status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="DRAFT">DRAFT</SelectItem>
                          <SelectItem value="PUBLISHED">PUBLISHED</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Tags
                    </FormLabel>
                    <FormControl>
                      <TagChipInput
                        value={field.value}
                        suggestions={tagSuggestions}
                        disabled={saving}
                        onChange={(nextTags) => {
                          const normalized = nextTags
                            .map((tag) => normalizeTag(tag))
                            .filter(Boolean)
                            .slice(0, 12);
                          field.onChange(normalized);
                          setValue('tags', normalized, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Konten Artikel
                      </FormLabel>
                      <span className="text-xs text-slate-500">{editorCharacterCount} karakter</span>
                    </div>

                    <FormControl>
                      {composerMode === 'write' ? (
                        <ArticleRichEditor
                          value={field.value}
                          disabled={saving}
                          onUploadStateChange={setEditorUploading}
                          onChange={(nextContent) => {
                            field.onChange(nextContent);
                            setValue('content', nextContent, {
                              shouldDirty: true,
                              shouldValidate: false,
                            });
                            clearErrors('content');
                          }}
                        />
                      ) : (
                        <div className="rounded-2xl border border-slate-200 bg-white p-3">
                          {editorCharacterCount > 0 ? (
                            <ArticleContentViewer content={field.value} />
                          ) : (
                            <p className="rounded-xl border border-dashed border-slate-200 bg-transparent p-6 text-center text-sm text-slate-500">
                              Belum ada konten untuk dipreview.
                            </p>
                          )}
                        </div>
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {submitError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {submitError}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  disabled={saving || coverUploading || editorUploading || slugState.checking}
                  className="h-10 rounded-full px-5"
                >
                  {saving ? 'Menyimpan...' : editingId ? 'Update Artikel' : 'Publikasikan Artikel'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (editingId) {
                      resetComposer();
                      return;
                    }

                    if (typeof window !== 'undefined') {
                      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                    }
                    resetComposer();
                    setLastSavedAt(null);
                  }}
                  disabled={saving}
                  className="h-10 rounded-full px-5"
                >
                  {editingId ? 'Batal Edit' : 'Bersihkan Draft'}
                </Button>
              </div>
            </form>
            </Form>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold">Status Editor</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <ul className="space-y-2 text-xs text-muted-foreground">
                  <li className="flex items-center justify-between">
                    <span>Slug check</span>
                    <span className="font-semibold text-foreground">
                      {slugState.checking
                        ? 'Checking'
                        : slugState.available === true
                          ? 'Available'
                          : slugState.available === false
                            ? 'Unavailable'
                            : 'Idle'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Cover image upload</span>
                    <span className="font-semibold text-foreground">
                      {coverUploading ? 'Uploading...' : 'Ready'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Editor image upload</span>
                    <span className="font-semibold text-foreground">
                      {editorUploading ? 'Uploading...' : 'Ready'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Autosave</span>
                    <span className="font-semibold text-foreground">
                      {editingId
                        ? 'Disabled saat edit'
                        : lastSavedAt
                          ? `Tersimpan ${lastSavedAt.toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : 'Belum ada draft'}
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold">Tips Menulis</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <ul className="space-y-2 text-xs text-muted-foreground list-disc list-inside">
                  <li>Gunakan heading untuk struktur artikel yang jelas.</li>
                  <li>Sisipkan inline image di titik cerita yang relevan.</li>
                  <li>Tambahkan caption singkat agar konteks gambar kuat.</li>
                  <li>Pakai tag spesifik untuk mempermudah discoverability.</li>
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>

        <section className="mt-8 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-slate-900">Artikel Saya</h2>
            <p className="text-xs text-slate-500">{items.length} artikel ditemukan</p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-transparent">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Post</th>
                  <th className="px-4 py-3 text-left font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">Komentar</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Loading...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Belum ada artikel.
                    </td>
                  </tr>
                ) : (
                  items.map((post) => (
                    <tr key={post.id} className="border-t border-slate-200">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-slate-900">{post.title}</p>
                        <p className="text-xs text-slate-500">/{post.slug}</p>
                      </td>
                      <td className="px-4 py-3 align-top">{post.category?.name ?? '-'}</td>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                            post.status === 'PUBLISHED'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : 'bg-amber-500/10 text-amber-600'
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top">{post._count.comments}</td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex justify-end gap-2">
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                          >
                            <a href={`/posts/${post.slug}`} target="_blank" rel="noreferrer">
                              Lihat
                            </a>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                            onClick={() => startEdit(post)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                            onClick={() =>
                              void quickSetStatus(
                                post,
                                post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                              )
                            }
                          >
                            {post.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                            onClick={() => void removePost(post)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* ConfirmDialog — replaces browser confirm() */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Hapus artikel "${confirmDelete?.title ?? ''}"?`}
        description="Tindakan ini akan menghapus artikel secara permanen dan tidak dapat dibatalkan."
        confirmLabel="Hapus Artikel"
        confirmVariant="destructive"
        onConfirm={() => void confirmDeletePost()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
