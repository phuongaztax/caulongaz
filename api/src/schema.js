import { z } from 'zod';

const soDienThoai = z.string().trim().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0');
const email = z.string().trim().toLowerCase().email('Email không hợp lệ').max(100);
const hoTen = z.string().trim().min(2, 'Họ tên ít nhất 2 ký tự').max(100);
const matKhau = z
  .string()
  .min(8, 'Mật khẩu ít nhất 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')
  .regex(/[A-Za-z]/, 'Mật khẩu phải có chữ')
  .regex(/\d/, 'Mật khẩu phải có số');

export const dangKy = z.object({
  ho_ten: hoTen,
  so_dien_thoai: soDienThoai,
  email: email.optional(),
  mat_khau: matKhau,
});

export const dangNhap = z.object({
  dang_nhap: z.string().trim().min(1, 'Nhập số điện thoại hoặc email'),
  mat_khau: z.string().min(1, 'Nhập mật khẩu'),
});

export const suaHoSo = z
  .object({ ho_ten: hoTen.optional(), email: email.nullable().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để sửa');

export const doiMatKhau = z.object({
  mat_khau_cu: z.string().min(1),
  mat_khau_moi: matKhau,
});

export const quenMatKhau = z.object({
  dang_nhap: z.string().trim().min(1, 'Nhập số điện thoại hoặc email'),
});

export const datLaiMatKhau = z.object({
  dang_nhap: z.string().trim().min(1),
  ma: z.string().trim().regex(/^\d{6}$/, 'Mã gồm 6 chữ số'),
  mat_khau_moi: matKhau,
});

export const taoNhanVien = z.object({
  ho_ten: hoTen,
  so_dien_thoai: soDienThoai,
  email: email.optional(),
  mat_khau: matKhau,
});

export const suaNhanVien = z
  .object({
    ho_ten: hoTen.optional(),
    email: email.nullable().optional(),
    bi_khoa: z.boolean().optional(),
    mat_khau: matKhau.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để sửa');

export const idThamSo = z.object({ id: z.coerce.number().int().positive() });

// ---------- Sân, bảng giá, cấu hình (UC09) ----------
const gio = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ dạng HH:MM');
const ngay = z.iso.date({ message: 'Ngày dạng YYYY-MM-DD' });
const thoiDiem = z.iso.datetime({ offset: true, message: 'Thời điểm ISO 8601 có múi giờ, vd 2026-12-01T10:00:00+07:00' });
const tien = z.number().int().positive().max(100_000_000);
const phut = z.number().int().min(0).max(1440);

export const taoSan = z.object({ ten: z.string().trim().min(1).max(30), ghi_chu: z.string().max(500).optional() });
export const suaSan = z
  .object({
    ten: z.string().trim().min(1).max(30).optional(),
    dang_hoat_dong: z.boolean().optional(),
    ghi_chu: z.string().max(500).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để sửa');

export const taoBangGia = z.object({
  loai_ngay: z.enum(['ngay_thuong', 'cuoi_tuan']),
  tu_gio: gio,
  den_gio: gio,
  don_gia: tien,
  ap_dung_tu: ngay,
  ap_dung_den: ngay.nullable().optional(),
});
export const suaBangGia = z
  .object({ don_gia: tien.optional(), ap_dung_den: ngay.nullable().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để sửa');

export const suaCauHinh = z
  .object({
    gio_mo_cua: gio.optional(),
    gio_dong_cua: gio.optional(),
    buoc_phut: z.union([z.literal(15), z.literal(30), z.literal(60)]).optional(),
    thoi_luong_toi_thieu_phut: phut.optional(),
    dat_truoc_toi_thieu_phut: phut.optional(),
    ty_le_coc: z.number().int().min(0).max(100).optional(),
    giu_cho_coc_phut: phut.optional(),
    han_huy_truoc_phut: phut.optional(),
    tre_toi_da_phut: phut.optional(),
    ngan_hang_bin: z.string().regex(/^\d{6}$/, 'Mã BIN ngân hàng gồm 6 số').nullable().optional(),
    so_tai_khoan: z.string().trim().regex(/^[0-9A-Za-z]{4,30}$/).nullable().optional(),
    chu_tai_khoan: z.string().trim().max(100).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để sửa');

// ---------- Đặt sân ----------
export const xemNgay = z.object({ ngay });

export const khungGio = z.object({
  san_id: z.coerce.number().int().positive(),
  bat_dau: thoiDiem,
  ket_thuc: thoiDiem,
});

export const datSanTaiQuay = khungGio
  .extend({
    khach_id: z.number().int().positive().optional(),
    ten_khach: z.string().trim().min(1).max(100).optional(),
    sdt_khach: z.string().trim().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0').optional(),
  })
  .refine((v) => v.khach_id || (v.ten_khach && v.sdt_khach), 'Cần khach_id hoặc ten_khach + sdt_khach');

export const locDatSan = z.object({
  ngay: ngay.optional(),
  tu_ngay: ngay.optional(),
  den_ngay: ngay.optional(),
  san_id: z.coerce.number().int().positive().optional(),
  trang_thai: z.enum(['cho_coc', 'da_dat', 'dang_choi', 'da_thanh_toan', 'da_huy', 'khong_den']).optional(),
  tim: z.string().trim().min(1).max(50).optional(),
  gioi_han: z.coerce.number().int().min(1).max(500).default(200),
});

export const giaoDichTien = z.object({
  hinh_thuc: z.enum(['tien_mat', 'chuyen_khoan']).default('chuyen_khoan'),
  ma_tham_chieu: z.string().trim().max(50).optional(),
  ghi_chu: z.string().max(500).optional(),
});

export const huyDatSan = z.object({
  su_co: z.boolean().default(false),
  ly_do: z.string().trim().max(500).optional(),
});

export const giaHan = z.object({ den_luc: thoiDiem });

export const locDoanhThu = z.object({ tu_ngay: ngay.optional(), den_ngay: ngay.optional() });
