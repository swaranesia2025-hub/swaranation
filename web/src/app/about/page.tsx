import type { Metadata } from 'next';
import AboutPageContent from '@/components/about/AboutPageContent';

export const metadata: Metadata = {
  title: 'Tentang Urgenz | Modern Blog Platform',
  description:
    'Pelajari visi, misi, dan alasan kenapa Urgenz hadir sebagai platform artikel modern untuk generasi digital.',
};

export default function AboutPage() {
  return <AboutPageContent />;
}
