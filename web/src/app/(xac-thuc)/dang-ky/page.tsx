'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Nut, O, ThongBao } from '@/components/ui';

// UC13 — Khách tự đăng ký
export default function TrangDangKy() {
  const [f, setF] = useState({ ho_ten: '', so_dien_thoai: '', email: '', mat_khau: '', nhap_lai: '' });
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const doi = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function gui(e: FormEvent) {
    e.preventDefault();
    setLoi('');
    if (f.mat_khau !== f.nhap_lai) return setLoi('Mật khẩu nhập lại không khớp');
    setDangGui(true);
    const res = await fetch('/api/phien/dang-ky', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ho_ten: f.ho_ten,
        so_dien_thoai: f.so_dien_thoai,
        mat_khau: f.mat_khau,
        ...(f.email && { email: f.email }),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const chiTiet = (data.chi_tiet ?? []).map((c: { loi: string }) => c.loi).join('; ');
      setLoi(chiTiet || data.loi || 'Đăng ký không thành công');
      setDangGui(false);
      return;
    }
    location.replace('/dat-san');
  }

  return (
    <form onSubmit={gui} className="space-y-4">
      <h2 className="text-lg font-semibold">Đăng ký tài khoản khách</h2>
      <ThongBao>{loi}</ThongBao>
      <O nhan="Họ tên" value={f.ho_ten} onChange={doi('ho_ten')} required autoComplete="name" />
      <O
        nhan="Số điện thoại"
        value={f.so_dien_thoai}
        onChange={doi('so_dien_thoai')}
        required
        inputMode="tel"
        pattern="0\d{9}"
        title="10 chữ số, bắt đầu bằng 0"
        autoComplete="tel"
      />
      <O nhan="Email (không bắt buộc)" type="email" value={f.email} onChange={doi('email')} autoComplete="email" />
      <O
        nhan="Mật khẩu"
        type="password"
        value={f.mat_khau}
        onChange={doi('mat_khau')}
        required
        minLength={8}
        goiY="Ít nhất 8 ký tự, có chữ và số"
        autoComplete="new-password"
      />
      <O nhan="Nhập lại mật khẩu" type="password" value={f.nhap_lai} onChange={doi('nhap_lai')} required autoComplete="new-password" />
      <Nut type="submit" className="w-full" dangXuLy={dangGui}>
        Đăng ký
      </Nut>
      <p className="text-center text-sm text-slate-500">
        Đã có tài khoản?{' '}
        <Link href="/dang-nhap" className="text-emerald-700 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
