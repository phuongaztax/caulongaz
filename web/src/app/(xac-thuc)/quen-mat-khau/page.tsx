'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Nut, O, ThongBao } from '@/components/ui';
import { goiApi, LoiGoiApi } from '@/lib/goi-api';

// UC13 — Quên mật khẩu: nhận mã 6 số → đặt mật khẩu mới
export default function TrangQuenMatKhau() {
  const [buoc, setBuoc] = useState<1 | 2 | 3>(1);
  const [dangNhap, setDangNhap] = useState('');
  const [ma, setMa] = useState('');
  const [maDev, setMaDev] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  async function chay(fn: () => Promise<void>) {
    setLoi('');
    setDangGui(true);
    try {
      await fn();
    } catch (e) {
      setLoi(e instanceof LoiGoiApi ? e.message : 'Có lỗi xảy ra');
    } finally {
      setDangGui(false);
    }
  }

  const guiMa = (e: FormEvent) => {
    e.preventDefault();
    chay(async () => {
      const r = await goiApi<{ ma_dev?: string }>('/auth/quen-mat-khau', { method: 'POST', body: { dang_nhap: dangNhap } });
      setMaDev(r.ma_dev ?? '');
      setBuoc(2);
    });
  };

  const datLai = (e: FormEvent) => {
    e.preventDefault();
    chay(async () => {
      await goiApi('/auth/dat-lai-mat-khau', { method: 'POST', body: { dang_nhap: dangNhap, ma, mat_khau_moi: matKhau } });
      setBuoc(3);
    });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Quên mật khẩu</h2>
      <ThongBao>{loi}</ThongBao>

      {buoc === 1 && (
        <form onSubmit={guiMa} className="space-y-4">
          <O nhan="Số điện thoại hoặc email" value={dangNhap} onChange={(e) => setDangNhap(e.target.value)} required autoFocus />
          <Nut type="submit" className="w-full" dangXuLy={dangGui}>
            Gửi mã đặt lại
          </Nut>
        </form>
      )}

      {buoc === 2 && (
        <form onSubmit={datLai} className="space-y-4">
          <ThongBao loai="thong-tin">Nếu tài khoản tồn tại, mã 6 số đã được gửi. Mã có hiệu lực 15 phút.</ThongBao>
          {maDev && (
            <ThongBao loai="canh-bao">
              Môi trường thử nghiệm (chưa có SMS/email): mã của bạn là <b className="font-mono">{maDev}</b>
            </ThongBao>
          )}
          <O nhan="Mã 6 số" value={ma} onChange={(e) => setMa(e.target.value)} inputMode="numeric" pattern="\d{6}" required />
          <O
            nhan="Mật khẩu mới"
            type="password"
            value={matKhau}
            onChange={(e) => setMatKhau(e.target.value)}
            minLength={8}
            goiY="Ít nhất 8 ký tự, có chữ và số"
            required
            autoComplete="new-password"
          />
          <Nut type="submit" className="w-full" dangXuLy={dangGui}>
            Đặt lại mật khẩu
          </Nut>
        </form>
      )}

      {buoc === 3 && <ThongBao loai="thanh-cong">Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.</ThongBao>}

      <p className="text-center text-sm">
        <Link href="/dang-nhap" className="text-emerald-700 hover:underline">
          Quay lại đăng nhập
        </Link>
      </p>
    </div>
  );
}
