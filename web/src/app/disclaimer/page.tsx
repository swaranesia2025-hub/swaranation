import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Disclaimer | urgenz.blog',
  description: 'Penyangkalan (Disclaimer) pada penggunaan urgenz.blog',
};

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-12">
            <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
              Disclaimer (Penyangkalan)
            </h1>
            
            <div className="prose prose-slate max-w-none dark:prose-invert">
              <p>Segala informasi yang disediakan di situs <strong>urgenz.blog</strong> ditujukan untuk tujuan informasi umum saja.</p>
              
              <h3>Akurasi Informasi</h3>
              <p>Kami berupaya keras memberikan konten yang akurat, namun demikian kami tidak menjamin sepenuhnya perihal ketepatan akan setiap tulisan opini, serta interpretasi maupun komentar tulisan opini di kolom komentar. Pembaca bergantung sepenuhnya kepada referensi yang diberikan dengan risikonya sendiri.</p>

              <h3>Pandangan dalam Konten</h3>
              <p>Artikel dengan tipe Opini adalah sepenuhnya merupakan tanggung jawab penulis/kontributor yang mempublikasikannya, dan belum tentu mencerminkan posisi penerbitan resmi redaksi Urgenz Blog. Segala tindakan hukum yang mungkin timbul dari penulis pihak ketiga berada di luar tanggung jawab Urgenz Media.</p>
              
              <h3>Tautan Eksternal</h3>
              <p>Platform ini memuat tautan (referensi hyperlink) ke situs-situs eksternal yang di luar kendali urgenz. Pengunjung dimohon berhati-hati terhadap kebijakan privasi situs eksternal ini karena kami tidak memikul tanggung jawab perihal integritas layanan yang diluar dari batas domain web ini.</p>
            </div>
          </div>
        </Container>
      </main>

      <SiteFooter groups={[]} socialLinks={[]} />
    </div>
  );
}
