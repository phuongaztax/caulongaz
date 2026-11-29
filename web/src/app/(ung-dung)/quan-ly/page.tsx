'use client';

// UC09 Quản lý sân, bảng giá và cấu hình — Chủ sân
import { useState, type FormEvent } from 'react';
import { useNguoiDung } from '@/components/nguoi-dung';
import { Chon, DangTai, KhongCoQuyen, Nut, O, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { ngay, tien } from '@/lib/dinh-dang';
import { goiApi, LoiGoiApi, useApi } from '@/lib/goi-api';
import type { BangGia, CauHinh, San } from '@/lib/kieu';

const THE = [
  { id: 'san', nhan: 'Sân' },
  { id: 'gia', nhan: 'Bảng giá' },
  { id: 'cau-hinh', nhan: 'Cấu hình' },
] as const;

/** Chạy thao tác, trả thông báo lỗi (nếu có) */
async function thu(fn: () => Promise<unknown>, setLoi: (s: string) => void) {
  setLoi('');
  try {
    await fn();
    return true;
  } catch (e) {
    setLoi(e instanceof LoiGoiApi ? e.message : 'Có lỗi xảy ra');
    return false;
  }
}

export default function TrangQuanLy() {
  const { nguoiDung } = useNguoiDung();
  const [the, setThe] = useState<(typeof THE)[number]['id']>('san');
  if (!nguoiDung) return <DangTai />;
  if (nguoiDung.vai_tro !== 'chu_san') return <KhongCoQuyen />;

  return (
    <>
      <TieuDeTrang tieuDe="Sân & bảng giá" moTa="Quản lý sân, giá thuê theo khung giờ và các quy định chung." />
      <div role="tablist" className="mb-4 flex gap-1 rounded-xl bg-slate-200/60 p-1 sm:w-fit">
        {THE.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={the === t.id}
            onClick={() => setThe(t.id)}
            className={`flex-1 rounded-lg px-4 py-1.5 text-sm font-medium sm:flex-none ${the === t.id ? 'bg-white shadow-sm' : 'text-slate-600'}`}
          >
            {t.nhan}
          </button>
        ))}
      </div>
      {the === 'san' && <QuanLySan />}
      {the === 'gia' && <QuanLyBangGia />}
      {the === 'cau-hinh' && <QuanLyCauHinh />}
    </>
  );
}

