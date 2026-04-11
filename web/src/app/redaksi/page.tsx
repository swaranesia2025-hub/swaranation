import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import Image from 'next/image';
import type { Metadata } from 'next';
import { Mail, ShieldCheck, Sparkles, Workflow } from 'lucide-react';

import ProfileCard from '@/components/ui/ProfileCard';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Redaksi | urgenz.blog',
  description:
    'Kenali tim redaksi urgenz.blog yang menghadirkan konten relevan, akurat, dan terpercaya untuk pembaca Indonesia.',
  openGraph: {
    title: 'Tim Redaksi | urgenz.blog',
    description:
      'Orang-orang di balik urgenz.blog: editor, penulis, dan tim distribusi yang bekerja dengan standar editorial tinggi.',
    type: 'website',
  },
};

const editorialValues = [
  {
    title: 'Akurasi Konten',
    description:
      'Setiap artikel melalui verifikasi sumber agar tetap terpercaya dan kontekstual.',
    icon: ShieldCheck,
  },
  {
    title: 'Narasi Relevan',
    description:
      'Kami mengemas isu penting dengan bahasa yang ringkas, jernih, dan mudah dipahami.',
    icon: Sparkles,
  },
  {
    title: 'Alur Kolaboratif',
    description:
      'Tim redaksi, penulis, dan distribusi bekerja dalam proses yang terstruktur dan cepat.',
    icon: Workflow,
  },
];

const teamMembers = [
  {
    name: 'Alya Pramesti',
    role: 'Pemimpin Redaksi',
    bio: 'Memimpin arah editorial, menjaga kualitas narasi, dan memastikan standar etika jurnalisme terjaga.',
    imageSrc: 'https://i.pravatar.cc/240?img=47',
    email: 'alya@urgenz.blog',
    tags: ['Editorial Strategy', 'Quality Control'],
  },
  {
    name: 'Rafi Hidayat',
    role: 'Editor Senior',
    bio: 'Mengawal proses penyuntingan dari riset hingga publikasi agar setiap tulisan tetap tajam dan konsisten.',
    imageSrc: 'https://i.pravatar.cc/240?img=12',
    email: 'rafi@urgenz.blog',
    tags: ['Fact Checking', 'Story Editing'],
  },
  {
    name: 'Nadia Syafira',
    role: 'Content Writer',
    bio: 'Menulis isu sosial, budaya, dan digital dengan sudut pandang yang dekat dengan generasi saat ini.',
    imageSrc: 'https://i.pravatar.cc/240?img=32',
    email: 'nadia@urgenz.blog',
    tags: ['Feature Writing', 'Culture'],
  },
  {
    name: 'Dimas Fajar',
    role: 'Social Media Lead',
    bio: 'Mengoptimalkan distribusi konten lintas platform dan membangun engagement komunitas pembaca.',
    imageSrc: 'https://i.pravatar.cc/240?img=56',
    email: 'dimas@urgenz.blog',
    tags: ['Distribution', 'Audience Growth'],
  },
];

export default function RedaksiPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-800 dark:from-neutral-950 dark:to-neutral-900 dark:text-neutral-200">
      <Navbar />

      <main id="main-content" className="pb-20">
        <Section className="pb-8 pt-10 sm:pt-14">
          <Container>
            <div className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-[1.2fr_1fr] dark:border-white/10 dark:bg-neutral-900">
              <div className="space-y-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0644C0] dark:text-blue-400">
                  Redaksi urgenz.blog
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
                  Tim yang merancang konten informatif, cepat, dan tetap kredibel.
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-neutral-300">
                  Kami membangun ruang informasi yang relevan untuk pembaca modern melalui
                  proses editorial yang disiplin, kolaboratif, dan berorientasi kualitas.
                </p>
                <a
                  href="mailto:redaksi@urgenz.blog"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-[#0644C0] hover:text-[#0644C0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644C0]/50 dark:border-white/15 dark:bg-transparent dark:text-neutral-100 dark:hover:border-blue-400 dark:hover:text-blue-300"
                >
                  <Mail className="h-4 w-4" />
                  Hubungi Redaksi
                </a>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-neutral-950">
                <Image
                  src="/bg-hero.jpg"
                  alt="Ruang kerja tim editorial urgenz"
                  width={960}
                  height={720}
                  priority
                  className="h-full min-h-56 w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-slate-900/10 to-transparent" />
              </div>
            </div>
          </Container>
        </Section>

        <Section aria-labelledby="nilai-redaksi">
          <Container>
            <SectionHeader
              id="nilai-redaksi"
              eyebrow="Prinsip kerja"
              title="Standar editorial yang jelas dan terukur"
              description="Sistem kerja kami dirancang agar pengalaman membaca tetap nyaman, informatif, dan konsisten di setiap kanal."
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {editorialValues.map((item) => {
                const Icon = item.icon;
                return (
                  <Card
                    key={item.title}
                    className="rounded-2xl border-slate-200/80 bg-white/90 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-neutral-900/80"
                  >
                    <CardContent className="space-y-3 p-6">
                      <div className="inline-flex rounded-lg border border-[#0644C0]/20 bg-[#0644C0]/10 p-2.5 text-[#0644C0] dark:border-blue-400/20 dark:bg-blue-500/10 dark:text-blue-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
                        {item.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </Container>
        </Section>

        <Section className="pt-2" aria-labelledby="anggota-redaksi">
          <Container>
            <SectionHeader
              id="anggota-redaksi"
              eyebrow="Tim inti"
              title="Profil tim redaksi"
              description="Struktur ini fleksibel untuk halaman organisasi lain: cukup ganti data anggota dan peran tanpa mengubah layout utama."
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {teamMembers.map((member) => (
                <ProfileCard
                  key={member.email}
                  name={member.name}
                  role={member.role}
                  bio={member.bio}
                  imageSrc={member.imageSrc}
                  email={member.email}
                  tags={member.tags}
                />
              ))}
            </div>
          </Container>
        </Section>

        <Section className="pb-0 pt-2" aria-labelledby="kolaborasi-redaksi">
          <Container>
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8 sm:py-10 dark:border-white/10 dark:bg-neutral-900">
              <SectionHeader
                id="kolaborasi-redaksi"
                title="Ingin berkolaborasi atau mengirimkan informasi?"
                description="Tim redaksi terbuka untuk kerja sama konten, liputan komunitas, dan masukan pembaca."
              />

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="mailto:redaksi@urgenz.blog"
                  className="inline-flex items-center rounded-xl bg-[#0644C0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#053aa3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644C0]/50"
                >
                  Kirim Email
                </a>
                <a
                  href="mailto:urgenzindonesia@gmail.com"
                  className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/20 dark:text-neutral-200 dark:hover:border-white/40"
                >
                  Kontak Alternatif
                </a>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </div>
  );
}