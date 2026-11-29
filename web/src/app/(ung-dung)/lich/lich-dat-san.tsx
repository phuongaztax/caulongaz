'use client';

// UC16 Xem lịch đặt sân (Nhân viên) + thao tác: UC14, UC06, UC07, UC08, UC04
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ChiTietDatSan } from '@/components/chi-tiet-dat-san';
import { laVaiTro, useNguoiDung } from '@/components/nguoi-dung';
import { Chon, DangTai, HopThoai, KhongCoQuyen, LienKetNut, NhanTrangThai, Nut, SoLieu, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { congNgay, homNay, khoangGio, NHAN_TRANG_THAI, ngay as fmtNgay, tien } from '@/lib/dinh-dang';
import { useApi } from '@/lib/goi-api';
import type { LuotDat, San, TrangThaiDat } from '@/lib/kieu';

export function LichDatSan() {
  const { nguoiDung } = useNguoiDung();
  const router = useRouter();
  const thamSo = useSearchParams();
  const ngay = thamSo.get('ngay') ?? homNay();
  const idMo = Number(thamSo.get('id')) || null;
  const [trangThai, setTrangThai] = useState<TrangThaiDat | ''>('');
  const [sanId, setSanId] = useState('');
  const [tim, setTim] = useState('');

  const laNv = laVaiTro(nguoiDung?.vai_tro, 'nhan_vien');
  const q = new URLSearchParams();
  if (tim.trim()) q.set('tim', tim.trim());
  else q.set('ngay', ngay);
  if (trangThai) q.set('trang_thai', trangThai);
  if (sanId) q.set('san_id', sanId);
  const { data, error, isLoading, mutate } = useApi<LuotDat[]>(laNv ? `/dat-san?${q}` : null, { refreshInterval: 20_000 });
  const { data: dsSan } = useApi<San[]>(laNv ? '/san' : null);

  if (!nguoiDung) return <DangTai />;
  if (!laNv) return <KhongCoQuyen />;

  const dieuHuong = (ngayMoi: string, id: number | null = null) =>
    router.replace(`/lich?ngay=${ngayMoi}${id ? `&id=${id}` : ''}`, { scroll: false });

  const ds = data ?? [];
  const dem = (t: TrangThaiDat) => ds.filter((d) => d.trang_thai === t).length;

  return (
    <>
      <TieuDeTrang
        tieuDe="Lịch đặt sân"
        moTa="Xác nhận cọc, nhận khách, gia hạn và thu tiền."
        phai={
          <LienKetNut href={`/dat-san?ngay=${ngay}`}>+ Đặt sân tại quầy</LienKetNut>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SoLieu nhan="Chờ cọc" giaTri={String(dem('cho_coc'))} mau="text-amber-600" />
        <SoLieu nhan="Đã đặt" giaTri={String(dem('da_dat'))} mau="text-sky-700" />
        <SoLieu nhan="Đang chơi" giaTri={String(dem('dang_choi'))} mau="text-emerald-700" />
        <SoLieu nhan="Đã thanh toán" giaTri={String(dem('da_thanh_toan'))} />
      </div>

      <The>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <Nut kieu="phu" onClick={() => dieuHuong(congNgay(ngay, -1))} aria-label="Ngày trước" disabled={!!tim.trim()}>
            ←
          </Nut>
          <input
            type="date"
            value={ngay}
            onChange={(e) => e.target.value && dieuHuong(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            aria-label="Chọn ngày"
            disabled={!!tim.trim()}
          />
          <Nut kieu="phu" onClick={() => dieuHuong(congNgay(ngay, 1))} aria-label="Ngày sau" disabled={!!tim.trim()}>
            →
          </Nut>
          <Nut kieu="nhe" onClick={() => dieuHuong(homNay())}>
            Hôm nay
          </Nut>
          <Chon value={sanId} onChange={(e) => setSanId(e.target.value)} aria-label="Lọc sân">
            <option value="">Tất cả sân</option>
            {(dsSan ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.ten}
              </option>
            ))}
          </Chon>
          <Chon value={trangThai} onChange={(e) => setTrangThai(e.target.value as TrangThaiDat | '')} aria-label="Lọc trạng thái">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(NHAN_TRANG_THAI).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Chon>
          <input
            value={tim}
            onChange={(e) => setTim(e.target.value)}
            placeholder="Tìm mã đặt, SĐT, tên khách…"
            className="min-w-52 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            aria-label="Tìm kiếm"
          />
        </div>
        <p className="mb-2 text-sm text-slate-500">{tim.trim() ? `Kết quả tìm “${tim.trim()}” (mọi ngày)` : fmtNgay(ngay)}</p>

        {error ? (
          <ThongBao>{error.message}</ThongBao>
        ) : isLoading || !data ? (
          <DangTai />
        ) : ds.length === 0 ? (
          <Trong>Không có lượt đặt nào.</Trong>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-3 font-medium">Giờ</th>
                  <th className="py-2 pr-3 font-medium">Sân</th>
                  <th className="py-2 pr-3 font-medium">Khách</th>
                  <th className="py-2 pr-3 font-medium">Mã</th>
                  <th className="py-2 pr-3 text-right font-medium">Còn phải trả</th>
                  <th className="py-2 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {ds.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => dieuHuong(ngay, d.id)}
                    className="cursor-pointer border-b border-slate-100 hover:bg-emerald-50/50"
                  >
                    <td className="whitespace-nowrap py-2.5 pr-3 font-medium tabular-nums">
                      {tim.trim() && <span className="mr-1 text-slate-500">{d.ngay.slice(8, 10)}/{d.ngay.slice(5, 7)}</span>}
                      {khoangGio(d.bat_dau, d.ket_thuc)}
                    </td>
                    <td className="py-2.5 pr-3">{d.ten_san}</td>
                    <td className="py-2.5 pr-3">
                      <div>{d.ten_khach}</div>
                      <div className="text-xs text-slate-500">
                        {d.sdt_khach} · {d.kenh === 'online' ? 'Online' : 'Tại quầy'}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{d.ma_dat}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{d.con_phai_tra ? tien(d.con_phai_tra) : '—'}</td>
                    <td className="py-2.5">
                      <NhanTrangThai trangThai={d.trang_thai} />
                      {d.trang_thai === 'cho_coc' && d.khach_bao_da_chuyen_luc && (
                        <div className="mt-0.5 text-xs text-amber-700">Khách báo đã chuyển</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </The>

      <HopThoai mo={idMo !== null} dong={() => dieuHuong(ngay)} tieuDe="Chi tiết lượt đặt">
        {idMo !== null && <ChiTietDatSan id={idMo} onThayDoi={() => mutate()} />}
      </HopThoai>
    </>
  );
}
