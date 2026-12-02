import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './roles';

const PRIVILEGED = new Set<AuthUser['role']>(['admin', 'hr', 'manager']);

export function assertSelfOrPrivileged(actor: AuthUser, employeeId: string): void {
  if (!PRIVILEGED.has(actor.role) && actor.employeeId !== employeeId) {
    throw new ForbiddenException('You can only act for your own employee record');
  }
}
