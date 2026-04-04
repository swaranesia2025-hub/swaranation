import { isSuperadmin, type UserRole } from '@/lib/roles';

export type RoleNavigationItemId =
  | 'home'
  | 'articles'
  | 'about'
  | 'event'
  | 'dashboard'
  | 'admin';

export type RoleNavigationItem = {
  id: RoleNavigationItemId;
  href: string;
  label: string;
  isActive: boolean;
};

type RoleNavigationInput = {
  pathname: string;
  isAuthenticated: boolean;
  role?: UserRole | null;
};

const pathMatches = (pathname: string, target: string) =>
  pathname === target || pathname.startsWith(`${target}/`);

export function getRoleNavigationItems({
  pathname,
  isAuthenticated,
  role,
}: RoleNavigationInput): RoleNavigationItem[] {
  const items: RoleNavigationItem[] = [
    {
      id: 'home',
      href: '/',
      label: 'Beranda',
      isActive: pathname === '/',
    },
    {
      id: 'articles',
      href: '/articles',
      label: 'Artikel',
      isActive: pathMatches(pathname, '/articles') || pathMatches(pathname, '/posts'),
    },
    {
      id: 'about',
      href: '/tentang',
      label: 'Tentang',
      isActive: pathname === '/tentang' || pathMatches(pathname, '/about'),
    },
    {
      id: 'event',
      href: '/events',
      label: 'Event',
      isActive: pathMatches(pathname, '/events') || pathMatches(pathname, '/event'),
    },
  ];

  const normalizedRole = String(role ?? '').toUpperCase();
  const isAdminRole = isAuthenticated && isSuperadmin(role);
  const isAuthorRole = isAuthenticated && normalizedRole === 'AUTHOR';

  if (isAdminRole) {
    items.push({
      id: 'admin',
      href: '/admin/authors',
      label: 'Dashboard Superadmin',
      isActive: pathMatches(pathname, '/admin'),
    });

    return items;
  }

  if (isAuthenticated) {
    items.push({
      id: 'dashboard',
      href: '/dashboard',
      label: isAuthorRole ? 'Dashboard Author' : 'Dashboard',
      isActive: pathMatches(pathname, '/dashboard'),
    });
  }

  return items;
}
