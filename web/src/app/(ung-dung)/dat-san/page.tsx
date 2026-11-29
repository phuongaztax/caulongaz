import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DangTai } from '@/components/ui';
import { DatSan } from './dat-san';

export const metadata: Metadata = { title: 'Đặt sân' };

export default function TrangDatSan() {
  return (
    <Suspense fallback={<DangTai />}>
      <DatSan />
    </Suspense>
  );
}
