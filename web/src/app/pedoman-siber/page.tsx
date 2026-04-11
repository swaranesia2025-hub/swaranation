import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pedoman Media Siber | urgenz.blog',
  description: 'Pedoman Media Siber untuk pelaporan berita di urgenz.blog',
};

export default function PedomanMediaSiberPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-12">
            <h1 className="mb-8 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
              Pedoman Media Siber
            </h1>
            
            <div className="prose-slate prose max-w-none dark:prose-invert">
              <p>
                Kemerdekaan berpendapat, kemerdekaan berekspresi, dan kemerdekaan pers adalah hak asasi manusia yang dilindungi Pancasila, Undang-Undang Dasar 1945, dan Deklarasi Universal Hak Asasi Manusia PBB. Keberadaan media siber di Indonesia juga merupakan bagian dari kemerdekaan berpendapat, kemerdekaan berekspresi, dan kemerdekaan pers.
              </p>
              
              <h3>1. Ruang Lingkup</h3>
              <p>
                Pedoman ini berlaku untuk semua produk jurnalistik maupun semua interaksi oleh pengguna di dalam platform kami.
              </p>
              
              <h3>2. Verifikasi dan Keberimbangan</h3>
              <p>
                Setiap bentuk berita atau laporan mengedepankan prinsip keberimbangan (cover both sides) sebagai asas utama dalam jurnalistik.
              </p>
              
              <h3>3. Pedoman Etika</h3>
              <p>
                Media siber dilarang memuat isi yang berbau bohong, fitnah, sadis, provokatif, serta tidak memuat konten materi keadaan yang menghina/mendiskiriminasi berdasar perbedaan suku, agama, ras, dan antar golongan (SARA).
              </p>
            </div>
          </div>
        </Container>
      </main>

      <SiteFooter groups={[]} socialLinks={[]} />
    </div>
  );
}
