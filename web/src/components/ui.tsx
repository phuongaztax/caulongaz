'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { useEffect } from 'react';
import { MAU_TRANG_THAI, NHAN_TRANG_THAI } from '@/lib/dinh-dang';
import type { TrangThaiDat } from '@/lib/kieu';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type KieuNut = 'chinh' | 'phu' | 'nguy-hiem' | 'nhe';
const MAU_NUT: Record<KieuNut, string> = {
  chinh: 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-emerald-300',
  phu: 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  'nguy-hiem': 'bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300',
  nhe: 'text-emerald-700 hover:bg-emerald-50 disabled:text-slate-400',
};

export function Nut({
  kieu = 'chinh',
  dangXuLy,
  className,
  children,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { kieu?: KieuNut; dangXuLy?: boolean }) {
  return (
    <button
      type="button"
      {...p}
      disabled={p.disabled || dangXuLy}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed',
        MAU_NUT[kieu],
        className,
      )}
    >
      {dangXuLy && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}

/** Link điều hướng có giao diện nút (không lồng <button> trong <a>) */
export function LienKetNut({ href, kieu = 'chinh', children }: { href: string; kieu?: KieuNut; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition', MAU_NUT[kieu])}
    >
      {children}
    </Link>
  );
}

export function O({ nhan, goiY, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { nhan?: string; goiY?: string }) {
  return (
    <label className={cx('block text-sm', className)}>
      {nhan && <span className="mb-1 block font-medium text-slate-700">{nhan}</span>}
      <input
        {...p}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
      />
      {goiY && <span className="mt-1 block text-xs text-slate-500">{goiY}</span>}
    </label>
  );
}

export function Chon({
  nhan,
  className,
  children,
  ...p
}: SelectHTMLAttributes<HTMLSelectElement> & { nhan?: string }) {
  return (
    <label className={cx('block text-sm', className)}>
      {nhan && <span className="mb-1 block font-medium text-slate-700">{nhan}</span>}
      <select
        {...p}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {children}
      </select>
    </label>
  );
}

export function The({ tieuDe, phai, children, className }: { tieuDe?: ReactNode; phai?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5', className)}>
      {(tieuDe || phai) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {tieuDe && <h2 className="text-base font-semibold text-slate-900">{tieuDe}</h2>}
          {phai}
        </div>
      )}
      {children}
    </section>
  );
}

export function TieuDeTrang({ tieuDe, moTa, phai }: { tieuDe: string; moTa?: string; phai?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{tieuDe}</h1>
        {moTa && <p className="mt-1 text-sm text-slate-500">{moTa}</p>}
      </div>
      {phai}
    </div>
  );
}

export function NhanTrangThai({ trangThai }: { trangThai: TrangThaiDat }) {
  return (
    <span className={cx('inline-block rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', MAU_TRANG_THAI[trangThai])}>
      {NHAN_TRANG_THAI[trangThai]}
    </span>
  );
}

export function ThongBao({ loai = 'loi', children }: { loai?: 'loi' | 'thanh-cong' | 'thong-tin' | 'canh-bao'; children: ReactNode }) {
  if (!children) return null;
  const mau = {
    loi: 'bg-rose-50 text-rose-800 ring-rose-200',
    'thanh-cong': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    'thong-tin': 'bg-sky-50 text-sky-800 ring-sky-200',
    'canh-bao': 'bg-amber-50 text-amber-800 ring-amber-200',
  }[loai];
  return (
    <div role={loai === 'loi' ? 'alert' : 'status'} className={cx('rounded-lg px-3 py-2 text-sm ring-1', mau)}>
      {children}
    </div>
  );
}

export function DangTai({ chu = 'Đang tải…' }: { chu?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
      <span className="size-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
      {chu}
    </div>
  );
}

export function Trong({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export function HopThoai({
  mo,
  dong,
  tieuDe,
  children,
  rong = 'max-w-lg',
}: {
  mo: boolean;
  dong: () => void;
  tieuDe: string;
  children: ReactNode;
  rong?: string;
}) {
  useEffect(() => {
    if (!mo) return;
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && dong();
    window.addEventListener('keydown', phim);
    return () => window.removeEventListener('keydown', phim);
  }, [mo, dong]);
  if (!mo) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4" onClick={dong}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tieuDe}
        onClick={(e) => e.stopPropagation()}
        className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl', rong)}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{tieuDe}</h2>
          <button onClick={dong} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Đóng">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Dong({ nhan, children }: { nhan: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-slate-500">{nhan}</span>
      <span className="text-right font-medium text-slate-900">{children}</span>
    </div>
  );
}

export function SoLieu({ nhan, giaTri, mau = 'text-slate-900' }: { nhan: string; giaTri: string; mau?: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{nhan}</div>
      <div className={cx('mt-1 text-xl font-bold tabular-nums', mau)}>{giaTri}</div>
    </div>
  );
}

export function KhongCoQuyen() {
  return <ThongBao loai="canh-bao">Bạn không có quyền xem trang này.</ThongBao>;
}
