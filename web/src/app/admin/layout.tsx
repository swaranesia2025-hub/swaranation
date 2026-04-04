'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ThemeToggle from '@/components/ThemeToggle';
import { isSuperadmin } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Author Analytics', href: '/admin/authors' },
  { label: 'Tag Analytics', href: '/admin/tags' },
  { label: 'Ads Management', href: '/admin/ads' },
  { label: 'Newsletter', href: '/admin/newsletter' },
  { label: 'Posts', href: '/admin/posts' },
  { label: 'Events', href: '/admin/events' },
  { label: 'Categories', href: '/admin/categories' },
  { label: 'Users', href: '/admin/users' },
  { label: 'Role & Hak Akses', href: '/admin/hak-akses' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, isAuthenticated, openAuthModal } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/');
      openAuthModal('login');
      return;
    }

    if (!isLoading && isAuthenticated && !isSuperadmin(user?.role)) {
      router.replace('/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || !isAuthenticated || !isSuperadmin(user?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <div className="w-10 h-10 border-4 border-[#22c1d6]/25 border-t-[#22c1d6] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-200">
      {sidebarOpen && (
        <button
          aria-label="Close menu overlay"
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-white/10 transform transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center border-b border-neutral-200 dark:border-white/10">
          <Link href="/admin" className="text-lg font-black tracking-tight text-neutral-900 dark:text-white">
            Superadmin <span className="text-[#22c1d6]">Panel</span>
          </Link>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#22c1d6]/10 text-[#22c1d6] border border-[#22c1d6]/25'
                    : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/5 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-neutral-200 dark:border-white/10">
            <Link href="/" className="block px-3 py-2 rounded-lg text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/5">
              Back to site
            </Link>
          </div>
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-white/85 dark:bg-neutral-950/85 backdrop-blur-xl border-b border-neutral-200 dark:border-white/10 flex items-center justify-between">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg border border-neutral-200 dark:border-white/10"
          >
            ☰
          </button>

          <p className="hidden lg:block text-xs uppercase tracking-widest font-semibold text-neutral-500">Blog Management</p>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">{user?.username}</div>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
