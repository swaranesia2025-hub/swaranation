'use client';

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { AxiosError } from 'axios';
import { CalendarIcon, Plus, Search } from 'lucide-react';
import { adsApi, uploadApi } from '@/lib/api';
import type { ApiAd, ApiAdPlacement } from '@/types/blog';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

type AdminAdsResponse = {
  data: ApiAd[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type PlacementFilter = 'all' | ApiAdPlacement;
type StatusFilter = 'all' | 'active' | 'inactive';

type AdFormState = {
  title: string;
  image: string;
  description: string;
  redirectUrl: string;
  placement: ApiAdPlacement;
  isActive: boolean;
  startDate: string;
  endDate: string;
};

type ToastState = {
  id: number;
  type: 'success' | 'error';
  message: string;
};

const EMPTY_FORM: AdFormState = {
  title: '',
  image: '',
  description: '',
  redirectUrl: '',
  placement: 'post_detail',
  isActive: true,
  startDate: '',
  endDate: '',
};

const PLACEMENT_OPTIONS: Array<{ value: ApiAdPlacement; label: string }> = [
  { value: 'post_detail', label: 'Post Detail' },
  { value: 'tag_page', label: 'Tag Page' },
];

function mapPlacementLabel(placement: ApiAdPlacement) {
  return placement === 'post_detail' ? 'Post Detail' : 'Tag Page';
}

function dateToInputValue(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function inputValueToDate(value: string) {
  if (!value) {
    return undefined;
  }

  const [yearRaw, monthRaw, dayRaw] = value.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return undefined;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return undefined;
  }

  return parsed;
}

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

function DatePickerField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled: boolean;
}) {
  const selectedDate = inputValueToDate(value);

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">{label}</p>
      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                className="h-10 w-full justify-start text-left font-normal"
              />
            }
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value || 'Pilih tanggal'}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(nextDate) => onChange(nextDate ? dateToInputValue(nextDate) : '')}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !value}
          onClick={() => onChange('')}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}

