import type { Metadata } from 'next';
import { PayrollScreen } from '@/features/payroll/payroll-screen';

export const metadata: Metadata = { title: 'Payroll' };

export default function PayrollPage() {
  return <PayrollScreen />;
}
