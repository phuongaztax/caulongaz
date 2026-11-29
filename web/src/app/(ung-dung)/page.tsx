'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useNguoiDung } from '@/components/nguoi-dung';
import { DangTai } from '@/components/ui';

// Trang chủ: chuyển tới trang chính theo vai trò
export default function TrangChu() {
  const { nguoiDung } = useNguoiDung();
  const router = useRouter();
  useEffect(() => {
    if (nguoiDung) router.replace(nguoiDung.vai_tro === 'khach' ? '/dat-san' : '/lich');
  }, [nguoiDung, router]);
  return <DangTai />;
}
