'use client';

import { FormEvent, useEffect, useState } from 'react';
import api from '@/lib/api';

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count: {
    posts: number;
  };
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
};

const EMPTY_FORM: CategoryForm = {
  name: '',
  slug: '',
  description: '',
};

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<CategoryItem[]>('/categories');
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || undefined,
      };

      if (editingId) {
        await api.patch(`/categories/${editingId}`, payload);
      } else {
        await api.post('/categories', payload);
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: CategoryItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      slug: item.slug,
      description: item.description ?? '',
    });
  };

  const handleDelete = async (item: CategoryItem) => {
    if (!confirm(`Hapus kategori ${item.name}?`)) return;
    await api.delete(`/categories/${item.id}`);
    await load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Category Management</h1>
        <p className="text-sm text-neutral-500 mt-1">Tambah dan kelola kategori artikel blog.</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-4 space-y-3">
        <div className="grid md:grid-cols-2 gap-3">
          <input
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
            placeholder="Nama kategori"
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            required
          />
          <input
            value={form.slug}
            onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))}
            placeholder="Slug kategori"
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            required
          />
        </div>
        <textarea
          value={form.description}
          onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
          placeholder="Deskripsi kategori"
          className="w-full h-20 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
        />

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#22c1d6] text-neutral-950 font-bold text-sm hover:bg-[#1da9bd] disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-white/10 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100/80 dark:bg-white/5">
            <tr>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Slug</th>
              <th className="text-left px-4 py-3">Posts</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">Loading...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">Belum ada kategori.</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-neutral-500">{item.description ?? '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-500">{item.slug}</td>
                  <td className="px-4 py-3">{item._count.posts}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => startEdit(item)}
                        className="px-2 py-1 rounded-md border border-neutral-200 dark:border-white/10 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => void handleDelete(item)}
                        className="px-2 py-1 rounded-md border border-red-500/30 text-red-500 text-xs"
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
    </div>
  );
}
