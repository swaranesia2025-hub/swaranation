import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Karir | urgenz.blog',
  description: 'Bergabunglah bersama kami di tim urgenz.blog',
};

export default function KarirPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-12">
            <h1 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
              Karir
            </h1>
            
            <p className="mb-8 text-lg text-slate-600 dark:text-neutral-400">
              Bergabung bersama kami di Urgenz Media Network.
            </p>
            
            <div className="my-10 rounded-xl bg-slate-50 p-6 dark:bg-neutral-950">
              <h3 className="mb-2 text-xl font-semibold dark:text-neutral-200">Posisi Tersedia</h3>
              <p className="text-slate-500 dark:text-neutral-500">
                Saat ini belum ada lowongan baru yang dibuka. Silakan cek kembali halaman ini nanti.
              </p>
            </div>
            
            <p className="text-sm text-slate-500 dark:text-neutral-500 mt-4 border-t border-slate-200 dark:border-white/10 pt-8">
              Kirimkan CV terbaru ke <a href="mailto:urgenzindonesia@gmail.com" className="font-semibold text-[#0644C0] hover:underline dark:text-blue-500">urgenzindonesia@gmail.com</a>
            </p>
          </div>
        </Container>
      </main>

      <SiteFooter groups={[]} socialLinks={[]} />
    </div>
  );
}
