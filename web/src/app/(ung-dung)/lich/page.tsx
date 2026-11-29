import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DangTai } from '@/components/ui';
import { LichDatSan } from './lich-dat-san';

export const metadata: Metadata = { title: 'Lịch đặt sân' };

export default function TrangLich() {
  return (
    <Suspense fallback={<DangTai />}>
      <LichDatSan />
    </Suspense>
  );
}
