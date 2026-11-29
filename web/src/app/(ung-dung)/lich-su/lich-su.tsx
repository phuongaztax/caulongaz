'use client';

// UC05 Lịch sử đặt sân (Khách) + chi tiết: UC11 cọc, UC04 hủy
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ChiTietDatSan } from '@/components/chi-tiet-dat-san';
import { useNguoiDung } from '@/components/nguoi-dung';
import { Chon, DangTai, HopThoai, KhongCoQuyen, LienKetNut, NhanTrangThai, The, ThongBao, TieuDeTrang, Trong } from '@/components/ui';
import { khoangGio, NHAN_TRANG_THAI, ngay, tien } from '@/lib/dinh-dang';
import { useApi } from '@/lib/goi-api';
import type { LuotDat, TrangThaiDat } from '@/lib/kieu';

export function LichSu() {
  const { nguoiDung } = useNguoiDung();
  const router = useRouter();
  const idMo = Number(useSearchParams().get('id')) || null;
  const [loc, setLoc] = useState<TrangThaiDat | ''>('');
  const { data, error, isLoading, mutate } = useApi<LuotDat[]>(
    nguoiDung?.vai_tro === 'khach' ? `/dat-san/cua-toi${loc ? `?trang_thai=${loc}` : ''}` : null,
    { refreshInterval: 30_000 },
  );

  if (!nguoiDung) return <DangTai />;
  if (nguoiDung.vai_tro !== 'khach') return <KhongCoQuyen />;

  const mo = (id: number | null) => router.replace(id ? `/lich-su?id=${id}` : '/lich-su', { scroll: false });

  return (
    <>
      <TieuDeTrang
        tieuDe="Lịch sử đặt sân"
        moTa="Xem lượt đặt, chuyển khoản cọc và hủy đặt sân."
        phai={
          <LienKetNut href={"/dat-san"}>+ Đặt sân mới</LienKetNut>
        }
      />
      <The
        phai={
          <Chon value={loc} onChange={(e) => setLoc(e.target.value as TrangThaiDat | '')} aria-label="Lọc trạng thái">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(NHAN_TRANG_THAI).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Chon>
        }
      >
        {error ? (
          <ThongBao>{error.message}</ThongBao>
        ) : isLoading || !data ? (
          <DangTai />
        ) : data.length === 0 ? (
          <Trong>Chưa có lượt đặt nào.</Trong>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.map((d) => (
              <li key={d.id}>
                <button onClick={() => mo(d.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-2 py-3 text-left hover:bg-slate-50">
                  <div className="min-w-40 flex-1">
                    <div className="font-medium">
                      {d.ten_san} · {khoangGio(d.bat_dau, d.ket_thuc)}
                    </div>
                    <div className="text-sm text-slate-500">
                      {ngay(d.ngay)} · <span className="font-mono">{d.ma_dat}</span>
                    </div>
                  </div>
                  <div className="text-sm tabular-nums text-slate-700">{tien(d.tien_san + d.tien_gia_han)}</div>
                  <NhanTrangThai trangThai={d.trang_thai} />
                  {d.trang_thai === 'cho_coc' && !d.khach_bao_da_chuyen_luc && (
                    <span className="w-full text-xs font-medium text-amber-700">Cần chuyển khoản cọc {tien(d.tien_coc)}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </The>

      <HopThoai mo={idMo !== null} dong={() => mo(null)} tieuDe="Chi tiết lượt đặt">
        {idMo !== null && <ChiTietDatSan id={idMo} onThayDoi={() => mutate()} />}
      </HopThoai>
    </>
  );
}
