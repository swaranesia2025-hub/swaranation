import { describe, expect, it } from '@jest/globals';
import { getRoleNavigationItems } from './role-navigation';

describe('getRoleNavigationItems', () => {
  it('returns only public navigation for guest users', () => {
    const items = getRoleNavigationItems({
      pathname: '/',
      isAuthenticated: false,
      role: null,
    });

    const labels = items.map((item) => item.label);

    expect(labels).toEqual(['Beranda', 'Artikel', 'Tentang', 'Event']);
    expect(labels).not.toContain('Dashboard');
    expect(labels).not.toContain('Kelola Artikel');
    expect(labels).not.toContain('Dashboard Superadmin');
  });

  it('does not add dashboard for authenticated USER role', () => {
    const items = getRoleNavigationItems({
      pathname: '/dashboard',
      isAuthenticated: true,
      role: 'USER',
    });

    const labels = items.map((item) => item.label);

    expect(labels).not.toContain('Dashboard');
    expect(labels).not.toContain('Dashboard Author');
    expect(labels).not.toContain('Kelola Artikel');
    expect(labels).not.toContain('Dashboard Superadmin');
  });

  it('adds member dashboard only for AUTHOR role', () => {
    const items = getRoleNavigationItems({
      pathname: '/dashboard/posts',
      isAuthenticated: true,
      role: 'AUTHOR',
    });

    const labels = items.map((item) => item.label);

    expect(labels).toContain('Dashboard Author');
    expect(labels).not.toContain('Kelola Artikel');
    expect(labels).not.toContain('Dashboard Superadmin');
  });

  it('shows only superadmin dashboard link for SUPERADMIN role', () => {
    const items = getRoleNavigationItems({
      pathname: '/admin/authors',
      isAuthenticated: true,
      role: 'SUPERADMIN',
    });

    const labels = items.map((item) => item.label);

    expect(labels).toContain('Dashboard Superadmin');
    expect(labels).not.toContain('Dashboard');
    expect(labels).not.toContain('Dashboard Author');
    expect(labels).not.toContain('Kelola Artikel');
  });

  it('marks the relevant nav item as active based on pathname', () => {
    const postDetailItems = getRoleNavigationItems({
      pathname: '/posts/artikel-modern',
      isAuthenticated: false,
      role: null,
    });

    const aboutAliasItems = getRoleNavigationItems({
      pathname: '/about',
      isAuthenticated: false,
      role: null,
    });

    expect(postDetailItems.find((item) => item.id === 'articles')?.isActive).toBe(true);
    expect(aboutAliasItems.find((item) => item.id === 'about')?.isActive).toBe(true);
  });
});
