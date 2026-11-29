import { SignJWT, jwtVerify, errors as joseErrors } from 'jose';
import { cauHinh } from './cau-hinh.js';
import { motDong } from './db.js';
import { loi } from './loi.js';
import { laVaiTro } from './phan-quyen.js';

export const COT_NGUOI_DUNG =
  'id, ho_ten, so_dien_thoai, email, vai_tro, bi_khoa, tao_boi_id, lan_dang_nhap_cuoi, created_at';

export async function kyToken(nd) {
  return new SignJWT({ vai_tro: nd.vai_tro })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(nd.id))
    .setIssuedAt()
    .setExpirationTime(cauHinh.jwtHetHan)
    .sign(cauHinh.jwtSecret);
}

/**
 * Middleware: bắt buộc đăng nhập (Bearer token).
 * Đọc lại người dùng từ DB mỗi request → khóa tài khoản / đổi vai trò có hiệu lực ngay.
 */
export async function xacThuc(req, res, next) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? '');
  if (!m) throw loi.chuaDangNhap();

  let payload;
  try {
    ({ payload } = await jwtVerify(m[1], cauHinh.jwtSecret, { algorithms: ['HS256'] }));
  } catch (e) {
    if (e instanceof joseErrors.JOSEError) throw loi.chuaDangNhap();
    throw e;
  }

  const nd = await motDong(`SELECT ${COT_NGUOI_DUNG} FROM nguoi_dung WHERE id = $1`, [Number(payload.sub)]);
  if (!nd) throw loi.chuaDangNhap();
  if (nd.bi_khoa) throw loi.khongDuQuyen('Tài khoản đã bị khóa');
  req.nguoiDung = nd;
  next();
}

/**
 * Middleware: chỉ cho phép các vai trò liệt kê (có tính kế thừa: Chủ sân ⊃ Nhân viên).
 * Dùng sau xacThuc.  Ví dụ: choPhep('nhan_vien') → Nhân viên và Chủ sân.
 */
export function choPhep(...vaiTro) {
  return (req, res, next) => {
    const v = req.nguoiDung?.vai_tro;
    if (!v) throw loi.chuaDangNhap();
    if (!vaiTro.some((can) => laVaiTro(v, can))) throw loi.khongDuQuyen();
    next();
  };
}
