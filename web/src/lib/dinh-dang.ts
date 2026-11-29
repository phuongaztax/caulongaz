import type { HinhThuc, LoaiHuy, TrangThaiDat, VaiTro } from './kieu';

export const MUI_GIO = 'Asia/Ho_Chi_Minh';

const tienFmt = new Intl.NumberFormat('vi-VN');
export const tien = (v: number | null | undefined) => `${tienFmt.format(v ?? 0)} đ`;

const gioFmt = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI_GIO, hour: '2-digit', minute: '2-digit', hour12: false });
const ngayFmt = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI_GIO, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const ngayGioFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: MUI_GIO, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
});
const phan = (d: Date) => Object.fromEntries(ngayGioFmt.formatToParts(d).map((p) => [p.type, p.value]));

/** '08:30' theo giờ Việt Nam */
export const gio = (iso: string | null | undefined) => (iso ? gioFmt.format(new Date(iso)) : '');
/** 'T3, 01/12/2026' — nhận ISO hoặc 'YYYY-MM-DD' */
export const ngay = (v: string) => ngayFmt.format(new Date(v.length === 10 ? `${v}T12:00:00+07:00` : v));
/** '30/11 08:00' theo giờ Việt Nam */
export const ngayGio = (iso: string | null | undefined) => {
  if (!iso) return '';
  const p = phan(new Date(iso));
  return `${p.day}/${p.month} ${p.hour}:${p.minute}`;
};
export const khoangGio = (a: string, b: string) => `${gio(a)}–${gio(b)}`;

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export function homNay(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: MUI_GIO }).format(new Date());
}

export function congNgay(ymd: string, soNgay: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + soNgay);
  return d.toISOString().slice(0, 10);
}

/** 'YYYY-MM-DD' + 'HH:MM' → ISO có múi giờ +07:00 */
export const thoiDiem = (ymd: string, hhmm: string) => `${ymd}T${hhmm}:00+07:00`;

/** 'HH:MM[:SS]' → số phút từ 0h */
export const phutTuGio = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const gioTuPhut = (p: number) => `${String(Math.floor(p / 60)).padStart(2, '0')}:${String(p % 60).padStart(2, '0')}`;

export const NHAN_VAI_TRO: Record<VaiTro, string> = { khach: 'Khách', nhan_vien: 'Nhân viên', chu_san: 'Chủ sân' };

export const NHAN_TRANG_THAI: Record<TrangThaiDat, string> = {
  cho_coc: 'Chờ cọc',
  da_dat: 'Đã đặt',
  dang_choi: 'Đang chơi',
  da_thanh_toan: 'Đã thanh toán',
  da_huy: 'Đã hủy',
  khong_den: 'Không đến',
};

export const MAU_TRANG_THAI: Record<TrangThaiDat, string> = {
  cho_coc: 'bg-amber-100 text-amber-800 ring-amber-300',
  da_dat: 'bg-sky-100 text-sky-800 ring-sky-300',
  dang_choi: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
  da_thanh_toan: 'bg-slate-100 text-slate-700 ring-slate-300',
  da_huy: 'bg-rose-50 text-rose-700 ring-rose-200',
  khong_den: 'bg-zinc-100 text-zinc-600 ring-zinc-300',
};

export const NHAN_LOAI_HUY: Record<LoaiHuy, string> = {
  khach_huy: 'Khách hủy',
  tai_quay: 'Hủy tại quầy',
  su_co: 'Sân có sự cố',
  qua_han_coc: 'Quá hạn cọc',
};

export const NHAN_HINH_THUC: Record<HinhThuc, string> = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
export const NHAN_GIAO_DICH = { coc: 'Cọc', thanh_toan: 'Thanh toán', hoan_coc: 'Hoàn cọc' } as const;
