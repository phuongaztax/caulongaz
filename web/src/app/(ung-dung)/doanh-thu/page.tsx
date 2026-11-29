'use client';

// UC10 Xem doanh thu — Chủ sân. Doanh thu = cọc + thanh toán − hoàn cọc
import { useState } from 'react';
import { useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, KhongCoQuyen, Nut, SoLieu, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { congNgay, homNay, ngay, tien } from '@/lib/dinh-dang';
import { useApi } from '@/lib/goi-api';
import type { DoanhThu } from '@/lib/kieu';

const KHOANG = [
  { nhan: '7 ngày', soNgay: 7 },
  { nhan: '30 ngày', soNgay: 30 },
  { nhan: '90 ngày', soNgay: 90 },
];

export default function TrangDoanhThu() {
  const { nguoiDung } = useNguoiDung();
  const [den, setDen] = useState(homNay());
  const [tu, setTu] = useState(congNgay(homNay(), -29));
  const laChuSan = nguoiDung?.vai_tro === 'chu_san';
  const { data, error, isLoading } = useApi<DoanhThu>(laChuSan ? `/doanh-thu?tu_ngay=${tu}&den_ngay=${den}` : null);

  if (!nguoiDung) return <DangTai />;
  if (!laChuSan) return <KhongCoQuyen />;

  const max = Math.max(1, ...(data?.theo_ngay ?? []).map((d) => Math.abs(d.doanh_thu)));
  const maxSan = Math.max(1, ...(data?.theo_san ?? []).map((d) => Math.abs(d.doanh_thu)));

  return (
    <>
      <TieuDeTrang tieuDe="Doanh thu" moTa="Tiền thực nhận theo ngày giao dịch: cọc + thanh toán − hoàn cọc." />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Từ ngày</span>
          <input type="date" value={tu} max={den} onChange={(e) => e.target.value && setTu(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Đến ngày</span>
          <input type="date" value={den} min={tu} onChange={(e) => e.target.value && setDen(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
        {KHOANG.map((k) => (
          <Nut
            key={k.soNgay}
            kieu="phu"
            onClick={() => {
              setDen(homNay());
              setTu(congNgay(homNay(), -(k.soNgay - 1)));
            }}
          >
            {k.nhan}
          </Nut>
        ))}
      </div>

      {error ? (
        <ThongBao>{error.message}</ThongBao>
      ) : isLoading || !data ? (
        <DangTai />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SoLieu nhan="Doanh thu" giaTri={tien(data.tong.doanh_thu)} mau="text-emerald-700" />
            <SoLieu nhan="Tiền cọc" giaTri={tien(data.tong.tien_coc)} />
            <SoLieu nhan="Thanh toán tại quầy" giaTri={tien(data.tong.tien_thanh_toan)} />
            <SoLieu nhan="Đã hoàn cọc" giaTri={tien(data.tong.tien_hoan_coc)} mau="text-rose-600" />
          </div>

          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <The tieuDe="Theo ngày">
              {data.theo_ngay.length === 0 ? (
                <Trong>Chưa có giao dịch trong khoảng này.</Trong>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-2 font-medium">Ngày</th>
                      <th className="w-1/2 py-2 font-medium" />
                      <th className="py-2 text-right font-medium">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.theo_ngay.map((d) => (
                      <tr key={d.ngay} className="border-b border-slate-100">
                        <td className="whitespace-nowrap py-2 pr-3">{ngay(d.ngay)}</td>
                        <td className="py-2 pr-3">
                          <div className="h-2.5 rounded-full bg-slate-100">
                            <div
                              className={`h-2.5 rounded-full ${d.doanh_thu >= 0 ? 'bg-emerald-500' : 'bg-rose-400'}`}
                              style={{ width: `${(Math.abs(d.doanh_thu) / max) * 100}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2 text-right tabular-nums">{tien(d.doanh_thu)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </The>

            <The tieuDe="Theo sân">
              {data.theo_san.length === 0 ? (
                <Trong>—</Trong>
              ) : (
                <ul className="space-y-3">
                  {data.theo_san.map((s) => (
                    <li key={s.san_id}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{s.ten_san}</span>
                        <span className="tabular-nums">{tien(s.doanh_thu)}</span>
                      </div>
                      <div className="mt-1 h-2.5 rounded-full bg-slate-100">
                        <div className="h-2.5 rounded-full bg-sky-500" style={{ width: `${(Math.abs(s.doanh_thu) / maxSan) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </The>
          </div>
        </div>
      )}
    </>
  );
}
