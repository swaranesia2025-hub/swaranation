import { FooterLinkGroup, NavItem } from '@/types/blog';

export const navigationItems: NavItem[] = [
  { label: 'Beranda', href: '/' },
  { label: 'Artikel', href: '/articles' },
  { label: 'Event', href: '/events' },
  { label: 'Kategori', href: '/categories' },
  { label: 'Tentang', href: '/about' },
];

export const footerLinkGroups: FooterLinkGroup[] = [
  {
    title: 'Eksplorasi',
    links: [
      { label: 'Beranda', href: '/' },
      { label: 'Artikel', href: '/articles' },
      { label: 'Event', href: '/events' },
      { label: 'Kategori', href: '/categories' },
      { label: 'Tentang', href: '/about' },
    ],
  },
  {
    title: 'Sumber Daya',
    links: [
      { label: 'Panduan', href: '/guidelines' },
      { label: 'Buletin', href: '/newsletter' },
      { label: 'Hubungi Kami', href: '/contact' },
      { label: 'Privasi', href: '/privacy' },
    ],
  },
];

export const socialLinks: NavItem[] = [
  { label: 'Instagram', href: 'https://instagram.com' },
  { label: 'X/Twitter', href: 'https://x.com' },
  { label: 'YouTube', href: 'https://youtube.com' },
  { label: 'LinkedIn', href: 'https://linkedin.com' },
];
