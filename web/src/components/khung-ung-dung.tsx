'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { laVaiTro, useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, ThongBao } from '@/components/ui';
import { NHAN_VAI_TRO } from '@/lib/dinh-dang';
import type { VaiTro } from '@/lib/kieu';

type MucMenu = { href: string; nhan: string; vaiTro: VaiTro[] };

const MENU: MucMenu[] = [
  { href: '/dat-san', nhan: 'Đặt sân', vaiTro: ['khach', 'nhan_vien'] },
  { href: '/lich-su', nhan: 'Lịch sử đặt sân', vaiTro: ['khach'] },
  { href: '/lich', nhan: 'Lịch đặt sân', vaiTro: ['nhan_vien'] },
  { href: '/hoan-coc', nhan: 'Hoàn cọc', vaiTro: ['chu_san'] },
  { href: '/doanh-thu', nhan: 'Doanh thu', vaiTro: ['chu_san'] },
  { href: '/quan-ly', nhan: 'Sân & bảng giá', vaiTro: ['chu_san'] },
  { href: '/nhan-vien', nhan: 'Nhân viên', vaiTro: ['chu_san'] },
];

export function KhungUngDung({ children }: { children: ReactNode }) {
  const { nguoiDung, loi, dangTai } = useNguoiDung();
  const duong = usePathname();
  const [moMenu, setMoMenu] = useState(false);

  const menu = MENU.filter((m) => m.vaiTro.some((v) => laVaiTro(nguoiDung?.vai_tro, v)));

  async function dangXuat() {
    await fetch('/api/phien', { method: 'DELETE' });
    location.replace('/dang-nhap');
  }

  const lienKet = (m: MucMenu) => {
    const dangChon = duong === m.href || duong.startsWith(`${m.href}/`);
    return (
      <Link
        key={m.href}
        href={m.href}
        onClick={() => setMoMenu(false)}
        className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
          dangChon ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        {m.nhan}
      </Link>
    );
  };

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-emerald-700">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-emerald-600 text-white">🏸</span>
            <span className="hidden sm:inline">Sân cầu lông</span>
          </Link>
          <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex">{menu.map(lienKet)}</nav>
          <div className="ml-auto flex items-center gap-2">
            {nguoiDung && (
              <Link href="/tai-khoan" className="hidden text-right text-sm leading-tight sm:block">
                <span className="block font-medium text-slate-900">{nguoiDung.ho_ten}</span>
                <span className="block text-xs text-slate-500">{NHAN_VAI_TRO[nguoiDung.vai_tro]}</span>
              </Link>
            )}
            <button onClick={dangXuat} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
              Đăng xuất
            </button>
            <button
              onClick={() => setMoMenu((v) => !v)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Mở menu"
              aria-expanded={moMenu}
            >
              ☰
            </button>
          </div>
        </div>
        {moMenu && (
          <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-2 lg:hidden">
            {menu.map(lienKet)}
            <Link href="/tai-khoan" onClick={() => setMoMenu(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600">
              Tài khoản
            </Link>
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {dangTai ? <DangTai /> : loi ? <ThongBao>{loi.message}</ThongBao> : children}
      </main>
    </div>
  );
}
