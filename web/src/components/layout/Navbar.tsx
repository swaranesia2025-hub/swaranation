'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useId, useMemo, useState } from 'react';
import { Bookmark, LogOut, PenSquare, ShieldCheck, User, Mail, Search } from 'lucide-react';
import Container from '@/components/ui/Container';
import ThemeToggle from '@/components/ThemeToggle';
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
import { buildTagHref, extractTagSlugFromSearchInput } from '@/lib/tag-utils';
import { useAuthStore } from '@/store/useAuthStore';
import { useSearchStore } from '@/store/useSearchStore';
import { SearchDropdown } from '@/components/ui/SearchDropdown';
import React from 'react';

export default function Navbar() {
  const instagramUrl = 'https://www.instagram.com/urgenz.id/';
  const tiktokUrl = 'https://www.tiktok.com/@urgenz.id';
  const emailUrl = 'mailto:urgenzindonesia@gmail.com';

  const router = useRouter();
  const pathname = usePathname();
  const searchHintId = useId();
  const { isAuthenticated, isLoading: isAuthLoading, user, openAuthModal, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const allowAdminPanel = isAuthenticated && isSuperadmin(user?.role);
  const isAuthorRole = isAuthenticated && String(user?.role ?? '').toUpperCase() === 'AUTHOR';
  const memberDashboardVisible = isAuthorRole;
  const memberDashboardLabel = 'Dashboard Author';

  const primaryNavItems = useMemo(
    () =>
      getRoleNavigationItems({
        pathname,
        isAuthenticated,
        role: user?.role,
      }),
    [pathname, isAuthenticated, user?.role],
  );

  const { addHistory } = useSearchStore();
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = React.useRef<HTMLInputElement>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileSearchFocused, setIsMobileSearchFocused] = useState(false);

  const initials = useMemo(() => {
    if (!user?.username) {
      return 'U';
    }

    return user.username.slice(0, 1).toUpperCase();
  }, [user?.username]);

  const navLinkClass = (isActive: boolean, itemId: string) => {
    if (itemId === 'admin') {
      return `rounded-full px-4 py-2 text-sm font-semibold transition-all ${
        isActive
          ? 'bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-50 text-slate-900 shadow-[0_10px_24px_-14px_rgba(245,158,11,0.95)]'
          : 'border border-amber-200/60 bg-amber-300/15 text-amber-100 hover:bg-amber-300/30'
      }`;
    }

    if (itemId === 'dashboard' && isAuthorRole) {
      return `rounded-full px-4 py-2 text-sm font-semibold transition-all ${
        isActive
          ? 'bg-white text-[#0644C0] shadow-[0_8px_20px_-10px_rgba(255,255,255,0.95)]'
          : 'border border-cyan-200/55 bg-cyan-300/15 text-cyan-50 hover:bg-cyan-300/30'
      }`;
    }

    return `font-semibold transition-all ${
      isActive
        ? 'border-b-[3px] border-white text-white'
        : 'text-white hover:text-gray-200'
    }`;
  };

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

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const search = String(formData.get('search') ?? '').trim();

    if (search) {
      addHistory(search);
      setIsSearchFocused(false);
      setIsMobileSearchFocused(false);
    }

    if (!search) {
      router.push('/articles');
      return;
    }

    const tagSlug = extractTagSlugFromSearchInput(search);
    if (tagSlug) {
      router.push(buildTagHref(tagSlug));
      return;
    }

    const params = new URLSearchParams({ search });
    router.push(`/articles?${params.toString()}`);
  };

  const isHashtagSearch = searchInput.trim().startsWith('#');
  const searchTagSlug = extractTagSlugFromSearchInput(searchInput);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#0644C0] text-white shadow-[0_10px_35px_-20px_rgba(2,6,23,0.65)]">
      <Container className="py-4">
        <div className="flex h-10 items-center justify-between gap-3">
          <div className="flex items-center gap-6 lg:gap-10">
            <a href="/" className="flex items-center" aria-label="Kembali ke beranda Urgenz">
              <Image
                src="/urgenz-logo.png"
                alt="Urgenz Logo"
                width={100}
                height={40}
                className="h-12 w-auto object-contain"
                priority
              />
            </a>

            <nav className="hidden items-center gap-6 md:flex pt-1 h-full">
              {primaryNavItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={navLinkClass(item.isActive, item.id)}
                  style={
                    item.id === 'admin' || (item.id === 'dashboard' && isAuthorRole)
                      ? undefined
                      : { paddingBottom: item.isActive ? '4px' : '0' }
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <form action="/articles" method="get" className="relative" onSubmit={handleSearchSubmit}>
              <div className="flex relative">
                <input
                  ref={searchInputRef}
                  name="search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  autoComplete="off"
                  aria-describedby={isHashtagSearch ? searchHintId : undefined}
                  placeholder="cari judul, kategori, atau #tag..."
                  className="h-10 w-48 rounded-l-md border-0 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none lg:w-56"
                />
                <button
                  type="submit"
                  className="flex h-10 w-12 items-center justify-center rounded-r-md border border-white bg-[#0644C0] text-white transition-colors hover:bg-[#053aa3]"
                  aria-label="Search"
                >
                  <Search className="h-5 w-5" strokeWidth="2" />
                </button>

                <SearchDropdown
                  input={searchInput}
                  isOpen={isSearchFocused}
                  onClose={() => setIsSearchFocused(false)}
                  onSelect={(keyword) => {
                    setSearchInput(keyword);
                    setIsSearchFocused(false);
                    const tagSlug = extractTagSlugFromSearchInput(keyword);
                    if (tagSlug) {
                      router.push(buildTagHref(tagSlug));
                    } else {
                      router.push(`/articles?search=${encodeURIComponent(keyword)}`);
                    }
                    addHistory(keyword);
                  }}
                  inputRef={searchInputRef}
                />
              </div>
              {isHashtagSearch ? (
                <p
                  id={searchHintId}
                  className="absolute left-0 top-full mt-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-[#0644C0] shadow-sm"
                >
                  {searchTagSlug
                    ? `Enter untuk buka halaman tag #${searchTagSlug}`
                    : 'Tag tidak valid, gunakan huruf, angka, atau tanda -'}
                </p>
              ) : null}
            </form>

            <div className="flex items-center gap-2">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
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
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0644C0] transition-transform hover:scale-105"
                aria-label="TikTok"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path>
                  <path d="M15 2v4a3 3 0 0 0 3 3v4a7 7 0 0 1-7-7"></path>
                </svg>
              </a>
              <a
                href={emailUrl}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0644C0] transition-transform hover:scale-105"
                aria-label="Email"
              >
                <Mail size={20} strokeWidth={2.5} />
              </a>
            </div>

            <div className="flex items-center gap-3 ml-2 lg:ml-6">
              <ThemeToggle />

              {isAuthLoading ? (
                <Skeleton className="h-10 w-10 rounded-full bg-white/35" />
              ) : isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white/15 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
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
                  className="w-56 bg-white text-slate-900 ring-slate-200 dark:bg-neutral-900 dark:text-neutral-100 dark:ring-white/10"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="truncate text-sm text-slate-500 dark:text-neutral-400">
                      {user?.username ? `Halo, ${user.username}` : 'Menu Profil'}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-slate-200 dark:bg-white/10" />
                  {allowAdminPanel ? (
                    <DropdownMenuItem
                      className="focus:bg-amber-50 focus:text-amber-900"
                      render={<Link href="/admin/authors" />}
                    >
                      <div className="flex w-full items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-amber-600" />
                        <span className="font-semibold text-amber-900">Dashboard Superadmin</span>
                      </div>
                    </DropdownMenuItem>
                  ) : null}
                  {memberDashboardVisible ? (
                    <DropdownMenuItem
                      className={
                        isAuthorRole
                          ? 'focus:bg-cyan-50 focus:text-cyan-900'
                          : 'focus:bg-slate-100 focus:text-slate-900'
                      }
                      render={<Link href="/dashboard" />}
                    >
                      <div className="flex w-full items-center gap-2">
                        <PenSquare className="h-4 w-4 text-cyan-700" />
                        <span className="font-semibold text-cyan-900">
                          {memberDashboardLabel}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  ) : null}
                  {allowAdminPanel || memberDashboardVisible ? (
                    <DropdownMenuSeparator className="bg-slate-200 dark:bg-white/10" />
                  ) : null}
                  <DropdownMenuItem
                    className="focus:bg-slate-100 focus:text-slate-900 dark:focus:bg-white/10 dark:focus:text-white"
                    render={<Link href="/profile" />}
                  >
                    <div className="flex w-full items-center gap-2">
                      <User className="h-4 w-4 text-slate-500 dark:text-neutral-400" />
                      <span>Profile Saya</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="focus:bg-slate-100 focus:text-slate-900 dark:focus:bg-white/10 dark:focus:text-white"
                    render={<Link href="/saved" />}
                  >
                    <div className="flex w-full items-center gap-2">
                      <Bookmark className="h-4 w-4 text-slate-500 dark:text-neutral-400" />
                      <span>Tersimpan</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-slate-200 dark:bg-white/10" />
                  <DropdownMenuItem
                    onClick={() => {
                      void handleLogout();
                    }}
                    className="flex cursor-pointer items-center gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="rounded-full bg-white px-6 py-2 pb-[9px] text-[15px] font-bold text-[#0644C0] transition-transform hover:scale-105"
              >
                Masuk
              </button>
            )}
            </div>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(!mobileSearchOpen);
                setMenuOpen(false);
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/40 bg-white/10"
              aria-label="Toggle mobile search"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                setMenuOpen((value) => !value);
                setMobileSearchOpen(false);
              }}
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

        {mobileSearchOpen ? (
          <div className="absolute left-4 right-4 top-[80px] rounded-xl border border-white/25 bg-[#0644C0] p-4 shadow-xl md:hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50">
            <form action="/articles" method="get" className="relative w-full" onSubmit={(e) => {
                handleSearchSubmit(e);
                setMobileSearchOpen(false);
              }}>
              <div className="flex w-full relative">
                <input
                  ref={mobileSearchInputRef}
                  name="search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  onFocus={() => setIsMobileSearchFocused(true)}
                  autoComplete="off"
                  placeholder="cari judul, kategori, atau #tag..."
                  className="h-10 flex-1 rounded-l-md border-0 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-500 outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="flex h-10 w-12 items-center justify-center rounded-r-md border border-white bg-[#0644C0] text-white transition-colors"
                  aria-label="Search"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                </button>

                <SearchDropdown
                  input={searchInput}
                  isOpen={isMobileSearchFocused}
                  onClose={() => setIsMobileSearchFocused(false)}
                  onSelect={(keyword) => {
                    setSearchInput(keyword);
                    setIsMobileSearchFocused(false);
                    setMobileSearchOpen(false);
                    const tagSlug = extractTagSlugFromSearchInput(keyword);
                    if (tagSlug) {
                      router.push(buildTagHref(tagSlug));
                    } else {
                      router.push(`/articles?search=${encodeURIComponent(keyword)}`);
                    }
                    addHistory(keyword);
                  }}
                  inputRef={mobileSearchInputRef}
                />
              </div>
            </form>
          </div>
        ) : null}

        {menuOpen ? (
          <div className="absolute left-4 right-4 top-[80px] space-y-2 rounded-xl border border-white/25 bg-[#0644C0] p-4 shadow-xl md:hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50">
            {primaryNavItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
                  item.id === 'admin'
                    ? item.isActive
                      ? 'bg-amber-100 text-amber-950'
                      : 'border border-amber-200/70 bg-amber-300/20 text-amber-100'
                    : item.id === 'dashboard' && isAuthorRole
                      ? item.isActive
                        ? 'bg-white text-[#0644C0]'
                        : 'border border-cyan-200/70 bg-cyan-300/20 text-cyan-50'
                      : item.isActive
                        ? 'bg-white/20 text-white'
                        : 'text-blue-50'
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
