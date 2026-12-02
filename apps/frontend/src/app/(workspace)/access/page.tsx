import type { Metadata } from 'next';
import { AccessScreen } from '@/features/access/access-screen';

export const metadata: Metadata = { title: 'Access' };

export default function AccessPage() {
  return <AccessScreen />;
}
