'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Compass,
  Rocket,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

type VisionMissionItem = {
  title: string;
  description: string;
  icon: LucideIcon;
};

type WhyUrgenzItem = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const visionMissionItems: VisionMissionItem[] = [
  {
    title: 'Visi Urgenz',
    description:
      'Menjadi ruang baca digital paling relevan untuk generasi muda Indonesia yang haus perspektif baru.',
    icon: Compass,
  },
  {
    title: 'Misi Konten',
    description:
      'Menyajikan artikel yang cepat dibaca, tajam, dan tetap kredibel untuk isu teknologi, budaya, dan lifestyle.',
    icon: Rocket,
  },
  {
    title: 'Misi Komunitas',
    description:
      'Mendorong diskusi sehat dan kolaborasi ide agar pembaca ikut jadi bagian dari percakapan yang berdampak.',
    icon: UsersRound,
  },
];

const whyUrgenzItems: WhyUrgenzItem[] = [
  {
    title: 'Cepat & Ringkas',
    description: 'Format konten dibuat padat dan to the point agar mudah dipahami bahkan di sela aktivitas.',
    icon: Zap,
  },
  {
    title: 'Relevan Banget',
    description: 'Topik dipilih dari hal yang lagi ramai, dekat dengan keseharian, dan tetap punya nilai insight.',
    icon: Sparkles,
  },
  {
    title: 'Gen-Z Friendly',
    description: 'Bahasa dan pengalaman baca dirancang modern, visual, dan tidak terasa kaku.',
    icon: Rocket,
  },
  {
    title: 'Kurasi Berkualitas',
    description: 'Setiap artikel tetap dijaga kualitasnya agar nyaman dibaca dan layak dibagikan.',
    icon: ShieldCheck,
  },
];

