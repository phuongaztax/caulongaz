// UC01 Đăng nhập · UC13 Đăng ký (gồm sửa hồ sơ, quên mật khẩu)
import { createHash, randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { cauHinh } from '../cau-hinh.js';
import { giaoTac, motDong } from '../db.js';
import { loi } from '../loi.js';
import { danhSachQuyen } from '../phan-quyen.js';
import * as s from '../schema.js';
import { COT_NGUOI_DUNG, kyToken, xacThuc } from '../xac-thuc.js';

export const router = Router();

const SO_VONG_BCRYPT = 10;
const MA_DAT_LAI_HET_HAN_PHUT = 15;
// Hash giả để so khớp khi không có tài khoản → thời gian phản hồi như nhau, không lộ SĐT nào đã đăng ký
const HASH_GIA = bcrypt.hashSync('khong-phai-mat-khau-that', SO_VONG_BCRYPT);

// Chống dò mật khẩu: 20 lần / 15 phút / IP cho các route nhạy cảm
const gioiHan = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => cauHinh.moiTruong === 'test',
  message: { loi: 'Thử quá nhiều lần, vui lòng đợi 15 phút' },
});

const bam = (ma) => createHash('sha256').update(ma).digest('hex');

function timTheoDangNhap(dangNhap, client) {
  const sql = `SELECT ${COT_NGUOI_DUNG}, mat_khau_hash FROM nguoi_dung
               WHERE so_dien_thoai = $1 OR lower(email) = lower($1)`;
  return client ? client.query(sql, [dangNhap]).then((r) => r.rows[0]) : motDong(sql, [dangNhap]);
}

function hoSo(nd) {
  const { mat_khau_hash, ...con } = nd; // eslint-disable-line no-unused-vars
  return { ...con, quyen: danhSachQuyen(nd.vai_tro) };
}

async function phienDangNhap(nd) {
  return { token: await kyToken(nd), loai_token: 'Bearer', het_han_sau: cauHinh.jwtHetHan, nguoi_dung: hoSo(nd) };
}

// UC13 — Khách tự đăng ký (QT-14: chỉ Khách tự đăng ký)
router.post('/dang-ky', gioiHan, async (req, res) => {
  const b = s.dangKy.parse(req.body);
  const hash = await bcrypt.hash(b.mat_khau, SO_VONG_BCRYPT);
  const nd = await motDong(
    `INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, email, mat_khau_hash, vai_tro)
     VALUES ($1, $2, $3, $4, 'khach') RETURNING ${COT_NGUOI_DUNG}`,
    [b.ho_ten, b.so_dien_thoai, b.email ?? null, hash],
  );
  res.status(201).json(await phienDangNhap(nd));
});

// UC01 — Đăng nhập bằng số điện thoại hoặc email
router.post('/dang-nhap', gioiHan, async (req, res) => {
  const b = s.dangNhap.parse(req.body);
  const nd = await timTheoDangNhap(b.dang_nhap);
  const dung = await bcrypt.compare(b.mat_khau, nd?.mat_khau_hash ?? HASH_GIA);
  if (!nd || !dung) throw loi.chuaDangNhap('Sai số điện thoại / email hoặc mật khẩu');
  if (nd.bi_khoa) throw loi.khongDuQuyen('Tài khoản đã bị khóa');

  const capNhat = await motDong(
    `UPDATE nguoi_dung SET lan_dang_nhap_cuoi = now() WHERE id = $1 RETURNING ${COT_NGUOI_DUNG}`,
    [nd.id],
  );
  res.json(await phienDangNhap(capNhat));
});

// Hồ sơ người đang đăng nhập + danh sách quyền (UC)
router.get('/toi', xacThuc, (req, res) => {
  res.json(hoSo(req.nguoiDung));
});

