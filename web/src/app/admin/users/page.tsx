'use client';

import type { AxiosError } from 'axios';
import { FormEvent, useEffect, useState } from 'react';
import api from '@/lib/api';

type RoleValue = 'USER' | 'AUTHOR' | 'SUPERADMIN';

type AdminUser = {
  id: string;
  email: string;
  username: string;
  role: RoleValue;
  isBanned: boolean;
  bannedReason: string | null;
  createdAt: string;
  profile: {
    avatarUrl: string | null;
  } | null;
  _count: {
    posts: number;
    comments: number;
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

type ActionNotice = {
  type: 'success' | 'error';
  message: string;
};

type CreateUserForm = {
  username: string;
  email: string;
  password: string;
  role: RoleValue;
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

const ROLES: RoleValue[] = ['USER', 'AUTHOR', 'SUPERADMIN'];

export default function AdminUsersPage() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginatedResponse<AdminUser>['meta'] | null>(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleValue | ''>('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserForm>({
    username: '',
    email: '',
    password: '',
    role: 'USER',
  });

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = setTimeout(() => {
      setNotice(null);
    }, 4200);

    return () => clearTimeout(timer);
  }, [notice]);

  const load = async (nextPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<AdminUser>>('/admin/users', {
        params: {
          page: nextPage,
          limit: 15,
          search: search || undefined,
          role: role || undefined,
        },
      });
      setItems(res.data.data);
      setMeta(res.data.meta);
      setPage(res.data.meta.page);
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(1);
  }, []);

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    void load(1);
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();

    setCreating(true);
    try {
      await api.post('/admin/users', {
        username: createForm.username.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
      });

      setCreateForm((current) => ({
        ...current,
        username: '',
        email: '',
        password: '',
      }));

      setNotice({
        type: 'success',
        message: 'User baru berhasil dibuat.',
      });

      await load(1);
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateRole = async (id: string, nextRole: RoleValue) => {
    try {
      await api.patch(`/admin/users/${id}/role`, { role: nextRole });
      setNotice({
        type: 'success',
        message: 'Role user berhasil diperbarui.',
      });
      await load(page);
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    }
  };

  const handleBanToggle = async (user: AdminUser) => {
    try {
      if (user.isBanned) {
        await api.patch(`/admin/users/${user.id}/unban`);
        setNotice({
          type: 'success',
          message: `User ${user.username} berhasil di-unban.`,
        });
      } else {
        await api.patch(`/admin/users/${user.id}/ban`, {
          reason: 'Banned by superadmin',
        });
        setNotice({
          type: 'success',
          message: `User ${user.username} berhasil di-ban.`,
        });
      }

      await load(page);
    } catch (error) {
      setNotice({
        type: 'error',
        message: mapAxiosMessage(error),
      });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">User Management</h1>
        <p className="text-sm text-neutral-500 mt-1">Kelola akun, role, dan status pengguna.</p>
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

      <form
        onSubmit={handleCreateUser}
        className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-4 space-y-3"
      >
        <p className="text-sm font-bold text-neutral-900 dark:text-white">Create User (Superadmin)</p>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            value={createForm.username}
            onChange={(e) => setCreateForm((s) => ({ ...s, username: e.target.value }))}
            placeholder="Username"
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            required
            minLength={3}
            maxLength={30}
            disabled={creating}
          />
          <input
            type="email"
            value={createForm.email}
            onChange={(e) => setCreateForm((s) => ({ ...s, email: e.target.value }))}
            placeholder="Email"
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            required
            disabled={creating}
          />
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            type="password"
            value={createForm.password}
            onChange={(e) => setCreateForm((s) => ({ ...s, password: e.target.value }))}
            placeholder="Password"
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            required
            minLength={8}
            maxLength={100}
            disabled={creating}
          />
          <select
            value={createForm.role}
            onChange={(e) => setCreateForm((s) => ({ ...s, role: e.target.value as RoleValue }))}
            className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            disabled={creating}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">
            Password wajib minimal 8 karakter dan harus mengandung huruf besar, huruf kecil, serta angka.
          </p>
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-[#22c1d6] text-neutral-950 px-4 py-2 text-sm font-bold hover:bg-[#1da9bd] disabled:opacity-60"
          >
            {creating ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>

      <form onSubmit={handleFilter} className="flex flex-col md:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari username/email"
          className="flex-1 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole((e.target.value as RoleValue) || '')}
          className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
        >
          <option value="">Semua Role</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <button type="submit" className="rounded-lg bg-[#22c1d6] text-neutral-950 px-4 py-2 text-sm font-bold hover:bg-[#1da9bd]">
          Filter
        </button>
      </form>

      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100/80 dark:bg-white/5">
            <tr>
              <th className="text-left px-4 py-3">User</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Post</th>
              <th className="text-left px-4 py-3">Komentar</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">Loading...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">Tidak ada data user.</td>
              </tr>
            ) : (
              items.map((user) => (
                <tr key={user.id} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{user.username}</p>
                    <p className="text-xs text-neutral-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        user.role === 'SUPERADMIN'
                          ? 'bg-red-500/10 text-red-500'
                          : user.role === 'AUTHOR'
                            ? 'bg-[#22c1d6]/10 text-[#22c1d6]'
                            : 'bg-neutral-500/10 text-neutral-500'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">{user._count.posts}</td>
                  <td className="px-4 py-3">{user._count.comments}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${user.isBanned ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                      {user.isBanned ? 'BANNED' : 'ACTIVE'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <select
                        value={user.role}
                        onChange={(e) => void handleUpdateRole(user.id, e.target.value as RoleValue)}
                        className="rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900 px-2 py-1 text-xs"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => void handleBanToggle(user)}
                        className="rounded-md border border-neutral-200 dark:border-white/10 px-2 py-1 text-xs font-semibold hover:border-[#22c1d6]/60"
                      >
                        {user.isBanned ? 'Unban' : 'Ban'}
                      </button>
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
              onClick={() => void load(page - 1)}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/10 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => void load(page + 1)}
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
