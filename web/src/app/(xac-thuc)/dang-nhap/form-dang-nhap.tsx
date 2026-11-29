'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Nut, O, ThongBao } from '@/components/ui';

const TAI_KHOAN_MAU = [
  { nhan: 'Chủ sân', sdt: '0900000000' },
  { nhan: 'Nhân viên', sdt: '0900000001' },
  { nhan: 'Khách', sdt: '0900000002' },
];

export function FormDangNhap() {
  const tiep = useSearchParams().get('tiep');
  const [dangNhap, setDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  async function gui(e: FormEvent) {
    e.preventDefault();
    setLoi('');
    setDangGui(true);
    const res = await fetch('/api/phien', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dang_nhap: dangNhap, mat_khau: matKhau }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoi(data.loi ?? 'Đăng nhập không thành công');
      setDangGui(false);
      return;
    }
    // Chỉ cho chuyển tới đường dẫn nội bộ
    location.replace(tiep?.startsWith('/') && !tiep.startsWith('//') ? tiep : '/');
  }

  return (
    <form onSubmit={gui} className="space-y-4">
      <h2 className="text-lg font-semibold">Đăng nhập</h2>
      <ThongBao>{loi}</ThongBao>
      <O
        nhan="Số điện thoại hoặc email"
        value={dangNhap}
        onChange={(e) => setDangNhap(e.target.value)}
        autoComplete="username"
        required
        autoFocus
      />
      <O
        nhan="Mật khẩu"
        type="password"
        value={matKhau}
        onChange={(e) => setMatKhau(e.target.value)}
        autoComplete="current-password"
        required
      />
      <Nut type="submit" className="w-full" dangXuLy={dangGui}>
        Đăng nhập
      </Nut>
      <div className="flex justify-between text-sm">
        <Link href="/dang-ky" className="text-emerald-700 hover:underline">
          Đăng ký tài khoản
        </Link>
        <Link href="/quen-mat-khau" className="text-slate-500 hover:underline">
          Quên mật khẩu?
        </Link>
      </div>

      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        <p className="mb-2 font-medium">Tài khoản mẫu (mật khẩu CauLong@2026)</p>
        <div className="flex flex-wrap gap-2">
          {TAI_KHOAN_MAU.map((t) => (
            <button
              key={t.sdt}
              type="button"
              onClick={() => {
                setDangNhap(t.sdt);
                setMatKhau('CauLong@2026');
              }}
              className="rounded-md bg-white px-2 py-1 ring-1 ring-slate-200 hover:ring-emerald-400"
            >
              {t.nhan} · {t.sdt}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