// UC13 — Sửa hồ sơ (họ tên, email). Đổi SĐT không cho phép vì là tên đăng nhập.
router.patch('/toi', xacThuc, async (req, res) => {
  const b = s.suaHoSo.parse(req.body);
  const nd = await motDong(
    `UPDATE nguoi_dung
        SET ho_ten = coalesce($2, ho_ten),
            email  = CASE WHEN $3::boolean THEN $4 ELSE email END,
            updated_at = now()
      WHERE id = $1 RETURNING ${COT_NGUOI_DUNG}`,
    [req.nguoiDung.id, b.ho_ten ?? null, b.email !== undefined, b.email ?? null],
  );
  res.json(hoSo(nd));
});

router.post('/doi-mat-khau', xacThuc, gioiHan, async (req, res) => {
  const b = s.doiMatKhau.parse(req.body);
  const { mat_khau_hash } = await motDong('SELECT mat_khau_hash FROM nguoi_dung WHERE id = $1', [req.nguoiDung.id]);
  if (!(await bcrypt.compare(b.mat_khau_cu, mat_khau_hash))) throw loi.duLieu('Mật khẩu cũ không đúng');
  const hash = await bcrypt.hash(b.mat_khau_moi, SO_VONG_BCRYPT);
  await motDong('UPDATE nguoi_dung SET mat_khau_hash = $2, updated_at = now() WHERE id = $1', [req.nguoiDung.id, hash]);
  res.json({ thong_bao: 'Đã đổi mật khẩu' });
});

// UC13 — Quên mật khẩu: tạo mã 6 số, hết hạn sau 15 phút, dùng 1 lần.
// Luôn trả cùng một thông báo để không lộ tài khoản nào tồn tại.
router.post('/quen-mat-khau', gioiHan, async (req, res) => {
  const b = s.quenMatKhau.parse(req.body);
  const nd = await timTheoDangNhap(b.dang_nhap);
  const kq = { thong_bao: 'Nếu tài khoản tồn tại, mã đặt lại mật khẩu đã được gửi' };
  if (nd && !nd.bi_khoa) {
    const ma = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await giaoTac(async (c) => {
      // Mã cũ chưa dùng → vô hiệu
      await c.query('UPDATE ma_dat_lai_mat_khau SET da_dung_luc = now() WHERE nguoi_dung_id = $1 AND da_dung_luc IS NULL', [nd.id]);
      await c.query(
        `INSERT INTO ma_dat_lai_mat_khau (nguoi_dung_id, ma_hash, het_han)
         VALUES ($1, $2, now() + make_interval(mins => $3))`,
        [nd.id, bam(`${nd.id}:${ma}`), MA_DAT_LAI_HET_HAN_PHUT],
      );
    });
    // TODO: gửi mã qua SMS / email khi có nhà cung cấp. Môi trường dev trả mã để thử.
    if (cauHinh.traMaDatLaiTrongResponse) kq.ma_dev = ma;
  }
  res.json(kq);
});

router.post('/dat-lai-mat-khau', gioiHan, async (req, res) => {
  const b = s.datLaiMatKhau.parse(req.body);
  await giaoTac(async (c) => {
    const nd = await timTheoDangNhap(b.dang_nhap, c);
    const ma = nd
      ? (await c.query(
          `UPDATE ma_dat_lai_mat_khau SET da_dung_luc = now()
            WHERE nguoi_dung_id = $1 AND ma_hash = $2 AND da_dung_luc IS NULL AND het_han > now()
            RETURNING id`,
          [nd.id, bam(`${nd.id}:${b.ma}`)],
        )).rows[0]
      : null;
    if (!ma) throw loi.duLieu('Mã không đúng hoặc đã hết hạn');
    const hash = await bcrypt.hash(b.mat_khau_moi, SO_VONG_BCRYPT);
    await c.query('UPDATE nguoi_dung SET mat_khau_hash = $2, updated_at = now() WHERE id = $1', [nd.id, hash]);
  });
  res.json({ thong_bao: 'Đã đặt lại mật khẩu, vui lòng đăng nhập lại' });
});
