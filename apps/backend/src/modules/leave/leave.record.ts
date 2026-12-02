import type { LeaveStatus, LeaveType } from './leave-type';

export type LeaveRecord = {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  status: LeaveStatus;
  paid: boolean;
};

export type LeaveDays = {
  paidDays: number;
  unpaidDays: number;
};
