'use client';

// UC13 — Hồ sơ cá nhân và đổi mật khẩu (mọi vai trò)
import { useState, type FormEvent } from 'react';
import { useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, Dong, Nut, O, The, ThongBao, TieuDeTrang } from '@/components/ui';
import { NHAN_VAI_TRO } from '@/lib/dinh-dang';
import { goiApi, LoiGoiApi } from '@/lib/goi-api';
import type { HoSo } from '@/lib/kieu';

export default function TrangTaiKhoan() {
  const { nguoiDung, taiLai } = useNguoiDung();
  if (!nguoiDung) return <DangTai />;
  return (
    <>
      <TieuDeTrang tieuDe="Tài khoản" />
      <div className="grid gap-4 lg:grid-cols-2">
        <HoSoCaNhan nd={nguoiDung} taiLai={() => taiLai()} />
        <DoiMatKhau />
      </div>
    </>
  );
}

function HoSoCaNhan({ nd, taiLai }: { nd: HoSo; taiLai: () => void }) {
  const [hoTen, setHoTen] = useState(nd.ho_ten);
  const [email, setEmail] = useState(nd.email ?? '');
  const [tb, setTb] = useState<{ loai: 'loi' | 'thanh-cong'; chu: string } | null>(null);

  async function luu(e: FormEvent) {
    e.preventDefault();
    try {
      await goiApi('/auth/toi', { method: 'PATCH', body: { ho_ten: hoTen, email: email || null } });
      setTb({ loai: 'thanh-cong', chu: 'Đã lưu hồ sơ' });
      taiLai();
    } catch (er) {
      setTb({ loai: 'loi', chu: er instanceof LoiGoiApi ? er.message : 'Có lỗi' });
    }
  }

  return (
    <The tieuDe="Hồ sơ">
      <div className="mb-3 divide-y divide-slate-100">
        <Dong nhan="Số điện thoại">{nd.so_dien_thoai}</Dong>
        <Dong nhan="Vai trò">{NHAN_VAI_TRO[nd.vai_tro]}</Dong>
      </div>
      <form onSubmit={luu} className="space-y-3">
        {tb && <ThongBao loai={tb.loai}>{tb.chu}</ThongBao>}
        <O nhan="Họ tên" value={hoTen} onChange={(e) => setHoTen(e.target.value)} required />
        <O nhan="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Nut type="submit">Lưu hồ sơ</Nut>
      </form>
    </The>
  );
}

function DoiMatKhau() {
  const [f, setF] = useState({ cu: '', moi: '', lai: '' });
  const [tb, setTb] = useState<{ loai: 'loi' | 'thanh-cong'; chu: string } | null>(null);

  async function gui(e: FormEvent) {
    e.preventDefault();
    if (f.moi !== f.lai) return setTb({ loai: 'loi', chu: 'Mật khẩu nhập lại không khớp' });
    try {
      await goiApi('/auth/doi-mat-khau', { method: 'POST', body: { mat_khau_cu: f.cu, mat_khau_moi: f.moi } });
      setTb({ loai: 'thanh-cong', chu: 'Đã đổi mật khẩu' });
      setF({ cu: '', moi: '', lai: '' });
    } catch (er) {
      setTb({ loai: 'loi', chu: er instanceof LoiGoiApi ? er.message : 'Có lỗi' });
    }
  }

  return (
    <The tieuDe="Đổi mật khẩu">
      <form onSubmit={gui} className="space-y-3">
        {tb && <ThongBao loai={tb.loai}>{tb.chu}</ThongBao>}
        <O nhan="Mật khẩu hiện tại" type="password" value={f.cu} onChange={(e) => setF({ ...f, cu: e.target.value })} required autoComplete="current-password" />
        <O nhan="Mật khẩu mới" type="password" value={f.moi} onChange={(e) => setF({ ...f, moi: e.target.value })} required minLength={8} goiY="Ít nhất 8 ký tự, có chữ và số" autoComplete="new-password" />
        <O nhan="Nhập lại mật khẩu mới" type="password" value={f.lai} onChange={(e) => setF({ ...f, lai: e.target.value })} required autoComplete="new-password" />
        <Nut type="submit">Đổi mật khẩu</Nut>
      </form>
    </The>
  );
}