function QuanLySan() {
  const { data, mutate } = useApi<San[]>('/san');
  const [ten, setTen] = useState('');
  const [loi, setLoi] = useState('');

  async function them(e: FormEvent) {
    e.preventDefault();
    if (await thu(() => goiApi('/san', { method: 'POST', body: { ten } }), setLoi)) {
      setTen('');
      mutate();
    }
  }
  const sua = (s: San, body: Partial<San>) => thu(() => goiApi(`/san/${s.id}`, { method: 'PATCH', body }), setLoi).then(() => mutate());

  return (
    <The tieuDe="Danh sách sân">
      <ThongBao>{loi}</ThongBao>
      {!data ? (
        <DangTai />
      ) : (
        <ul className="my-2 divide-y divide-slate-100">
          {data.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-24 font-medium">{s.ten}</span>
              <span className={`text-xs ${s.dang_hoat_dong ? 'text-emerald-700' : 'text-slate-500'}`}>
                {s.dang_hoat_dong ? 'Đang hoạt động' : 'Tạm ngưng'}
              </span>
              <input
                defaultValue={s.ghi_chu ?? ''}
                placeholder="Ghi chú"
                onBlur={(e) => e.target.value !== (s.ghi_chu ?? '') && sua(s, { ghi_chu: e.target.value || null })}
                className="min-w-40 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-sm"
                aria-label={`Ghi chú ${s.ten}`}
              />
              <Nut kieu="phu" onClick={() => sua(s, { dang_hoat_dong: !s.dang_hoat_dong })}>
                {s.dang_hoat_dong ? 'Tạm ngưng' : 'Mở lại'}
              </Nut>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={them} className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
        <O value={ten} onChange={(e) => setTen(e.target.value)} placeholder="Tên sân mới, vd Sân 5" required className="flex-1" aria-label="Tên sân mới" />
        <Nut type="submit">Thêm sân</Nut>
      </form>
      <p className="mt-2 text-xs text-slate-500">Sân tạm ngưng không nhận lượt đặt mới; lượt đã đặt giữ nguyên.</p>
    </The>
  );
}

function QuanLyBangGia() {
  const { data, mutate } = useApi<BangGia[]>('/bang-gia');
  const [loi, setLoi] = useState('');
  const [f, setF] = useState({ loai_ngay: 'ngay_thuong', tu_gio: '05:00', den_gio: '17:00', don_gia: '80000', ap_dung_tu: '', ap_dung_den: '' });

  async function them(e: FormEvent) {
    e.preventDefault();
    const body = {
      loai_ngay: f.loai_ngay,
      tu_gio: f.tu_gio,
      den_gio: f.den_gio,
      don_gia: Number(f.don_gia),
      ap_dung_tu: f.ap_dung_tu,
      ...(f.ap_dung_den && { ap_dung_den: f.ap_dung_den }),
    };
    if (await thu(() => goiApi('/bang-gia', { method: 'POST', body }), setLoi)) mutate();
  }

  const ketThuc = async (g: BangGia) => {
    const d = prompt('Ngày cuối áp dụng giá này (YYYY-MM-DD):', g.ap_dung_den ?? '');
    if (d === null) return;
    await thu(() => goiApi(`/bang-gia/${g.id}`, { method: 'PATCH', body: { ap_dung_den: d || null } }), setLoi);
    mutate();
  };
  const xoa = async (g: BangGia) => {
    if (!confirm('Xóa dòng giá này?')) return;
    await thu(() => goiApi(`/bang-gia/${g.id}`, { method: 'DELETE' }), setLoi);
    mutate();
  };

  return (
    <div className="space-y-4">
      <The tieuDe="Bảng giá theo khung giờ">
        <ThongBao>{loi}</ThongBao>
        {!data ? (
          <DangTai />
        ) : data.length === 0 ? (
          <Trong>Chưa có giá.</Trong>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-3 font-medium">Loại ngày</th>
                  <th className="py-2 pr-3 font-medium">Khung giờ</th>
                  <th className="py-2 pr-3 text-right font-medium">Đơn giá / giờ</th>
                  <th className="py-2 pr-3 font-medium">Áp dụng</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((g) => (
                  <tr key={g.id} className="border-b border-slate-100">
                    <td className="py-2 pr-3">{g.loai_ngay === 'cuoi_tuan' ? 'Cuối tuần (T7, CN)' : 'Ngày thường'}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {g.tu_gio.slice(0, 5)}–{g.den_gio.slice(0, 5)}
                    </td>
                    <td className="py-2 pr-3 text-right font-medium tabular-nums">{tien(g.don_gia)}</td>
                    <td className="py-2 pr-3 text-slate-600">
                      {ngay(g.ap_dung_tu)} → {g.ap_dung_den ? ngay(g.ap_dung_den) : 'nay'}
                    </td>
                    <td className="whitespace-nowrap py-2 text-right">
                      <Nut kieu="nhe" onClick={() => ketThuc(g)}>
                        Kết thúc
                      </Nut>
                      <Nut kieu="nhe" className="text-rose-700 hover:bg-rose-50" onClick={() => xoa(g)}>
                        Xóa
                      </Nut>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Đổi giá từ một ngày: bấm “Kết thúc” dòng cũ ở ngày trước đó, rồi thêm dòng mới. Lượt đã đặt giữ giá lúc đặt.
        </p>
      </The>

      <The tieuDe="Thêm dòng giá">
        <form onSubmit={them} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Chon nhan="Loại ngày" value={f.loai_ngay} onChange={(e) => setF({ ...f, loai_ngay: e.target.value })}>
            <option value="ngay_thuong">Ngày thường</option>
            <option value="cuoi_tuan">Cuối tuần</option>
          </Chon>
          <O nhan="Từ giờ" type="time" step={1800} value={f.tu_gio} onChange={(e) => setF({ ...f, tu_gio: e.target.value })} required />
          <O nhan="Đến giờ" type="time" step={1800} value={f.den_gio} onChange={(e) => setF({ ...f, den_gio: e.target.value })} required />
          <O nhan="Đơn giá (đ/giờ)" type="number" min={1000} step={1000} value={f.don_gia} onChange={(e) => setF({ ...f, don_gia: e.target.value })} required />
          <O nhan="Áp dụng từ" type="date" value={f.ap_dung_tu} onChange={(e) => setF({ ...f, ap_dung_tu: e.target.value })} required />
          <O nhan="Đến (trống = mãi)" type="date" value={f.ap_dung_den} onChange={(e) => setF({ ...f, ap_dung_den: e.target.value })} />
          <div className="sm:col-span-3 lg:col-span-6">
            <Nut type="submit">Thêm giá</Nut>
          </div>
        </form>
      </The>
    </div>
  );
}

function QuanLyCauHinh() {
  const { data, mutate } = useApi<CauHinh>('/cau-hinh', { revalidateOnFocus: false });
  if (!data) return <DangTai />;
  return <FormCauHinh banDau={data} daLuu={() => mutate()} />;
}

function FormCauHinh({ banDau, daLuu: sauKhiLuu }: { banDau: CauHinh; daLuu: () => void }) {
  const [f, setF] = useState<CauHinh>(banDau);
  const [loi, setLoi] = useState('');
  const [daLuu, setDaLuu] = useState(false);
  const so = (k: keyof CauHinh) => (e: { target: { value: string } }) => setF({ ...f, [k]: Number(e.target.value) });
  const chu = (k: keyof CauHinh) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function luu(e: FormEvent) {
    e.preventDefault();
    setDaLuu(false);
    const body = {
      ...f,
      gio_mo_cua: f.gio_mo_cua.slice(0, 5),
      gio_dong_cua: f.gio_dong_cua.slice(0, 5),
      ngan_hang_bin: f.ngan_hang_bin || null,
      so_tai_khoan: f.so_tai_khoan || null,
      chu_tai_khoan: f.chu_tai_khoan || null,
    };
    delete (body as Partial<CauHinh> & { id?: boolean }).id;
    if (await thu(() => goiApi('/cau-hinh', { method: 'PATCH', body }), setLoi)) {
      setDaLuu(true);
      sauKhiLuu();
    }
  }

  return (
    <form onSubmit={luu} className="space-y-4">
      <The tieuDe="Giờ hoạt động & đặt sân">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <O nhan="Giờ mở cửa" type="time" value={f.gio_mo_cua.slice(0, 5)} onChange={chu('gio_mo_cua')} required />
          <O nhan="Giờ đóng cửa" type="time" value={f.gio_dong_cua.slice(0, 5)} onChange={chu('gio_dong_cua')} required />
          <Chon nhan="Bước chọn giờ" value={f.buoc_phut} onChange={so('buoc_phut')}>
            <option value={15}>15 phút</option>
            <option value={30}>30 phút</option>
            <option value={60}>60 phút</option>
          </Chon>
          <O nhan="Thời lượng tối thiểu (phút)" type="number" min={15} step={15} value={f.thoi_luong_toi_thieu_phut} onChange={so('thoi_luong_toi_thieu_phut')} />
          <O nhan="Đặt online trước ít nhất (phút)" type="number" min={0} value={f.dat_truoc_toi_thieu_phut} onChange={so('dat_truoc_toi_thieu_phut')} />
          <O nhan="Hạn hủy trước giờ chơi (phút)" type="number" min={0} value={f.han_huy_truoc_phut} onChange={so('han_huy_truoc_phut')} />
          <O nhan="Đến trễ tối đa (phút)" type="number" min={0} value={f.tre_toi_da_phut} onChange={so('tre_toi_da_phut')} goiY="Quá hạn → Không đến, mất cọc" />
        </div>
      </The>
      <The tieuDe="Cọc online (VietQR)">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <O nhan="Tỷ lệ cọc (%)" type="number" min={0} max={100} value={f.ty_le_coc} onChange={so('ty_le_coc')} />
          <O nhan="Giữ chỗ chờ cọc (phút)" type="number" min={1} value={f.giu_cho_coc_phut} onChange={so('giu_cho_coc_phut')} />
          <O nhan="Mã BIN ngân hàng" value={f.ngan_hang_bin ?? ''} onChange={chu('ngan_hang_bin')} placeholder="vd 970436 (VCB)" pattern="\d{6}" />
          <O nhan="Số tài khoản" value={f.so_tai_khoan ?? ''} onChange={chu('so_tai_khoan')} />
          <O nhan="Chủ tài khoản" value={f.chu_tai_khoan ?? ''} onChange={chu('chu_tai_khoan')} placeholder="IN HOA KHÔNG DẤU" />
        </div>
      </The>
      <ThongBao>{loi}</ThongBao>
      {daLuu && <ThongBao loai="thanh-cong">Đã lưu cấu hình.</ThongBao>}
      <Nut type="submit">Lưu cấu hình</Nut>
    </form>
  );
}
