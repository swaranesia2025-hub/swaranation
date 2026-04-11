import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Redaksi | urgenz.blog',
  description: 'Susunan keredaksian portal berita urgenz.blog',
};

export default function RedaksiPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-12">
            <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
              Redaksi
            </h1>
            
            <div className="prose prose-slate max-w-none dark:prose-invert">
              <p>
                Susunan Redaksi urgenz.blog berkomitmen untuk menyajikan informasi yang akurat, berimbang, dan tepercaya.
              </p>
              
              <h3>Pemimpin Redaksi</h3>
              <p>Redaktur Utama</p>
              
              <h3>Editor Senior</h3>
              <p>Tim Editor Berpengalaman</p>
              
              <p className="mt-8 italic text-slate-500">
                Daftar redaksi masih dalam tahap pembaharuan menyesuaikan struktur tim terbaru.
              </p>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
