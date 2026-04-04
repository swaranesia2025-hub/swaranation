'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { BadgeCheck, FilePenLine, ShieldCheck, UserCircle2 } from 'lucide-react';

type RoleCard = {
  role: 'USER' | 'AUTHOR' | 'SUPERADMIN';
  summary: string;
  capabilities: string[];
  icon: LucideIcon;
  accentClass: string;
};

const ROLE_CARDS: RoleCard[] = [
  {
    role: 'USER',
    summary: 'Role default untuk pengguna login dengan akses konsumsi konten dan pengelolaan akun pribadi.',
    capabilities: ['Membaca artikel publik', 'Kelola profil & bookmark', 'Akses dashboard pengguna'],
    icon: UserCircle2,
    accentClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  {
    role: 'AUTHOR',
    summary: 'Role penulis untuk membuat dan mengelola konten sendiri secara mandiri.',
    capabilities: ['Semua akses USER', 'Buat/edit artikel pribadi', 'Kelola status draft/publish'],
    icon: FilePenLine,
    accentClass: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
  {
    role: 'SUPERADMIN',
    summary: 'Role tertinggi untuk administrasi platform dan manajemen pengguna.',
    capabilities: ['Semua akses AUTHOR', 'Akses dashboard superadmin', 'Kelola user, kategori, dan kebijakan'],
    icon: ShieldCheck,
    accentClass: 'border-orange-200 bg-orange-50 text-orange-700',
  },
];

const ROLE_COLUMNS = ['USER', 'AUTHOR', 'SUPERADMIN'] as const;

type RoleColumn = (typeof ROLE_COLUMNS)[number];

type AccessMatrixRow = {
  feature: string;
} & Record<RoleColumn, boolean>;

const ACCESS_MATRIX: AccessMatrixRow[] = [
  {
    feature: 'Membaca artikel publik',
    USER: true,
    AUTHOR: true,
    SUPERADMIN: true,
  },
  {
    feature: 'Kelola profil & bookmark',
    USER: true,
    AUTHOR: true,
    SUPERADMIN: true,
  },
  {
    feature: 'Buat/edit artikel pribadi',
    USER: false,
    AUTHOR: true,
    SUPERADMIN: true,
  },
  {
    feature: 'Akses dashboard superadmin',
    USER: false,
    AUTHOR: false,
    SUPERADMIN: true,
  },
  {
    feature: 'Kelola role user lain',
    USER: false,
    AUTHOR: false,
    SUPERADMIN: true,
  },
];

const ACCESS_RULES = [
  'Hak akses mengikuti role yang tersimpan pada akun login.',
  'Role SUPERADMIN mencakup manajemen user dan panel superadmin.',
  'Role AUTHOR difokuskan untuk produksi serta pengelolaan konten.',
  'Perubahan role hanya dapat dilakukan dari modul manajemen user superadmin.',
];

export default function AdminRoleAccessPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-neutral-900/40">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Access Governance</p>
        <h1 className="mt-2 text-2xl font-black text-neutral-900 dark:text-white">Role & Hak Akses</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          Halaman ini khusus superadmin untuk memantau dan menjelaskan model role platform. Sistem saat ini
          hanya menggunakan tiga role: USER, AUTHOR, dan SUPERADMIN.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/admin/users"
            className="rounded-lg bg-[#22c1d6] px-4 py-2 text-sm font-bold text-neutral-950 transition-colors hover:bg-[#1da9bd]"
          >
            Kelola Role User
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {ROLE_CARDS.map((roleCard) => {
          const Icon = roleCard.icon;

          return (
            <article
              key={roleCard.role}
              className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-neutral-900/40"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${roleCard.accentClass}`}
                >
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">{roleCard.role}</p>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{roleCard.summary}</p>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {roleCard.capabilities.map((capability) => (
                  <li key={capability} className="flex items-start gap-2 text-sm text-neutral-700 dark:text-neutral-200">
                    <BadgeCheck className="mt-[1px] size-4 shrink-0 text-[#22c1d6]" />
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-xl font-black text-neutral-900 dark:text-white">Matriks Hak Akses</h2>
        <p className="mt-1 text-sm text-neutral-500">Checklist kemampuan berdasarkan role yang aktif di sistem.</p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-neutral-100 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Fitur</th>
                {ROLE_COLUMNS.map((column) => (
                  <th key={column} className="px-4 py-3 text-center font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ACCESS_MATRIX.map((row) => (
                <tr key={row.feature} className="border-t border-neutral-200 dark:border-white/10">
                  <td className="px-4 py-3 text-neutral-700 dark:text-neutral-200">{row.feature}</td>
                  {ROLE_COLUMNS.map((column) => (
                    <td key={`${row.feature}-${column}`} className="px-4 py-3 text-center">
                      {row[column] ? (
                        <span className="inline-flex rounded-full bg-[#22c1d6]/10 px-2.5 py-1 text-xs font-semibold text-[#22c1d6]">
                          Ya
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-400">
                          Tidak
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-xl font-black text-neutral-900 dark:text-white">Aturan Implementasi</h2>
        <ul className="mt-3 space-y-2">
          {ACCESS_RULES.map((rule) => (
            <li key={rule} className="flex items-start gap-2 text-sm text-neutral-700 dark:text-neutral-200">
              <BadgeCheck className="mt-[1px] size-4 shrink-0 text-[#22c1d6]" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
