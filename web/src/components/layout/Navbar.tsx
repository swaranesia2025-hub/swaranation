'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Bookmark, LayoutDashboard, LogOut, ShieldCheck, User } from 'lucide-react';
import Container from '@/components/ui/Container';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
  import { Skeleton } from '@/components/ui/skeleton';
import { isSuperadmin } from '@/lib/roles';
import { getRoleNavigationItems } from '@/lib/role-navigation';
import { useAuthStore } from '@/store/useAuthStore';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading: isAuthLoading, user, openAuthModal, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const allowAdminPanel = isAuthenticated && isSuperadmin(user?.role);
  const memberDashboardVisible = isAuthenticated && !allowAdminPanel;

  const primaryNavItems = useMemo(
    () =>
      getRoleNavigationItems({
        pathname,
        isAuthenticated,
        role: user?.role,
      }),
    [pathname, isAuthenticated, user?.role],
  );

  const initials = useMemo(() => {
    if (!user?.username) {
      return 'U';
    }

    return user.username.slice(0, 1).toUpperCase();
  }, [user?.username]);

  const navLinkClass = (isActive: boolean) =>
    `font-semibold transition-all ${
      isActive
        ? 'border-b-[3px] border-white text-white'
        : 'text-white hover:text-gray-200'
    }`;

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      await logout();
      setMenuOpen(false);
      router.push('/');
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0644C0] text-white shadow-[0_10px_35px_-20px_rgba(2,6,23,0.65)]">
      <Container className="py-4">
        <div className="flex h-10 items-center justify-between gap-3">
          <div className="flex items-center gap-6 lg:gap-10">
            <Link href="/" className="flex items-center">
              <Image
                src="/urgenz-logo.png"
                alt="Urgenz Logo"
                width={100}
                height={40}
                className="h-10 w-auto object-contain"
                priority
              />
            </Link>

            <nav className="hidden items-center gap-6 md:flex pt-1 h-full">
              {primaryNavItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={navLinkClass(item.isActive)}
                  style={{ paddingBottom: item.isActive ? '4px' : '0' }}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <form action="/articles" method="get" className="flex">
              <input
                name="search"
                type="search"
                placeholder="cari artikel..."
                className="h-10 w-48 rounded-l-md border-0 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none lg:w-56"
              />
              <button
                type="submit"
                className="flex h-10 w-12 items-center justify-center rounded-r-md border border-white bg-[#0644C0] text-white transition-colors hover:bg-[#053aa3]"
                aria-label="Search"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </button>
            </form>

            <div className="flex items-center gap-2">
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0644C0] transition-transform hover:scale-105"
                aria-label="Instagram"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0644C0] transition-transform hover:scale-105"
                aria-label="TikTok"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path>
                  <path d="M15 2v4a3 3 0 0 0 3 3v4a7 7 0 0 1-7-7"></path>
                </svg>
              </a>
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0644C0] transition-transform hover:scale-105"
                aria-label="Email"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </a>
            </div>

            {isAuthLoading ? (
              <Skeleton className="ml-2 h-10 w-10 rounded-full bg-white/35" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="ml-2 inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white/15 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  aria-label="Open profile menu"
                >
                  {user?.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt={user.username ?? 'Profile'}
                      width={40}
                      height={40}
                      className="h-10 w-10 object-cover"
                    />
                  ) : (
                    initials
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-white text-slate-900 ring-slate-200"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="truncate text-sm text-slate-500">
                      {user?.username ? `Halo, ${user.username}` : 'Menu Profil'}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-slate-200" />
                  {allowAdminPanel ? (
                    <DropdownMenuItem
                      className="focus:bg-slate-100 focus:text-slate-900"
                      render={<Link href="/admin/authors" />}
                    >
                      <div className="flex w-full items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-slate-500" />
                        <span>Dashboard Superadmin</span>
                      </div>
                    </DropdownMenuItem>
                  ) : null}
                  {memberDashboardVisible ? (
                    <DropdownMenuItem
                      className="focus:bg-slate-100 focus:text-slate-900"
                      render={<Link href="/dashboard" />}
                    >
                      <div className="flex w-full items-center gap-2">
                        <LayoutDashboard className="h-4 w-4 text-slate-500" />
                        <span>Dashboard</span>
                      </div>
                    </DropdownMenuItem>
                  ) : null}
                  {allowAdminPanel || memberDashboardVisible ? (
                    <DropdownMenuSeparator className="bg-slate-200" />
                  ) : null}
                  <DropdownMenuItem
                    className="focus:bg-slate-100 focus:text-slate-900"
                    render={<Link href="/profile" />}
                  >
                    <div className="flex w-full items-center gap-2">
                      <User className="h-4 w-4 text-slate-500" />
                      <span>Profile Saya</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="focus:bg-slate-100 focus:text-slate-900"
                    render={<Link href="/saved" />}
                  >
                    <div className="flex w-full items-center gap-2">
                      <Bookmark className="h-4 w-4 text-slate-500" />
                      <span>Tersimpan</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-slate-200" />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      void handleLogout();
                    }}
                    className="flex items-center gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="ml-2 rounded-full bg-white px-6 py-2 pb-[9px] text-[15px] font-bold text-[#0644C0] transition-transform hover:scale-105"
              >
                Masuk
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Link
              href="/articles"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/40 bg-white/10"
              aria-label="Search articles"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/40 bg-white/10"
              aria-label="Toggle navigation menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden>
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="mt-4 space-y-2 rounded-xl border border-white/25 bg-white/10 p-4 md:hidden">
            {primaryNavItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
                  item.isActive ? 'bg-white/20 text-white' : 'text-blue-50'
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}

            {isAuthLoading ? (
              <Skeleton className="mt-4 h-10 w-full rounded-lg bg-white/30" />
            ) : isAuthenticated ? (
              <div className="mt-4 space-y-2">
                <Link
                  href="/profile"
                  className="block rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  Profile Saya
                </Link>
                <Link
                  href="/saved"
                  className="block rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  Tersimpan
                </Link>
                <button
                  onClick={() => {
                    void handleLogout();
                  }}
                  className="w-full rounded-lg bg-red-50 px-3 py-2 text-center text-sm font-bold text-red-700"
                >
                  {isLoggingOut ? 'Keluar...' : 'Keluar'}
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  openAuthModal('login');
                }}
                className="mt-4 w-full text-center rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#0644C0]"
              >
                Masuk
              </button>
            )}
          </div>
        ) : null}
      </Container>
    </header>
  );
}
