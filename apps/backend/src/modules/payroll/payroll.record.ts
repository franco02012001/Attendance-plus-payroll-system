import type { MoneyLine } from './payroll.calculator';

export type PayPeriodStatus = 'open' | 'processing' | 'processed';

export type PayPeriodRecord = {
  id: string;
  startDate: string;
  endDate: string;
  status: PayPeriodStatus;
};

export type PayslipDraft = {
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

export type PayslipRecord = PayslipDraft & {
  id: string;
  payPeriodId: string;
};
