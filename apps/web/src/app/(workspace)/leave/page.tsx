import type { Metadata } from 'next';
import { LeaveScreen } from '@/features/leave/leave-screen';

export const metadata: Metadata = { title: 'Leave' };

export default function LeavePage() {
  return <LeaveScreen />;
}
