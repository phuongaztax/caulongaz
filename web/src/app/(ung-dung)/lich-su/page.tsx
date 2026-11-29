import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DangTai } from '@/components/ui';
import { LichSu } from './lich-su';

export const metadata: Metadata = { title: 'Lịch sử đặt sân' };

export default function TrangLichSu() {
  return (
    <Suspense fallback={<DangTai />}>
      <LichSu />
    </Suspense>
  );
}