export default function AboutPageContent() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#f6f8ff] dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <section className="relative overflow-hidden rounded-[2rem] border border-[#bfd4ff] dark:border-blue-900/30 bg-[linear-gradient(120deg,#0644C0_0%,#0a3da8_55%,#1f8dff_100%)] dark:bg-[linear-gradient(120deg,#032260_0%,#051c51_55%,#0a4785_100%)] px-6 py-10 text-white shadow-[0_40px_110px_-55px_rgba(6,68,192,0.95)] dark:shadow-none sm:px-10 sm:py-14 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <div className="pointer-events-none absolute -left-20 -top-20 h-52 w-52 rounded-full bg-white/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[#9fd3ff]/35 blur-3xl" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
            <div className="space-y-5">
              <Badge variant="secondary" className="w-fit border-white/25 bg-white/15 text-white">
                Brand Story
              </Badge>
              <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Tentang Urgenz</h1>
              <p className="max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                Urgenz adalah rumah konten modern yang menghadirkan artikel relevan, cepat, dan insightful untuk
                pembaca masa kini.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={() => router.push('/articles')}
                  className="h-11 rounded-xl bg-white px-5 text-sm font-bold text-[#0644C0] shadow-lg shadow-[#032a77]/40 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#eaf0ff]"
                >
                  Jelajahi Artikel
                  <ArrowRight className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/')}
                  className="h-11 rounded-xl border-white/40 bg-white/10 px-5 text-sm font-semibold text-white transition-all duration-300 hover:bg-white/20"
                >
                  Lihat Beranda
                </Button>
              </div>
            </div>

            <div className="group relative mx-auto w-full max-w-[320px]">
              <div className="absolute -inset-5 rounded-[2rem] bg-[#b9dcff]/35 blur-2xl transition-all duration-300 group-hover:blur-3xl" />
              <Card className="relative overflow-hidden border-white/30 bg-white/12 text-white backdrop-blur-md transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_25px_65px_-35px_rgba(2,6,23,0.95)]">
                <CardHeader className="pb-3 text-center">
                  <CardTitle className="text-xl text-white">Urgenz</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4 pb-7">
                  <div className="flex h-24 w-24 items-center justify-center  transition-transform duration-300 group-hover:scale-[1.03]">
                    <Image
                      src="/urgenz-logo.png"
                      alt="Logo Urgenz"
                      width={180}
                      height={80}
                      className="h-24 w-auto object-contain"
                      priority
                    />
                  </div>
                  <p className="text-center text-sm leading-relaxed text-white/90">
                    Wadah untuk ide segar, cerita yang relevan, dan diskusi yang tumbuh bareng komunitas.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <Separator className="my-10 bg-[#d4def5] dark:bg-neutral-800" />

        <section className="grid gap-7 lg:grid-cols-[1.2fr_0.8fr] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <article className="space-y-4">
            <Badge variant="secondary" className="w-fit dark:bg-blue-900/30 dark:text-blue-300">
              Tentang Urgenz
            </Badge>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Lebih dari sekadar blog.</h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-400 sm:text-base">
              Urgenz dibangun sebagai platform artikel dan komunitas digital untuk mereka yang ingin tetap update,
              kritis, dan terhubung dengan isu terkini. Mulai dari teknologi, budaya pop, gaya hidup, hingga
              perspektif produktivitas, semuanya diramu agar nyaman dibaca tanpa kehilangan kedalaman.
            </p>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-400 sm:text-base">
              Fokus kami sederhana: menyajikan konten yang meaningful, tampilan yang clean, dan pengalaman yang
              responsif di semua perangkat.
            </p>
          </article>

          <Card className="border-[#cad9ff] bg-white/90 dark:border-neutral-800 dark:bg-neutral-900 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_80px_-60px_rgba(6,68,192,0.95)] dark:hover:shadow-none dark:hover:border-blue-500/50">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white">Urgenz at a glance</CardTitle>
              <CardDescription className="dark:text-neutral-400">Platform artikel modern yang terus bertumbuh bersama pembaca.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-950 p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0644C0] dark:text-blue-400">Tone</p>
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-neutral-200">Smart Casual</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-950 p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0644C0] dark:text-blue-400">Fokus</p>
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-neutral-200">Relevansi</p>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-950 p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0644C0] dark:text-blue-400">Arah</p>
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-neutral-200">Konten berkualitas untuk komunitas progresif</p>
              </div>
            </CardContent>
          </Card>
        </section>

        <Separator className="my-10 bg-[#d4def5] dark:bg-neutral-800" />

        <section className="space-y-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <Badge variant="secondary" className="w-fit dark:bg-blue-900/30 dark:text-blue-300">
            Visi &amp; Misi
          </Badge>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Arah yang jelas untuk tumbuh.</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visionMissionItems.map((item) => {
              const Icon = item.icon;

              return (
                <Card
                  key={item.title}
                  className="border-[#d5e0ff] bg-white dark:border-neutral-800 dark:bg-neutral-900 transition-all duration-300 hover:-translate-y-1 hover:border-[#9ab8ff] dark:hover:border-blue-500/50 hover:shadow-[0_22px_55px_-38px_rgba(6,68,192,0.95)] dark:hover:shadow-none"
                >
                  <CardHeader>
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8efff] dark:bg-blue-950 text-[#0644C0] dark:text-blue-400">
                      <Icon className="size-5" />
                    </div>
                    <CardTitle className="dark:text-white">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <Separator className="my-10 bg-[#d4def5]" />

        <section className="space-y-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <Badge variant="secondary" className="w-fit">
            Kenapa Urgenz?
          </Badge>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Dirancang untuk ritme digital hari ini.</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {whyUrgenzItems.map((item) => {
              const Icon = item.icon;

              return (
                <Card
                  key={item.title}
                  className="border-slate-200 bg-white/95 dark:border-neutral-800 dark:bg-neutral-900 transition-all duration-300 hover:-translate-y-1 hover:border-[#a7c0ff] dark:hover:border-blue-500/50 hover:shadow-[0_20px_50px_-35px_rgba(6,68,192,0.85)] dark:hover:shadow-none"
                >
                  <CardContent className="flex items-start gap-3 p-5">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8efff] dark:bg-blue-950 text-[#0644C0] dark:text-blue-400">
                      <Icon className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <Separator className="my-10 bg-[#d4def5] dark:bg-neutral-800" />

        <section className="relative overflow-hidden rounded-[1.8rem] border border-[#c9d9ff] dark:border-neutral-800 bg-white dark:bg-neutral-900 px-6 py-8 shadow-[0_28px_72px_-60px_rgba(6,68,192,0.95)] dark:shadow-none sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#d7e6ff] dark:bg-blue-900/20 blur-3xl" />

          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="space-y-3">
              <Badge className="w-fit">Yuk, Mulai Eksplor</Badge>
              <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Temukan artikel yang relate dengan duniamu.
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                Masuk ke ekosistem Urgenz dan nikmati konten fresh yang bikin kamu tetap update tanpa terasa berat.
              </p>
            </div>

            <Button
              type="button"
              onClick={() => router.push('/articles')}
              className="h-11 rounded-xl bg-[#0644C0] px-5 text-sm font-bold text-white shadow-lg shadow-[#0644C0]/30 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0538a0]"
            >
              Jelajahi Artikel Sekarang
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}