import type { Metadata } from 'next';
import { Suspense } from 'react';
import SavedPageClient from '@/components/saved/SavedPageClient';

export const metadata: Metadata = {
  title: 'Artikel Tersimpan | urgenz.blog',
  description: 'Lihat daftar artikel yang Anda simpan untuk dibaca nanti.',
};

export default function SavedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f7fb] dark:bg-neutral-950" />}>
      <SavedPageClient />
    </Suspense>
  );
}
