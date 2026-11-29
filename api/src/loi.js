import { ZodError } from 'zod';

export class LoiApi extends Error {
  constructor(status, thongBao, chiTiet) {
    super(thongBao);
    this.status = status;
    this.chiTiet = chiTiet;
  }
}

export const loi = {
  duLieu: (m, ct) => new LoiApi(400, m, ct),
  chuaDangNhap: (m = 'Chưa đăng nhập hoặc phiên đã hết hạn') => new LoiApi(401, m),
  khongDuQuyen: (m = 'Bạn không có quyền thực hiện thao tác này') => new LoiApi(403, m),
  khongTimThay: (m = 'Không tìm thấy') => new LoiApi(404, m),
  trung: (m) => new LoiApi(409, m),
};

// Lỗi PostgreSQL → thông báo cho người dùng (trigger đã viết tiếng Việt, kèm mã QT-xx)
const THONG_BAO_RANG_BUOC = {
  nguoi_dung_so_dien_thoai_key: 'Số điện thoại đã được dùng cho tài khoản khác',
  ux_nguoi_dung_email: 'Email đã được dùng cho tài khoản khác',
  nguoi_dung_so_dien_thoai_check: 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0',
  nguoi_dung_email_check: 'Email không hợp lệ',
  ex_dat_san_khong_trung: 'Khung giờ này đã có người đặt (QT-01)',
  ex_bang_gia_khong_chong: 'Khung giờ giá bị chồng với một dòng giá khác cùng loại ngày và thời gian áp dụng',
  ck_bang_gia_gio: 'Giờ bắt đầu phải trước giờ kết thúc',
  ck_bang_gia_ngay: 'Ngày bắt đầu áp dụng phải trước ngày kết thúc',
  ck_cau_hinh_gio: 'Giờ mở cửa phải trước giờ đóng cửa',
  ck_cau_hinh_buoc: 'Thời lượng tối thiểu phải chia hết cho bước phút',
  san_ten_key: 'Tên sân đã tồn tại',
};

function tuLoiPostgres(e) {
  if (!e?.code || typeof e.code !== 'string') return null;
  const theoTen = THONG_BAO_RANG_BUOC[e.constraint];
  switch (e.code) {
    case 'P0001': // RAISE EXCEPTION trong trigger
      return new LoiApi(400, e.message);
    case '23505': // unique
    case '23P01': // exclusion
      return new LoiApi(409, theoTen ?? 'Dữ liệu bị trùng');
    case '23514': // check
    case '23502': // not null
    case '22P02': // sai kiểu
      return new LoiApi(400, theoTen ?? 'Dữ liệu không hợp lệ');
    case '23503':
      return new LoiApi(400, 'Dữ liệu tham chiếu không tồn tại');
    default:
      return null;
  }
}

// eslint-disable-next-line no-unused-vars
export function xuLyLoi(err, req, res, next) {
  let e = err;
  if (err instanceof ZodError) {
    e = loi.duLieu(
      'Dữ liệu gửi lên không hợp lệ',
      err.issues.map((i) => ({ truong: i.path.join('.'), loi: i.message })),
    );
  } else if (err?.type === 'entity.parse.failed') {
    e = loi.duLieu('Body không phải JSON hợp lệ');
  } else if (!(err instanceof LoiApi)) {
    e = tuLoiPostgres(err) ?? err;
  }

  if (e instanceof LoiApi) {
    return res.status(e.status).json({ loi: e.message, ...(e.chiTiet && { chi_tiet: e.chiTiet }) });
  }
  console.error(err);
  res.status(500).json({ loi: 'Lỗi máy chủ' });
}
