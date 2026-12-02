export const ROLES = ['admin', 'hr', 'manager', 'employee'] as const;
export type Role = (typeof ROLES)[number];

export type Session = {
  accessToken: string;
  userId: string;
  role: Role;
  employeeId?: string;
};

export type Page<T> = {
  items: T[];
  nextCursor?: string;
};

export type DepartmentRecord = { id: string; name: string; code: string };
export type PositionRecord = { id: string; name: string; departmentId: string };
export type ScheduleRecord = {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  workDays: number[];
  graceMinutes: number;
};

export type PayBasis = 'monthly' | 'daily' | 'hourly';
export type EmployeeRecord = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  departmentId: string;
  positionId: string;
  scheduleId: string;
  status: 'active' | 'inactive';
  payBasis: PayBasis;
  baseRate: number;
  hiredAt: string;
};

export type AttendanceRecord = {
  id: string;
  employeeId: string;
  workDate: string;
  clockIn: string;
  clockOut?: string;
  minutesWorked: number;
  status: 'present' | 'late';
  source: 'clock' | 'adjustment';
  adjustmentReason?: string;
};

export type LeaveType = 'vacation' | 'sick' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type LeaveRecord = {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  status: LeaveStatus;
  paid: boolean;
};

export type PayPeriodStatus = 'open' | 'processing' | 'processed';
export type PayPeriodRecord = {
  id: string;
  startDate: string;
  endDate: string;
  status: PayPeriodStatus;
};

export type MoneyLine = { code: string; label: string; amount: number };
export type PayslipRecord = {
  id: string;
  payPeriodId: string;
  employeeId: string;
  earnings: MoneyLine[];
  deductions: MoneyLine[];
  gross: number;
  deductionsTotal: number;
  net: number;
  scheduledDays: number;
  payableDays: number;
  minutesWorked: number;
  currency: string;
};

export function canReview(role: Role): boolean {
  return role === 'admin' || role === 'hr' || role === 'manager';
}

export function canWrite(role: Role): boolean {
  return role === 'admin' || role === 'hr';
}
