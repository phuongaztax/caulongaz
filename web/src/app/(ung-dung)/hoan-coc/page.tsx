'use client';

// UC15 Hoàn cọc — Chủ sân
import { useState } from 'react';
import { ChiTietDatSan } from '@/components/chi-tiet-dat-san';
import { useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, HopThoai, KhongCoQuyen, Nut, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { khoangGio, NHAN_LOAI_HUY, ngay, ngayGio, tien } from '@/lib/dinh-dang';
import { useApi } from '@/lib/goi-api';
import type { LuotDat } from '@/lib/kieu';

export default function TrangHoanCoc() {
  const { nguoiDung } = useNguoiDung();
  const laChuSan = nguoiDung?.vai_tro === 'chu_san';
  const { data, error, isLoading, mutate } = useApi<LuotDat[]>(laChuSan ? '/dat-san/can-hoan-coc' : null);
  const [idMo, setIdMo] = useState<number | null>(null);

  if (!nguoiDung) return <DangTai />;
  if (!laChuSan) return <KhongCoQuyen />;

  const tong = (data ?? []).reduce((s, d) => s + (d.can_hoan ?? 0), 0);

  return (
    <>
      <TieuDeTrang tieuDe="Hoàn cọc" moTa="Lượt đặt bị hủy đúng hạn hoặc do sân có sự cố — khách được hoàn 100% cọc." />
      <The tieuDe={`Cần hoàn: ${tien(tong)}`}>
        {error ? (
          <ThongBao>{error.message}</ThongBao>
        ) : isLoading || !data ? (
          <DangTai />
        ) : data.length === 0 ? (
          <Trong>Không có khoản cọc nào cần hoàn.</Trong>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-48 flex-1">
                  <div className="font-medium">
                    {d.ten_khach} · {d.sdt_khach}
                  </div>
                  <div className="text-sm text-slate-500">
                    {d.ten_san} · {ngay(d.ngay)} {khoangGio(d.bat_dau, d.ket_thuc)} · <span className="font-mono">{d.ma_dat}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {d.loai_huy && NHAN_LOAI_HUY[d.loai_huy]} lúc {ngayGio(d.huy_luc)} {d.ly_do_huy ? `— ${d.ly_do_huy}` : ''}
                  </div>
                </div>
                <div className="text-lg font-semibold tabular-nums text-sky-700">{tien(d.can_hoan)}</div>
                <Nut onClick={() => setIdMo(d.id)}>Hoàn cọc</Nut>
              </li>
            ))}
          </ul>
        )}
      </The>
      <HopThoai mo={idMo !== null} dong={() => setIdMo(null)} tieuDe="Hoàn cọc">
        {idMo !== null && <ChiTietDatSan id={idMo} onThayDoi={() => mutate()} />}
      </HopThoai>
    </>
  );
}
