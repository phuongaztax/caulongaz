'use client';

// UC02 Xem sân trống · UC03 Đặt sân (Khách: online → cọc UC11; Nhân viên: tại quầy)
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { laVaiTro, useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, Dong, KhongCoQuyen, Nut, O, The, ThongBao, TieuDeTrang } from '@/components/ui';
import { congNgay, gioTuPhut, homNay, ngay as fmtNgay, phutTuGio, thoiDiem, tien } from '@/lib/dinh-dang';
import { useBayGio } from '@/lib/bay-gio';
import { goiApi, LoiGoiApi, useApi } from '@/lib/goi-api';
import type { BaoGia, CauHinh, ChiTietLuotDat, San, SanTrong } from '@/lib/kieu';

type Chon = { sanId: number; tu: number; den: number }; // phút từ 0h, [tu, den)

export function DatSan() {
  const { nguoiDung } = useNguoiDung();
  const router = useRouter();
  const thamSo = useSearchParams();
  const [ngayChon, setNgayChon] = useState(thamSo.get('ngay') ?? homNay());
  const [chon, setChon] = useState<Chon | null>(null);
  const [khach, setKhach] = useState({ ten: '', sdt: '' });
  const [loi, setLoi] = useState('');
  const [dangDat, setDangDat] = useState(false);

  const laKhach = nguoiDung?.vai_tro === 'khach';
  const { data: ch } = useApi<CauHinh>('/cau-hinh');
  const { data: dsSan } = useApi<San[]>('/san');
  const { data: trong, isLoading, mutate } = useApi<SanTrong>(`/san-trong?ngay=${ngayChon}`, { refreshInterval: 30_000 });

  // Các khung trống theo sân → Set phút bắt đầu
  const khungTrong = useMemo(() => {
    const m = new Map<number, Map<number, number>>();
    for (const s of trong?.san ?? []) {
      const k = new Map<number, number>();
      for (const kh of s.khung_trong) k.set(phutTuGio(gioVN(kh.bat_dau)), kh.gia_khung);
      m.set(s.san_id, k);
    }
    return m;
  }, [trong]);

  const cot = useMemo(() => {
    if (!ch) return [];
    const ds: number[] = [];
    for (let p = phutTuGio(ch.gio_mo_cua); p < phutTuGio(ch.gio_dong_cua); p += ch.buoc_phut) ds.push(p);
    return ds;
  }, [ch]);

  const sanHoatDong = (dsSan ?? []).filter((s) => s.dang_hoat_dong);

  // Khách đặt online phải trước giờ chơi ≥ dat_truoc_toi_thieu_phut (QT-03)
  const bayGio = useBayGio();
  const somNhat = !ch || !laKhach ? -Infinity : bayGio + ch.dat_truoc_toi_thieu_phut * 60_000;

  const datDuoc = (sanId: number, phut: number) =>
    khungTrong.get(sanId)?.has(phut) === true && new Date(thoiDiem(ngayChon, gioTuPhut(phut))).getTime() >= somNhat;

  function bamO(sanId: number, phut: number) {
    if (!ch || !datDuoc(sanId, phut)) return;
    setLoi('');
    const buoc = ch.buoc_phut;
    const toiThieu = ch.thoi_luong_toi_thieu_phut;
    // Click lần 2 cùng sân, từ điểm bắt đầu trở đi → kéo dài / rút ngắn tới ô này
    if (chon && chon.sanId === sanId && phut >= chon.tu) {
      const den = Math.max(phut + buoc, chon.tu + toiThieu);
      for (let p = chon.tu; p < den; p += buoc) if (!datDuoc(sanId, p)) return setLoi('Khoảng giờ chọn có ô đã có người đặt');
      return setChon({ sanId, tu: chon.tu, den });
    }
    // Click mới → chọn thời lượng tối thiểu từ ô này
    for (let p = phut; p < phut + toiThieu; p += buoc) {
      if (!datDuoc(sanId, p)) return setLoi(`Cần ít nhất ${toiThieu} phút trống liên tiếp từ ô này`);
    }
    setChon({ sanId, tu: phut, den: phut + toiThieu });
  }

  const batDau = chon ? thoiDiem(ngayChon, gioTuPhut(chon.tu)) : null;
  const ketThuc = chon ? thoiDiem(ngayChon, gioTuPhut(chon.den)) : null;
  const { data: baoGia } = useApi<BaoGia>(
    chon ? `/dat-san/bao-gia?san_id=${chon.sanId}&bat_dau=${encodeURIComponent(batDau!)}&ket_thuc=${encodeURIComponent(ketThuc!)}` : null,
  );

  async function dat() {
    if (!chon) return;
    setLoi('');
    setDangDat(true);
    try {
      const body = laKhach
        ? { san_id: chon.sanId, bat_dau: batDau, ket_thuc: ketThuc }
        : { san_id: chon.sanId, bat_dau: batDau, ket_thuc: ketThuc, ten_khach: khach.ten, sdt_khach: khach.sdt };
      const d = await goiApi<ChiTietLuotDat>('/dat-san', { method: 'POST', body });
      router.push(laKhach ? `/lich-su?id=${d.id}` : `/lich?ngay=${ngayChon}&id=${d.id}`);
    } catch (e) {
      setLoi(e instanceof LoiGoiApi ? e.message : 'Không đặt được sân');
      mutate();
    } finally {
      setDangDat(false);
    }
  }

  if (!nguoiDung) return <DangTai />;
  if (!laVaiTro(nguoiDung.vai_tro, 'khach') && !laVaiTro(nguoiDung.vai_tro, 'nhan_vien')) return <KhongCoQuyen />;

  const doiNgay = (d: string) => {
    setNgayChon(d);
    setChon(null);
    setLoi('');
  };
  const tenSan = sanHoatDong.find((s) => s.id === chon?.sanId)?.ten;

  return (
    <>
      <TieuDeTrang
        tieuDe={laKhach ? 'Đặt sân' : 'Đặt sân tại quầy'}
        moTa={
          laKhach
            ? `Chọn ô bắt đầu rồi ô kết thúc. Đặt trước ít nhất ${ch?.dat_truoc_toi_thieu_phut ?? 60} phút, cọc ${ch?.ty_le_coc ?? 50}% qua chuyển khoản.`
            : 'Chọn khung giờ cho khách tại quầy. Khách chơi ngay được nếu sân trống, không cần cọc.'
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Nut kieu="phu" onClick={() => doiNgay(congNgay(ngayChon, -1))} disabled={ngayChon <= homNay()} aria-label="Ngày trước">
          ←
        </Nut>
        <input
          type="date"
          value={ngayChon}
          min={homNay()}
          onChange={(e) => e.target.value && doiNgay(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          aria-label="Chọn ngày"
        />
        <Nut kieu="phu" onClick={() => doiNgay(congNgay(ngayChon, 1))} aria-label="Ngày sau">
          →
        </Nut>
        <span className="text-sm font-medium text-slate-700">{fmtNgay(ngayChon)}</span>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-600">
          <ChuThich mau="bg-white ring-1 ring-slate-300" chu="Trống" />
          <ChuThich mau="bg-emerald-500" chu="Đang chọn" />
          <ChuThich mau="bg-slate-200" chu="Đã đặt / không đặt được" />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <The className="overflow-hidden p-0 sm:p-0">
          {!ch || !trong || isLoading ? (
            <div className="p-4">
              <DangTai />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="border-separate border-spacing-0 text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-semibold text-slate-700">Sân</th>
                    {cot.map((p) => (
                      <th key={p} className="w-10 min-w-10 px-0 py-2 text-left font-normal text-slate-500">
                        {p % 60 === 0 ? gioTuPhut(p) : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sanHoatDong.map((s) => (
                    <tr key={s.id}>
                      <th className="sticky left-0 z-10 whitespace-nowrap border-t border-slate-100 bg-white px-3 py-1.5 text-left font-medium text-slate-800">
                        {s.ten}
                      </th>
                      {cot.map((p) => {
                        const ok = datDuoc(s.id, p);
                        const dangChon = chon?.sanId === s.id && p >= chon.tu && p < chon.den;
                        const gia = khungTrong.get(s.id)?.get(p);
                        return (
                          <td key={p} className="border-t border-slate-100 p-0.5">
                            <button
                              type="button"
                              disabled={!ok}
                              onClick={() => bamO(s.id, p)}
                              title={ok ? `${s.ten} ${gioTuPhut(p)}–${gioTuPhut(p + ch.buoc_phut)} · ${tien(gia)}` : 'Không đặt được'}
                              aria-label={`${s.ten} ${gioTuPhut(p)}${ok ? ' trống' : ' không đặt được'}`}
                              className={`h-9 w-full rounded ${
                                dangChon
                                  ? 'bg-emerald-500'
                                  : ok
                                    ? 'bg-white ring-1 ring-inset ring-slate-200 hover:bg-emerald-100'
                                    : 'cursor-not-allowed bg-slate-200'
                              } ${p % 60 === 0 ? 'ml-0' : ''}`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </The>

        <The tieuDe="Lượt đặt" className="h-fit xl:sticky xl:top-20">
          {!chon ? (
            <p className="text-sm text-slate-500">Chọn một ô trống trên lưới để bắt đầu.</p>
          ) : (
            <div className="space-y-3">
              <div className="divide-y divide-slate-100">
                <Dong nhan="Sân">{tenSan}</Dong>
                <Dong nhan="Ngày">{fmtNgay(ngayChon)}</Dong>
                <Dong nhan="Giờ">
                  {gioTuPhut(chon.tu)}–{gioTuPhut(chon.den)} ({(chon.den - chon.tu) / 60} giờ)
                </Dong>
                <Dong nhan="Tiền sân">{baoGia ? tien(baoGia.tien_san) : '…'}</Dong>
                {laKhach && <Dong nhan={`Cọc trước (${ch?.ty_le_coc}%)`}>{baoGia ? tien(baoGia.tien_coc) : '…'}</Dong>}
              </div>
              {!laKhach && (
                <div className="space-y-2">
                  <O nhan="Tên khách" value={khach.ten} onChange={(e) => setKhach({ ...khach, ten: e.target.value })} required />
                  <O
                    nhan="SĐT khách"
                    value={khach.sdt}
                    onChange={(e) => setKhach({ ...khach, sdt: e.target.value })}
                    inputMode="tel"
                    placeholder="0912345678"
                  />
                </div>
              )}
              <ThongBao>{loi}</ThongBao>
              <div className="flex gap-2">
                <Nut
                  className="flex-1"
                  onClick={dat}
                  dangXuLy={dangDat}
                  disabled={!laKhach && (!khach.ten.trim() || !/^0\d{9}$/.test(khach.sdt))}
                >
                  {laKhach ? 'Đặt sân & thanh toán cọc' : 'Đặt sân'}
                </Nut>
                <Nut kieu="phu" onClick={() => setChon(null)}>
                  Bỏ chọn
                </Nut>
              </div>
              <p className="text-xs text-slate-500">Bấm thêm một ô cùng sân phía sau để kéo dài giờ chơi.</p>
            </div>
          )}
          {!chon && <ThongBao>{loi}</ThongBao>}
        </The>
      </div>
    </>
  );
}

function ChuThich({ mau, chu }: { mau: string; chu: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block size-3 rounded ${mau}`} />
      {chu}
    </span>
  );
}

/** ISO → 'HH:MM' giờ Việt Nam */
function gioVN(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(iso),
  );
}
