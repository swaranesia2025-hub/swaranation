import type { Metadata } from 'next';
import AboutPageContent from '@/components/about/AboutPageContent';

export const metadata: Metadata = {
  title: 'Tentang Urgenz | Modern Blog Platform',
  description:
    'Mengenal Urgenz lebih dekat: platform artikel modern, visi, misi, dan nilai yang kami bawa untuk komunitas.',
};

export default function TentangPage() {
  return <AboutPageContent />;
}