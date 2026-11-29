import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormDangNhap } from './form-dang-nhap';

export const metadata: Metadata = { title: 'Đăng nhập' };

export default function TrangDangNhap() {
  return (
    <Suspense>
      <FormDangNhap />
    </Suspense>
  );
}
