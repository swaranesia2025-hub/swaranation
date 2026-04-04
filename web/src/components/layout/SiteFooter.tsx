import Link from 'next/link';
import Container from '@/components/ui/Container';
import { FooterLinkGroup, NavItem } from '@/types/blog';

type SiteFooterProps = {
  groups: FooterLinkGroup[];
  socialLinks: NavItem[];
};

export default function SiteFooter({ groups, socialLinks }: SiteFooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <Container className="py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 lg:col-span-2">
            <p className="text-lg font-bold tracking-tight text-slate-900">
              urgenz<span className="text-[#0644C0]">.blog</span>
            </p>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Blog modern yang fokus pada insight bernilai, readability tinggi, dan cerita yang relevan untuk generasi digital.
            </p>
          </div>

          {groups.map((group) => (
            <div key={group.title} className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                {group.title}
              </p>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-slate-600 transition-colors hover:text-[#0644C0]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Copyright 2026 urgenz.blog. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            {socialLinks.map((social) => (
              <Link key={social.label} href={social.href} className="transition-colors hover:text-[#0644C0]">
                {social.label}
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </footer>
  );
}
