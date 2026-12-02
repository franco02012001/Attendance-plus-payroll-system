export const LEAVE_TYPES = ['vacation', 'sick', 'unpaid'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export function isPaidLeave(type: LeaveType): boolean {
  return type !== 'unpaid';
}
