'use client';

// Chi tiết một lượt đặt + các thao tác theo vai trò và trạng thái:
//   Khách: UC11 cọc (VietQR, báo đã chuyển), UC04 hủy
//   Nhân viên: UC14 xác nhận cọc, UC06 nhận khách / không đến, UC07 gia hạn, UC08 thanh toán, UC04 hủy lượt tại quầy
//   Chủ sân: thêm UC04 hủy do sự cố, UC15 hoàn cọc
import { useState } from 'react';
import { laVaiTro, useNguoiDung } from '@/components/nguoi-dung';
import { DangTai, Dong, Nut, NhanTrangThai, O, Chon, ThongBao } from '@/components/ui';
import {
  gio, gioTuPhut, khoangGio, ngay, ngayGio, NHAN_GIAO_DICH, NHAN_HINH_THUC, NHAN_LOAI_HUY, phutTuGio, tien,
} from '@/lib/dinh-dang';
import { useBayGio } from '@/lib/bay-gio';
import { goiApi, LoiGoiApi, useApi } from '@/lib/goi-api';
import type { CauHinh, ChiTietLuotDat, HinhThuc } from '@/lib/kieu';

export function ChiTietDatSan({ id, onThayDoi }: { id: number; onThayDoi?: () => void }) {
  const { nguoiDung } = useNguoiDung();
  const { data: d, error, mutate } = useApi<ChiTietLuotDat>(`/dat-san/${id}`);
  const { data: ch } = useApi<CauHinh>('/cau-hinh');
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');
  const [dangLam, setDangLam] = useState('');
  const [maThamChieu, setMaThamChieu] = useState('');
  const [hinhThuc, setHinhThuc] = useState<HinhThuc>('tien_mat');
  const [giaHanPhut, setGiaHanPhut] = useState(30);
  const [lyDo, setLyDo] = useState('');
  const [xacNhanHuy, setXacNhanHuy] = useState<'' | 'thuong' | 'su_co'>('');
  const bayGio = useBayGio();

  if (error) return <ThongBao>{error.message}</ThongBao>;
  if (!d || !nguoiDung) return <DangTai />;

  const vt = nguoiDung.vai_tro;
  const laKhach = vt === 'khach';
  const laNv = laVaiTro(vt, 'nhan_vien');
  const laChuSan = vt === 'chu_san';

  async function lam(ten: string, duong: string, body: unknown, thongBao: string) {
    setLoi('');
    setThanhCong('');
    setDangLam(ten);
    try {
      await goiApi(`/dat-san/${id}/${duong}`, { method: 'POST', body });
      await mutate();
      onThayDoi?.();
      setThanhCong(thongBao);
      setXacNhanHuy('');
    } catch (e) {
      setLoi(e instanceof LoiGoiApi ? e.message : 'Có lỗi xảy ra');
    } finally {
      setDangLam('');
    }
  }

  const coTheHuyKhach = laKhach && d.kenh === 'online' && ['cho_coc', 'da_dat'].includes(d.trang_thai);
  const coTheHuyQuay = laNv && d.kenh === 'tai_quay' && d.trang_thai === 'da_dat';
  const coTheHuySuCo = laChuSan && ['cho_coc', 'da_dat'].includes(d.trang_thai);
  const hanHuy = ch ? new Date(new Date(d.bat_dau).getTime() - ch.han_huy_truoc_phut * 60_000) : null;
  const quaHanHuy = d.trang_thai === 'da_dat' && hanHuy !== null && bayGio > hanHuy.getTime();
  const canHoan = d.da_coc - d.da_hoan;
  const tongTien = d.tien_san + d.tien_gia_han;

  const luaChonGiaHan = (() => {
    if (!ch) return [];
    const dong = phutTuGio(ch.gio_dong_cua);
    const ketThuc = phutTuGio(gio(d.ket_thuc));
    const ds: number[] = [];
    for (let p = ch.buoc_phut; p <= 180 && ketThuc + p <= dong; p += ch.buoc_phut) ds.push(p);
    return ds;
  })();
  const denLucGiaHan = new Date(new Date(d.ket_thuc).getTime() + giaHanPhut * 60_000).toISOString();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-sm text-slate-500">{d.ma_dat}</div>
          <div className="text-lg font-semibold">
            {d.ten_san} · {khoangGio(d.bat_dau, d.ket_thuc)}
          </div>
          <div className="text-sm text-slate-600">{ngay(d.ngay)}</div>
        </div>
        <NhanTrangThai trangThai={d.trang_thai} />
      </div>

      <div className="divide-y divide-slate-100 rounded-lg bg-slate-50 px-3">
        {!laKhach && (
          <Dong nhan="Khách">
            {d.ten_khach} · {d.sdt_khach}
          </Dong>
        )}
        <Dong nhan="Kênh">{d.kenh === 'online' ? 'Đặt online' : 'Tại quầy'}</Dong>
        <Dong nhan="Tiền sân">{tien(d.tien_san)}</Dong>
        {d.tien_gia_han > 0 && <Dong nhan="Gia hạn">{tien(d.tien_gia_han)}</Dong>}
        {d.tien_coc > 0 && (
          <Dong nhan="Cọc">
            {tien(d.tien_coc)} {d.da_coc > 0 ? '(đã nhận)' : '(chưa nhận)'}
          </Dong>
        )}
        {d.da_thanh_toan > 0 && <Dong nhan="Đã thanh toán">{tien(d.da_thanh_toan)}</Dong>}
        {d.da_hoan > 0 && <Dong nhan="Đã hoàn cọc">{tien(d.da_hoan)}</Dong>}
        {d.con_phai_tra > 0 && (
          <Dong nhan="Còn phải trả">
            <span className="text-emerald-700">{tien(d.con_phai_tra)}</span>
          </Dong>
        )}
        {d.trang_thai === 'da_huy' && (
          <Dong nhan="Hủy">
            {d.loai_huy && NHAN_LOAI_HUY[d.loai_huy]} {d.ly_do_huy ? `— ${d.ly_do_huy}` : ''}
          </Dong>
        )}
      </div>

      <ThongBao>{loi}</ThongBao>
      <ThongBao loai="thanh-cong">{thanhCong}</ThongBao>

      {/* ---------- UC11 Cọc online (Khách) ---------- */}
      {d.trang_thai === 'cho_coc' && d.thanh_toan_coc && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="mb-1 font-semibold text-amber-900">Chuyển khoản cọc {tien(d.thanh_toan_coc.so_tien)}</h3>
          {d.khach_bao_da_chuyen_luc ? (
            <p className="text-sm text-amber-800">
              {laKhach ? 'Bạn đã báo chuyển khoản' : 'Khách đã báo chuyển khoản'} lúc {ngayGio(d.khach_bao_da_chuyen_luc)}. Sân được giữ
              tới khi nhân viên xác nhận.
            </p>
          ) : (
            <p className="text-sm text-amber-800">
              Giữ chỗ tới <b>{gio(d.thanh_toan_coc.han_coc)}</b>. Quá hạn chưa chuyển, lượt đặt sẽ tự hủy.
            </p>
          )}
          {d.thanh_toan_coc.qr_url ? (
            <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.thanh_toan_coc.qr_url} alt="Mã VietQR chuyển khoản cọc" className="size-48 rounded-lg bg-white p-1 ring-1 ring-amber-200" />
              <div className="w-full text-sm">
                <Dong nhan="Số tài khoản">{d.thanh_toan_coc.so_tai_khoan}</Dong>
                <Dong nhan="Chủ tài khoản">{d.thanh_toan_coc.chu_tai_khoan}</Dong>
                <Dong nhan="Số tiền">{tien(d.thanh_toan_coc.so_tien)}</Dong>
                <Dong nhan="Nội dung">
                  <span className="font-mono">{d.thanh_toan_coc.noi_dung_chuyen_khoan}</span>
                </Dong>
              </div>
            </div>
          ) : (
            <ThongBao loai="canh-bao">{d.thanh_toan_coc.canh_bao}</ThongBao>
          )}
          {laKhach && !d.khach_bao_da_chuyen_luc && (
            <Nut className="mt-3 w-full" dangXuLy={dangLam === 'bao'} onClick={() => lam('bao', 'bao-da-chuyen', {}, 'Đã ghi nhận. Nhân viên sẽ xác nhận cọc.')}>
              Tôi đã chuyển khoản
            </Nut>
          )}
        </div>
      )}

      {/* ---------- Thao tác của Nhân viên ---------- */}
      {laNv && d.trang_thai === 'cho_coc' && (
        <div className="space-y-2 rounded-lg ring-1 ring-slate-200 p-3">
          <h3 className="text-sm font-semibold">Xác nhận cọc {tien(d.tien_coc)}</h3>
          <O nhan="Mã giao dịch ngân hàng" value={maThamChieu} onChange={(e) => setMaThamChieu(e.target.value)} placeholder="Đối chiếu sao kê theo mã đặt sân" />
          <Nut
            className="w-full"
            dangXuLy={dangLam === 'coc'}
            onClick={() => lam('coc', 'xac-nhan-coc', { hinh_thuc: 'chuyen_khoan', ...(maThamChieu && { ma_tham_chieu: maThamChieu }) }, 'Đã xác nhận cọc')}
          >
            Xác nhận đã nhận cọc
          </Nut>
        </div>
      )}

      {laNv && d.trang_thai === 'da_dat' && (
        <div className="flex flex-wrap gap-2">
          <Nut dangXuLy={dangLam === 'nhan'} onClick={() => lam('nhan', 'nhan-khach', {}, 'Đã nhận khách')}>
            Nhận khách
          </Nut>
          <Nut kieu="phu" dangXuLy={dangLam === 'khong-den'} onClick={() => lam('khong-den', 'khong-den', {}, 'Đã đánh dấu không đến')}>
            Khách không đến
          </Nut>
        </div>
      )}

      {laNv && d.trang_thai === 'dang_choi' && (
        <div className="space-y-3">
          <div className="space-y-2 rounded-lg p-3 ring-1 ring-slate-200">
            <h3 className="text-sm font-semibold">Gia hạn giờ chơi</h3>
            {luaChonGiaHan.length ? (
              <div className="flex gap-2">
                <Chon value={giaHanPhut} onChange={(e) => setGiaHanPhut(Number(e.target.value))} className="flex-1" aria-label="Thời gian gia hạn">
                  {luaChonGiaHan.map((p) => (
                    <option key={p} value={p}>
                      Thêm {p} phút → {gioTuPhut(phutTuGio(gio(d.ket_thuc)) + p)}
                    </option>
                  ))}
                </Chon>
                <Nut kieu="phu" dangXuLy={dangLam === 'gia-han'} onClick={() => lam('gia-han', 'gia-han', { den_luc: denLucGiaHan }, `Đã gia hạn tới ${gio(denLucGiaHan)}`)}>
                  Gia hạn
                </Nut>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Đã tới giờ đóng cửa, không gia hạn thêm được.</p>
            )}
          </div>
          <div className="space-y-2 rounded-lg p-3 ring-1 ring-emerald-200 bg-emerald-50/50">
            <h3 className="text-sm font-semibold">Thanh toán {tien(d.con_phai_tra)}</h3>
            <p className="text-xs text-slate-600">
              Tiền sân {tien(d.tien_san)} + gia hạn {tien(d.tien_gia_han)} − cọc {tien(d.da_coc)}
            </p>
            <div className="flex gap-2">
              <Chon value={hinhThuc} onChange={(e) => setHinhThuc(e.target.value as HinhThuc)} className="flex-1" aria-label="Hình thức thanh toán">
                <option value="tien_mat">Tiền mặt</option>
                <option value="chuyen_khoan">Chuyển khoản</option>
              </Chon>
              <Nut dangXuLy={dangLam === 'tt'} onClick={() => lam('tt', 'thanh-toan', { hinh_thuc: hinhThuc }, 'Đã thanh toán')}>
                Thu tiền
              </Nut>
            </div>
          </div>
        </div>
      )}

      {/* ---------- UC15 Hoàn cọc (Chủ sân) ---------- */}
      {laChuSan && d.trang_thai === 'da_huy' && ['khach_huy', 'su_co'].includes(d.loai_huy ?? '') && canHoan > 0 && (
        <div className="space-y-2 rounded-lg p-3 ring-1 ring-sky-200 bg-sky-50/50">
          <h3 className="text-sm font-semibold">Hoàn cọc {tien(canHoan)}</h3>
          <O nhan="Mã giao dịch hoàn tiền" value={maThamChieu} onChange={(e) => setMaThamChieu(e.target.value)} />
          <Nut className="w-full" dangXuLy={dangLam === 'hoan'} onClick={() => lam('hoan', 'hoan-coc', { hinh_thuc: 'chuyen_khoan', ...(maThamChieu && { ma_tham_chieu: maThamChieu }) }, 'Đã hoàn cọc')}>
            Đã chuyển khoản hoàn cọc
          </Nut>
        </div>
      )}

      {/* ---------- UC04 Hủy ---------- */}
      {(coTheHuyKhach || coTheHuyQuay || coTheHuySuCo) && (
        <div className="border-t border-slate-100 pt-3">
          {!xacNhanHuy ? (
            <div className="flex flex-wrap gap-2">
              {(coTheHuyKhach || coTheHuyQuay) && (
                <Nut kieu="nhe" className="text-rose-700 hover:bg-rose-50" onClick={() => setXacNhanHuy('thuong')} disabled={coTheHuyKhach && quaHanHuy}>
                  Hủy đặt sân
                </Nut>
              )}
              {coTheHuySuCo && (
                <Nut kieu="nhe" className="text-rose-700 hover:bg-rose-50" onClick={() => setXacNhanHuy('su_co')}>
                  Hủy do sân có sự cố
                </Nut>
              )}
              {coTheHuyKhach && hanHuy && (
                <p className="w-full text-xs text-slate-500">
                  {quaHanHuy
                    ? `Đã quá hạn hủy (chậm nhất ${gio(hanHuy.toISOString())}). Không đến sẽ mất cọc.`
                    : `Hủy trước ${ngayGio(hanHuy.toISOString())} để được hoàn 100% cọc.`}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2 rounded-lg bg-rose-50 p-3">
              <p className="text-sm font-medium text-rose-900">
                {xacNhanHuy === 'su_co' ? 'Hủy do sân có sự cố — khách được hoàn 100% cọc.' : 'Xác nhận hủy lượt đặt này?'}
              </p>
              <O
                nhan={xacNhanHuy === 'su_co' ? 'Lý do (bắt buộc)' : 'Lý do (không bắt buộc)'}
                value={lyDo}
                onChange={(e) => setLyDo(e.target.value)}
              />
              <div className="flex gap-2">
                <Nut
                  kieu="nguy-hiem"
                  dangXuLy={dangLam === 'huy'}
                  disabled={xacNhanHuy === 'su_co' && !lyDo.trim()}
                  onClick={() =>
                    lam('huy', 'huy', { su_co: xacNhanHuy === 'su_co', ...(lyDo.trim() && { ly_do: lyDo.trim() }) }, 'Đã hủy lượt đặt')
                  }
                >
                  Xác nhận hủy
                </Nut>
                <Nut kieu="phu" onClick={() => setXacNhanHuy('')}>
                  Không
                </Nut>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------- Lịch sử tiền ---------- */}
      {(d.giao_dich.length > 0 || d.gia_han.length > 0) && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-slate-700">Lịch sử</h3>
          <ul className="space-y-1 text-sm text-slate-600">
            {d.gia_han.map((g) => (
              <li key={`gh${g.id}`}>
                {ngayGio(g.created_at)} · Gia hạn tới {gio(g.den_luc)} · {tien(g.so_tien)}
              </li>
            ))}
            {d.giao_dich.map((g) => (
              <li key={`gd${g.id}`}>
                {ngayGio(g.created_at)} · {NHAN_GIAO_DICH[g.loai]} {tien(g.so_tien)} ({NHAN_HINH_THUC[g.hinh_thuc]})
                {g.ma_tham_chieu ? ` · ${g.ma_tham_chieu}` : ''}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-500">Tổng tiền sân: {tien(tongTien)}</p>
        </div>
      )}
    </div>
  );
}
