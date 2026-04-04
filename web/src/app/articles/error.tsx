'use client';

import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';

type ArticlesErrorProps = {
  reset: () => void;
};

export default function ArticlesError({ reset }: ArticlesErrorProps) {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <Navbar />
      <main className="py-16">
        <Container>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-semibold text-slate-900">
              Terjadi kesalahan saat memuat artikel
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Silakan coba lagi. Jika masalah berlanjut, periksa koneksi API.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="mt-4 rounded-xl bg-[#0644C0] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
            >
              Coba lagi
            </button>
          </div>
        </Container>
      </main>
    </div>
  );
}
