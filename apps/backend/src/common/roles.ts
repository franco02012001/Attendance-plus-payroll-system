export const ROLES = ['admin', 'hr', 'manager', 'employee'] as const;

export type Role = (typeof ROLES)[number];

export type AuthUser = {
  userId: string;
  role: Role;
  employeeId?: string;
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}
