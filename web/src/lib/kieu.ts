// Kiểu dữ liệu trả về từ API (api/src/openapi*.js)

export type VaiTro = 'khach' | 'nhan_vien' | 'chu_san';
export type TrangThaiDat = 'cho_coc' | 'da_dat' | 'dang_choi' | 'da_thanh_toan' | 'da_huy' | 'khong_den';
export type LoaiHuy = 'khach_huy' | 'tai_quay' | 'su_co' | 'qua_han_coc';
export type HinhThuc = 'tien_mat' | 'chuyen_khoan';

export interface NguoiDung {
  id: number;
  ho_ten: string;
  so_dien_thoai: string;
  email: string | null;
  vai_tro: VaiTro;
  bi_khoa: boolean;
  tao_boi_id: number | null;
  lan_dang_nhap_cuoi: string | null;
  created_at: string;
}

export interface HoSo extends NguoiDung {
  quyen: string[];
}

export interface San {
  id: number;
  ten: string;
  dang_hoat_dong: boolean;
  ghi_chu: string | null;
}

export interface BangGia {
  id: number;
  loai_ngay: 'ngay_thuong' | 'cuoi_tuan';
  tu_gio: string;
  den_gio: string;
  don_gia: number;
  ap_dung_tu: string;
  ap_dung_den: string | null;
}

export interface CauHinh {
  gio_mo_cua: string;
  gio_dong_cua: string;
  buoc_phut: number;
  thoi_luong_toi_thieu_phut: number;
  dat_truoc_toi_thieu_phut: number;
  ty_le_coc: number;
  giu_cho_coc_phut: number;
  han_huy_truoc_phut: number;
  tre_toi_da_phut: number;
  ngan_hang_bin: string | null;
  so_tai_khoan: string | null;
  chu_tai_khoan: string | null;
}

export interface KhungTrong {
  bat_dau: string;
  ket_thuc: string;
  gia_khung: number;
}

export interface SanTrong {
  ngay: string;
  san: { san_id: number; ten_san: string; khung_trong: KhungTrong[] }[];
}

export interface BaoGia {
  san_id: number;
  bat_dau: string;
  ket_thuc: string;
  tien_san: number;
  tien_coc: number;
}

export interface ThongTinCoc {
  ma_dat: string;
  so_tien: number;
  noi_dung_chuyen_khoan: string;
  han_coc: string | null;
  ngan_hang_bin: string | null;
  so_tai_khoan: string | null;
  chu_tai_khoan: string | null;
  qr_url: string | null;
  canh_bao?: string;
}

export interface LuotDat {
  id: number;
  ma_dat: string;
  san_id: number;
  ten_san: string;
  ngay: string;
  bat_dau: string;
  ket_thuc: string;
  kenh: 'online' | 'tai_quay';
  trang_thai: TrangThaiDat;
  khach_id: number | null;
  ten_khach: string;
  sdt_khach: string;
  tien_san: number;
  tien_gia_han: number;
  tien_coc: number;
  da_coc: number;
  da_thanh_toan: number;
  da_hoan: number;
  con_phai_tra: number;
  han_coc: string | null;
  khach_bao_da_chuyen_luc: string | null;
  nhan_khach_luc: string | null;
  loai_huy: LoaiHuy | null;
  ly_do_huy: string | null;
  huy_luc: string | null;
  created_at: string;
  can_hoan?: number;
}

export interface GiaoDich {
  id: number;
  loai: 'coc' | 'thanh_toan' | 'hoan_coc';
  so_tien: number;
  hinh_thuc: HinhThuc;
  ma_tham_chieu?: string | null;
  created_at: string;
}

export interface ChiTietLuotDat extends LuotDat {
  gia_han: { id: number; tu_luc: string; den_luc: string; so_tien: number; created_at: string }[];
  giao_dich: GiaoDich[];
  thanh_toan_coc?: ThongTinCoc;
}

export interface TongDoanhThu {
  tien_coc: number;
  tien_thanh_toan: number;
  tien_hoan_coc: number;
  doanh_thu: number;
}

export interface DoanhThu {
  tu_ngay: string;
  den_ngay: string;
  tong: TongDoanhThu;
  theo_ngay: (TongDoanhThu & { ngay: string })[];
  theo_san: (TongDoanhThu & { san_id: number; ten_san: string })[];
}
