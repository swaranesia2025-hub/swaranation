export type UserRole =
  | 'SUPERADMIN'
  | 'AUTHOR'
  | 'USER'
  | string;

const ROLE_RANK: Record<string, number> = {
  USER: 0,
  AUTHOR: 1,
  SUPERADMIN: 2,
};

function normalizeRole(role?: UserRole | null) {
  return String(role ?? '').toUpperCase();
}

export function hasRoleLevel(role: UserRole | null | undefined, requiredRole: UserRole) {
  const roleRank = ROLE_RANK[normalizeRole(role)] ?? -1;
  const requiredRank = ROLE_RANK[normalizeRole(requiredRole)] ?? Number.MAX_SAFE_INTEGER;
  return roleRank >= requiredRank;
}

export function isSuperadmin(role: UserRole | null | undefined) {
  return hasRoleLevel(role, 'SUPERADMIN');
}

export function canCreatePost(role: UserRole | null | undefined) {
  return hasRoleLevel(role, 'AUTHOR');
}

export function canInteract(role: UserRole | null | undefined) {
  return hasRoleLevel(role, 'USER');
}
