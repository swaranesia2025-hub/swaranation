import { Role } from '@prisma/client';

export type RoleLike = Role | string;

const ROLE_RANK: Record<string, number> = {
  USER: 0,
  AUTHOR: 1,
  SUPERADMIN: 2,
};

export const INTERACTION_ROLES: Role[] = [
  Role.USER,
  Role.AUTHOR,
  Role.SUPERADMIN,
];

export const POST_EDITOR_ROLES: Role[] = [Role.AUTHOR, Role.SUPERADMIN];

export function normalizeRole(role: RoleLike | null | undefined): string {
  if (!role) {
    return '';
  }

  return String(role).toUpperCase();
}

export function hasRoleLevel(
  role: RoleLike | null | undefined,
  requiredRole: Role,
): boolean {
  const normalizedRole = normalizeRole(role);
  const normalizedRequiredRole = normalizeRole(requiredRole);
  const roleRank = ROLE_RANK[normalizedRole] ?? -1;
  const requiredRank = ROLE_RANK[normalizedRequiredRole] ?? Number.MAX_SAFE_INTEGER;

  return roleRank >= requiredRank;
}

export function hasAnyRole(
  role: RoleLike | null | undefined,
  requiredRoles: readonly Role[],
): boolean {
  return requiredRoles.some((requiredRole) => hasRoleLevel(role, requiredRole));
}

export function isSuperadmin(role: RoleLike | null | undefined): boolean {
  return hasRoleLevel(role, Role.SUPERADMIN);
}
