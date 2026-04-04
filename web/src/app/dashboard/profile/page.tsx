import type { Metadata } from 'next';
import ProfilePageClient from '@/components/profile/ProfilePageClient';

export const metadata: Metadata = {
  title: 'Profile Saya | urgenz.blog',
  description: 'Kelola informasi profil dan keamanan akun Anda.',
};

export default function DashboardProfilePage() {
  return <ProfilePageClient />;
}
