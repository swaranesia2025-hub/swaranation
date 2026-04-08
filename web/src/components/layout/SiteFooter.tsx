'use client';

import Link from 'next/link';
import Container from '@/components/ui/Container';
import { FooterLinkGroup, NavItem } from '@/types/blog';

type SiteFooterProps = {
  groups: FooterLinkGroup[];
  socialLinks: NavItem[];
};

export default function SiteFooter({ groups, socialLinks }: SiteFooterProps) {
  const instagramUrl = 'https://www.instagram.com/urgenz.id/';
  const tiktokUrl = 'https://www.tiktok.com/@urgenz.id';
  const emailUrl = 'mailto:urgenzindonesia@gmail.com';

  return (
    <footer className="w-full border-t border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-950">
      {/* Main Footer Body */}
      <div className="bg-white px-4 pb-6 pt-12 dark:bg-neutral-950 sm:px-0">
        <Container>
          <div className="grid gap-10 md:grid-cols-12">
            {/* Left Column - Download / App Info */}
            <div className="md:col-span-4">
              <p className="mb-6 text-[15px] font-semibold leading-relaxed text-slate-700 dark:text-neutral-300 lg:max-w-[85%]">
                Menyajikan insight dan tren terhangat langsung melalui handphone Anda.
              </p>
              
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Dapatkan Sekarang
              </p>

              {/* Google News Style Badge */}
              <a 
                href="#"
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 shadow-sm transition-transform hover:scale-105 dark:border-white/10 dark:bg-neutral-900"
              >
                {/* Google G icon */}
                <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <div className="flex flex-col text-[10px] font-medium leading-tight text-slate-800 dark:text-neutral-200">
                  <div className="flex items-center">
                    <span>Add</span>
                    <span className="mx-1 bg-[#0644C0] px-[3px] py-[1px] text-[8px] tracking-tight text-white font-bold rounded-sm leading-none flex items-center">urgenz</span>
                    <span>as a preferred</span>
                  </div>
                  <span>source on Google</span>
                </div>
                <span className="ml-1 text-lg font-light text-slate-400 dark:text-neutral-500">+</span>
              </a>
            </div>

            {/* Middle Column - Navigation Grid */}
            <div className="md:col-span-5">
              <p className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                TELUSURI
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-slate-600 dark:text-neutral-400">
                <Link href="/categories/teknologi" className="hover:text-[#0644C0] transition-colors">Teknologi</Link>
                <Link href="/categories/bisnis" className="hover:text-[#0644C0] transition-colors">Bisnis</Link>
                <Link href="/categories/lifestyle" className="hover:text-[#0644C0] transition-colors">Lifestyle</Link>
                <Link href="/categories/karier" className="hover:text-[#0644C0] transition-colors">Karier</Link>
                <Link href="/categories/keuangan" className="hover:text-[#0644C0] transition-colors">Keuangan</Link>
                <Link href="/categories/kesehatan" className="hover:text-[#0644C0] transition-colors">Kesehatan</Link>
                <Link href="/about" className="hover:text-[#0644C0] transition-colors">Tentang Kami</Link>
                <Link href="/contact" className="hover:text-[#0644C0] transition-colors">Hubungi Kami</Link>
              </div>
            </div>

            {/* Right Column - Social Media */}
            <div className="md:col-span-3">
              <p className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                IKUTI KAMI
              </p>
              <div className="flex flex-wrap gap-2 text-slate-600 dark:text-neutral-300">
                {/* Instagram */}
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-[#e1306c] hover:text-white dark:bg-white/10">
                  <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" /></svg>
                </a>
                {/* TikTok */}
                <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-black hover:text-white dark:bg-white/10">
                  <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 15.66a6.34 6.34 0 0010.86 4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1.04-.52z" /></svg>
                </a>
                {/* Email */}
                <a href={emailUrl} aria-label="Email" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-[#0644C0] hover:text-white dark:bg-white/10">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Copyright Section */}
          <div className="mt-12 border-t border-slate-200 pt-6 dark:border-white/10">
            <div className="flex flex-col items-center text-center text-[12px] leading-relaxed text-slate-500 dark:text-neutral-400">
              <p className="mb-1">
                © 2026 urgenz.blog, logo and all associated elements (R) and © 2026 Urgenz Media Network. All rights reserved.
              </p>
              <p className="mb-4">
                urgenz.blog logo are registered marks of Urgenz Media Network, displayed with permission.
              </p>
              
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 font-medium text-slate-700 dark:text-neutral-300">
                <Link href="/about" className="hover:text-[#0644C0] transition-colors">Tentang Kami</Link>
                <span className="text-slate-300 dark:text-neutral-600">|</span>
                <Link href="/redaksi" className="hover:text-[#0644C0] transition-colors">Redaksi</Link>
                <span className="text-slate-300 dark:text-neutral-600">|</span>
                <Link href="/pedoman-siber" className="hover:text-[#0644C0] transition-colors">Pedoman Media Siber</Link>
                <span className="text-slate-300 dark:text-neutral-600">|</span>
                <Link href="/karir" className="hover:text-[#0644C0] transition-colors">Karir</Link>
                <span className="text-slate-300 dark:text-neutral-600">|</span>
                <Link href="/disclaimer" className="hover:text-[#0644C0] transition-colors">Disclaimer</Link>
              </div>
              
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-slate-400 dark:text-neutral-500">
                <span className="hover:text-[#0644C0] transition-colors cursor-pointer">Urgenz U.S.</span>
                <span>|</span>
                <span className="hover:text-[#0644C0] transition-colors cursor-pointer">Urgenz International</span>
                <span>|</span>
                <span className="hover:text-[#0644C0] transition-colors cursor-pointer">Urgenz ESPAÑOL</span>
                <span>|</span>
                <span className="hover:text-[#0644C0] transition-colors cursor-pointer">Urgenz Chile</span>
              </div>
            </div>
          </div>
        </Container>
      </div>
    </footer>
  );
}
