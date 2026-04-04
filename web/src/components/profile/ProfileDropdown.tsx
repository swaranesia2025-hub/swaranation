'use client';

import { LogOut, LayoutDashboard, User, Settings } from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type ProfileDropdownProps = {
  username?: string;
  email?: string;
  avatarUrl?: string | null;
  onLogout?: () => void;
  showDashboard?: boolean;
};

/**
 * ProfileDropdown — reusable user menu based on shadcn <DropdownMenu>.
 * Compatible with the existing @base-ui/react menu implementation.
 *
 * Usage:
 *   <ProfileDropdown username="Ardi" email="ardi@email.com" onLogout={handleLogout} />
 */
export function ProfileDropdown({
  username,
  email,
  avatarUrl,
  onLogout,
  showDashboard = false,
}: ProfileDropdownProps) {
  const initials = (username?.slice(0, 2) ?? 'U').toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id="profile-dropdown-trigger"
        className="flex items-center gap-2 rounded-full outline-none 
                   ring-offset-background focus-visible:ring-2 
                   focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label="Buka menu profil"
      >
        {/* Avatar */}
        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#0644C0] text-xs font-bold text-white">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={username ?? 'Avatar'}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-0.5">
            <span className="text-sm font-semibold leading-none">{username}</span>
            <span className="text-xs leading-none text-muted-foreground">{email}</span>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {showDashboard ? (
          <DropdownMenuItem>
            <Link href="/dashboard" className="flex w-full items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          </DropdownMenuItem>
        ) : null}

        <DropdownMenuItem>
          <Link href="/profile" className="flex w-full items-center gap-2">
            <User className="h-4 w-4" />
            Profil Saya
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem>
          <Link href="/saved" className="flex w-full items-center gap-2">
            <Settings className="h-4 w-4" />
            Tersimpan
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={onLogout}
          data-variant="destructive"
          className="flex cursor-pointer items-center gap-2"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
