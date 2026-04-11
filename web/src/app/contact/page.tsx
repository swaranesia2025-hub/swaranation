import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';

export const metadata: Metadata = {
  title: 'Hubungi Kami | urgenz.blog',
  description: 'Informasi kontak resmi urgenz.blog',
};

const contactAddress =
  'Jl. Belly VIII, RT.8/RW.6, Pekayon, Kec. Ps. Rebo, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13710';

const footerSocialMedia = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/urgenz.id/',
  },
  {
    label: 'TikTok',
    href: 'https://www.tiktok.com/@urgenz.id',
  },
  {
    label: 'Email',
    href: 'mailto:urgenzindonesia@gmail.com',
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-5xl space-y-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-10">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Hubungi Kami</h1>
              <p className="mt-3 text-sm text-slate-600 dark:text-neutral-400">Kami siap membantu Anda melalui alamat, telepon, dan kanal sosial resmi berikut.</p>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutral-400">Alamat</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-neutral-300">{contactAddress}</p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutral-400">Nomor Telepon</p>
                    <a href="tel:+6282125999557" className="mt-2 inline-block text-sm font-semibold text-[#0644C0] hover:underline dark:text-[#7aa7ff]">
                      +62 821-2599-9557
                    </a>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutral-400">Social Media</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {footerSocialMedia.map((item) => (
                        <a
                          key={item.label}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0644C0] hover:text-[#0644C0] dark:border-white/10 dark:text-neutral-300 dark:hover:border-[#7aa7ff] dark:hover:text-[#7aa7ff]"
                        >
                          {item.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d63457.47178634382!2d106.6807758192246!3d-6.2516094827112!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69ed002a516ea7%3A0x92fe036a7ab8876b!2sGuru%20Kreatif%20Studio!5e0!3m2!1sid!2sid!4v1775943315188!5m2!1sid!2sid"
                    className="h-[320px] w-full md:h-full"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Peta Lokasi Urgenz"
                  />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