export default function AdminAdsPage() {
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<ApiAd[]>([]);
  const [meta, setMeta] = useState<AdminAdsResponse['meta'] | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [placementFilter, setPlacementFilter] = useState<PlacementFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<ApiAd | null>(null);
  const [form, setForm] = useState<AdFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiAd | null>(null);
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const pushToast = (type: ToastState['type'], message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setToasts((current) => [...current, { id, type, message }]);

    setTimeout(() => {
      setToasts((current) => current.filter((entry) => entry.id !== id));
    }, 3600);
  };

  const load = async ({
    nextPage = page,
    nextSearch = search,
    nextPlacement = placementFilter,
    nextStatus = statusFilter,
  }: {
    nextPage?: number;
    nextSearch?: string;
    nextPlacement?: PlacementFilter;
    nextStatus?: StatusFilter;
  } = {}) => {
    setLoading(true);
    try {
      const response = await adsApi.getAll({
        page: nextPage,
        limit: 12,
        search: nextSearch || undefined,
        placement: nextPlacement === 'all' ? undefined : nextPlacement,
        isActive:
          nextStatus === 'all' ? undefined : nextStatus === 'active',
      });

      setItems(response.data.data);
      setMeta(response.data.meta);
      setPage(response.data.meta.page);
    } catch (error) {
      pushToast('error', mapAxiosMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load({
      nextPage: 1,
      nextSearch: '',
      nextPlacement: 'all',
      nextStatus: 'all',
    });
  }, []);

  const activeSummary = useMemo(
    () => ({
      total: meta?.total ?? items.length,
      active: items.filter((item) => item.isActive).length,
      inactive: items.filter((item) => !item.isActive).length,
    }),
    [items, meta],
  );

  const handleApplyFilters = (event: FormEvent) => {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    setSearch(nextSearch);
    void load({ nextPage: 1, nextSearch });
  };

  const openCreateForm = () => {
    setEditingAd(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (ad: ApiAd) => {
    setEditingAd(ad);
    setForm({
      title: ad.title,
      image: ad.image,
      description: ad.description ?? '',
      redirectUrl: ad.redirectUrl,
      placement: ad.placement,
      isActive: ad.isActive,
      startDate: ad.startDate ? ad.startDate.slice(0, 10) : '',
      endDate: ad.endDate ? ad.endDate.slice(0, 10) : '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFormError('File harus berupa gambar.');
      return;
    }

    setUploadingImage(true);
    setFormError(null);

    try {
      const imageUrl = await uploadApi.uploadImage(file);
      setForm((current) => ({ ...current, image: imageUrl }));
      pushToast('success', 'Upload gambar berhasil.');
    } catch (error) {
      setFormError(mapAxiosMessage(error));
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePickImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await handleImageUpload(file);
    event.target.value = '';
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();

    const startDate = inputValueToDate(form.startDate);
    const endDate = inputValueToDate(form.endDate);

    if (!form.title.trim()) {
      setFormError('Judul iklan wajib diisi.');
      return;
    }

    if (!form.image.trim()) {
      setFormError('Gambar iklan wajib diisi.');
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(form.image.trim())) {
      setFormError('URL gambar iklan tidak valid.');
      return;
    }

    if (!form.redirectUrl.trim()) {
      setFormError('Redirect URL wajib diisi.');
      return;
    }

    if (!/^https?:\/\/\S+$/i.test(form.redirectUrl.trim())) {
      setFormError('Redirect URL tidak valid.');
      return;
    }

    if (startDate && endDate && endDate.getTime() < startDate.getTime()) {
      setFormError('Tanggal akhir tidak boleh lebih kecil dari tanggal mulai.');
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const payload = {
        title: form.title.trim(),
        image: form.image.trim(),
        description: form.description.trim() || undefined,
        redirectUrl: form.redirectUrl.trim(),
        placement: form.placement,
        isActive: form.isActive,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };

      if (editingAd) {
        await adsApi.update(editingAd.id, payload);
        pushToast('success', 'Iklan berhasil diperbarui.');
      } else {
        await adsApi.create(payload);
        pushToast('success', 'Iklan baru berhasil ditambahkan.');
      }

      setFormOpen(false);
      setEditingAd(null);
      setForm(EMPTY_FORM);
      await load({ nextPage: page });
    } catch (error) {
      setFormError(mapAxiosMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: ApiAd) => {
    try {
      await adsApi.update(ad.id, { isActive: !ad.isActive });
      pushToast('success', `Iklan ${ad.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`);
      await load({ nextPage: page });
    } catch (error) {
      pushToast('error', mapAxiosMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await adsApi.remove(deleteTarget.id);
      pushToast('success', 'Iklan berhasil dihapus.');
      setDeleteTarget(null);
      await load({ nextPage: page });
    } catch (error) {
      pushToast('error', mapAxiosMessage(error));
    }
  };

  return (
    <div className="space-y-5">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handlePickImage(event)}
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Ads Management</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Kelola banner iklan untuk Post Detail dan Tag Page.
          </p>
        </div>

        <Button type="button" onClick={openCreateForm} className="inline-flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Tambah Iklan
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Total Ads</p>
          <p className="mt-2 text-3xl font-black text-neutral-900 dark:text-white">{activeSummary.total}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Active</p>
          <p className="mt-2 text-3xl font-black text-emerald-600">{activeSummary.active}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Inactive</p>
          <p className="mt-2 text-3xl font-black text-amber-600">{activeSummary.inactive}</p>
        </div>
      </div>

      <form onSubmit={handleApplyFilters} className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari judul atau URL iklan"
              className="pl-8"
            />
          </div>

          <select
            value={placementFilter}
            onChange={(event) => setPlacementFilter(event.target.value as PlacementFilter)}
            className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
          >
            <option value="all">Semua Placement</option>
            {PLACEMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
          >
            <option value="all">Semua Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <Button type="submit">Terapkan</Button>
        </div>
      </form>

      <div className="rounded-xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-neutral-900/40 overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-neutral-100/80 dark:bg-white/5">
            <tr>
              <th className="px-4 py-3 text-left">Ad</th>
              <th className="px-4 py-3 text-left">Placement</th>
              <th className="px-4 py-3 text-left">Periode</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="border-t border-neutral-200 dark:border-white/10">
                  <td colSpan={5} className="px-4 py-3">
                    <Skeleton className="h-14 w-full" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                  Belum ada iklan. Tambahkan iklan baru untuk mulai menampilkan banner.
                </td>
              </tr>
            ) : (
              items.map((ad) => (
                <tr key={ad.id} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={ad.image}
                        alt={ad.title}
                        className="h-16 w-24 rounded-lg object-cover border border-neutral-200 dark:border-white/10"
                      />
                      <div>
                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">{ad.title}</p>
                        <p className="text-xs text-neutral-500 line-clamp-2">{ad.description || 'Tanpa deskripsi'}</p>
                        <a
                          href={ad.redirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex text-xs font-semibold text-[#0644C0] hover:underline"
                        >
                          {ad.redirectUrl}
                        </a>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{mapPlacementLabel(ad.placement)}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                    <p>Start: {ad.startDate ? ad.startDate.slice(0, 10) : '-'}</p>
                    <p>End: {ad.endDate ? ad.endDate.slice(0, 10) : '-'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={ad.isActive}
                      onClick={() => void handleToggleActive(ad)}
                      className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                        ad.isActive ? 'bg-emerald-500/80' : 'bg-neutral-300 dark:bg-neutral-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                          ad.isActive ? 'translate-x-7' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <p className="mt-1 text-xs font-semibold text-neutral-500">
                      {ad.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8"
                        onClick={() => openEditForm(ad)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className="h-8"
                        onClick={() => setDeleteTarget(ad)}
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

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <p className="text-neutral-500">
            Halaman {meta.page} dari {meta.totalPages} (Total {meta.total} ads)
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => void load({ nextPage: page - 1 })}
            >
              Prev
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={page >= meta.totalPages || loading}
              onClick={() => void load({ nextPage: page + 1 })}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl p-0">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle>{editingAd ? 'Edit Ads' : 'Tambah Ads Baru'}</DialogTitle>
            <DialogDescription>
              Atur konten iklan, placement, periode tayang, dan status aktif.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 px-5 pb-5">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Judul</p>
                <Input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Contoh: Promo Produk X"
                  disabled={saving || uploadingImage}
                  required
                />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Placement</p>
                <select
                  value={form.placement}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      placement: event.target.value as ApiAdPlacement,
                    }))
                  }
                  className="h-10 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
                  disabled={saving || uploadingImage}
                >
                  {PLACEMENT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Gambar Ads</p>
              <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_180px]">
                <Input
                  value={form.image}
                  onChange={(event) => setForm((current) => ({ ...current, image: event.target.value }))}
                  placeholder="https://..."
                  disabled={saving || uploadingImage}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={saving || uploadingImage}
                >
                  {uploadingImage ? 'Uploading...' : 'Upload Image'}
                </Button>
              </div>
              {form.image ? (
                <img
                  src={form.image}
                  alt="Preview ads"
                  className="mt-2 h-40 w-full rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                />
              ) : null}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Description (opsional)</p>
              <Textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Deskripsi singkat iklan"
                disabled={saving || uploadingImage}
                className="min-h-[96px]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Redirect URL</p>
              <Input
                value={form.redirectUrl}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    redirectUrl: event.target.value,
                  }))
                }
                placeholder="https://target-landing-page.com"
                disabled={saving || uploadingImage}
                required
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <DatePickerField
                label="Start Date (opsional)"
                value={form.startDate}
                onChange={(nextValue) => setForm((current) => ({ ...current, startDate: nextValue }))}
                disabled={saving || uploadingImage}
              />
              <DatePickerField
                label="End Date (opsional)"
                value={form.endDate}
                onChange={(nextValue) => setForm((current) => ({ ...current, endDate: nextValue }))}
                disabled={saving || uploadingImage}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 dark:border-white/10">
              <div>
                <p className="text-sm font-semibold">Status Iklan</p>
                <p className="text-xs text-neutral-500">Aktifkan/nonaktifkan iklan tanpa menghapus data.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.isActive}
                onClick={() => setForm((current) => ({ ...current, isActive: !current.isActive }))}
                className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                  form.isActive ? 'bg-emerald-500/80' : 'bg-neutral-300 dark:bg-neutral-700'
                }`}
                disabled={saving || uploadingImage}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    form.isActive ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {formError ? (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500">
                {formError}
              </div>
            ) : null}

            <DialogFooter className="px-0 pb-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFormOpen(false);
                  setEditingAd(null);
                  setForm(EMPTY_FORM);
                  setFormError(null);
                }}
                disabled={saving || uploadingImage}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || uploadingImage}>
                {saving ? 'Saving...' : editingAd ? 'Update Ads' : 'Create Ads'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`Hapus iklan "${deleteTarget?.title ?? ''}"?`}
        description="Data iklan akan dihapus permanen dan tidak dapat dikembalikan."
        confirmLabel="Hapus Iklan"
        confirmVariant="destructive"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />

      <div className="fixed right-4 top-4 z-[80] space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`min-w-[260px] rounded-lg border px-3 py-2 text-sm shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
                : 'border-red-500/30 bg-red-500/10 text-red-500'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}
