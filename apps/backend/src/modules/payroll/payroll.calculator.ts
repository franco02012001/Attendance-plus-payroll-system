import type { PayBasis } from '../../common/pay-basis';

export type MoneyLine = {
  code: string;
  label: string;
  amount: number;
};

export type PayslipInput = {
  payBasis: PayBasis;
  baseRate: number;
  scheduledDays: number;
  payableDays: number;
  minutesWorked: number;
  deductions: MoneyLine[];
};

export type PayslipAmounts = {
  earnings: MoneyLine[];
  deductions: MoneyLine[];
  gross: number;
  deductionsTotal: number;
  net: number;
};

export function calculatePayslip(input: PayslipInput): PayslipAmounts {
  const gross = grossPay(input);
  const deductionsTotal = input.deductions.reduce((sum, line) => sum + line.amount, 0);
  if (deductionsTotal > gross) {
    throw new Error('Deductions exceed gross pay');
  }
  return {
    earnings: [{ code: 'BASE', label: 'Base pay', amount: gross }],
    deductions: input.deductions,
    gross,
    deductionsTotal,
    net: gross - deductionsTotal,
  };
}

function grossPay(input: PayslipInput): number {
  if (input.payBasis === 'hourly') return Math.round((input.baseRate * input.minutesWorked) / 60);
  if (input.payBasis === 'daily') return input.baseRate * input.payableDays;
  if (input.scheduledDays === 0) return 0;
  return Math.round((input.baseRate * input.payableDays) / input.scheduledDays);
}
