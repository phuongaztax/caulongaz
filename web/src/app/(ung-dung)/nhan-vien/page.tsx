'use client';

// UC12 Quản lý nhân viên — Chủ sân
import { useState, type FormEvent } from 'react';
import { useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, HopThoai, KhongCoQuyen, Nut, O, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { ngayGio } from '@/lib/dinh-dang';
import { goiApi, LoiGoiApi, useApi } from '@/lib/goi-api';
import type { NguoiDung } from '@/lib/kieu';

export default function TrangNhanVien() {
  const { nguoiDung } = useNguoiDung();
  const laChuSan = nguoiDung?.vai_tro === 'chu_san';
  const { data, error, mutate } = useApi<NguoiDung[]>(laChuSan ? '/nhan-vien' : null);
  const [moTao, setMoTao] = useState(false);
  const [datLai, setDatLai] = useState<NguoiDung | null>(null);
  const [loi, setLoi] = useState('');

  if (!nguoiDung) return <DangTai />;
  if (!laChuSan) return <KhongCoQuyen />;

  async function khoa(nv: NguoiDung) {
    if (!nv.bi_khoa && !confirm(`Khóa tài khoản ${nv.ho_ten}? Nhân viên sẽ bị đăng xuất ngay.`)) return;
    setLoi('');
    try {
      await goiApi(`/nhan-vien/${nv.id}`, { method: 'PATCH', body: { bi_khoa: !nv.bi_khoa } });
      mutate();
    } catch (e) {
      setLoi(e instanceof LoiGoiApi ? e.message : 'Có lỗi');
    }
  }

  return (
    <>
      <TieuDeTrang tieuDe="Nhân viên" moTa="Tạo tài khoản, khóa / mở khóa, đặt lại mật khẩu." phai={<Nut onClick={() => setMoTao(true)}>+ Thêm nhân viên</Nut>} />
      <The>
        <ThongBao>{loi}</ThongBao>
        {error ? (
          <ThongBao>{error.message}</ThongBao>
        ) : !data ? (
          <DangTai />
        ) : data.length === 0 ? (
          <Trong>Chưa có nhân viên.</Trong>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.map((nv) => (
              <li key={nv.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-48 flex-1">
                  <div className="font-medium">
                    {nv.ho_ten}{' '}
                    {nv.bi_khoa && <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-xs text-rose-700">Đã khóa</span>}
                  </div>
                  <div className="text-sm text-slate-500">
                    {nv.so_dien_thoai}
                    {nv.email ? ` · ${nv.email}` : ''}
                  </div>
                  <div className="text-xs text-slate-400">Đăng nhập gần nhất: {nv.lan_dang_nhap_cuoi ? ngayGio(nv.lan_dang_nhap_cuoi) : 'chưa'}</div>
                </div>
                <Nut kieu="phu" onClick={() => setDatLai(nv)}>
                  Đặt lại mật khẩu
                </Nut>
                <Nut kieu={nv.bi_khoa ? 'phu' : 'nguy-hiem'} onClick={() => khoa(nv)}>
                  {nv.bi_khoa ? 'Mở khóa' : 'Khóa'}
                </Nut>
              </li>
            ))}
          </ul>
        )}
      </The>

      <HopThoai mo={moTao} dong={() => setMoTao(false)} tieuDe="Thêm nhân viên">
        <FormTaoNhanVien
          xong={() => {
            setMoTao(false);
            mutate();
          }}
        />
      </HopThoai>
      <HopThoai mo={datLai !== null} dong={() => setDatLai(null)} tieuDe={`Đặt lại mật khẩu — ${datLai?.ho_ten ?? ''}`}>
        {datLai && <FormDatLaiMatKhau nv={datLai} xong={() => setDatLai(null)} />}
      </HopThoai>
    </>
  );
}

function FormTaoNhanVien({ xong }: { xong: () => void }) {
  const [f, setF] = useState({ ho_ten: '', so_dien_thoai: '', email: '', mat_khau: '' });
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const doi = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function gui(e: FormEvent) {
    e.preventDefault();
    setLoi('');
    setDangGui(true);
    try {
      await goiApi('/nhan-vien', { method: 'POST', body: { ...f, email: f.email || undefined } });
      xong();
    } catch (er) {
      setLoi(er instanceof LoiGoiApi ? er.message : 'Có lỗi');
    } finally {
      setDangGui(false);
    }
  }

  return (
    <form onSubmit={gui} className="space-y-3">
      <ThongBao>{loi}</ThongBao>
      <O nhan="Họ tên" value={f.ho_ten} onChange={doi('ho_ten')} required />
      <O nhan="Số điện thoại (tên đăng nhập)" value={f.so_dien_thoai} onChange={doi('so_dien_thoai')} required pattern="0\d{9}" inputMode="tel" />
      <O nhan="Email (không bắt buộc)" type="email" value={f.email} onChange={doi('email')} />
      <O nhan="Mật khẩu ban đầu" type="text" value={f.mat_khau} onChange={doi('mat_khau')} required minLength={8} goiY="Ít nhất 8 ký tự, có chữ và số. Báo nhân viên đổi sau khi đăng nhập." />
      <Nut type="submit" className="w-full" dangXuLy={dangGui}>
        Tạo tài khoản
      </Nut>
    </form>
  );
}

function FormDatLaiMatKhau({ nv, xong }: { nv: NguoiDung; xong: () => void }) {
  const [matKhau, setMatKhau] = useState('');
  const [loi, setLoi] = useState('');
  async function gui(e: FormEvent) {
    e.preventDefault();
    setLoi('');
    try {
      await goiApi(`/nhan-vien/${nv.id}`, { method: 'PATCH', body: { mat_khau: matKhau } });
      xong();
    } catch (er) {
      setLoi(er instanceof LoiGoiApi ? er.message : 'Có lỗi');
    }
  }
  return (
    <form onSubmit={gui} className="space-y-3">
      <ThongBao>{loi}</ThongBao>
      <O nhan="Mật khẩu mới" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} required minLength={8} goiY="Ít nhất 8 ký tự, có chữ và số" />
      <Nut type="submit" className="w-full">
        Lưu mật khẩu
      </Nut>
    </form>
  );
}
