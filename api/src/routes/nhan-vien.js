// UC12 Quản lý nhân viên — chỉ Chủ sân (QT-14: tài khoản Nhân viên do Chủ sân tạo)
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { motDong, truyVan } from '../db.js';
import { loi } from '../loi.js';
import * as s from '../schema.js';
import { COT_NGUOI_DUNG, choPhep, xacThuc } from '../xac-thuc.js';

export const router = Router();
router.use(xacThuc, choPhep('chu_san'));

router.get('/', async (req, res) => {
  res.json(await truyVan(`SELECT ${COT_NGUOI_DUNG} FROM nguoi_dung WHERE vai_tro = 'nhan_vien' ORDER BY id`));
});

router.post('/', async (req, res) => {
  const b = s.taoNhanVien.parse(req.body);
  const hash = await bcrypt.hash(b.mat_khau, 10);
  const nv = await motDong(
    `INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, email, mat_khau_hash, vai_tro, tao_boi_id)
     VALUES ($1, $2, $3, $4, 'nhan_vien', $5) RETURNING ${COT_NGUOI_DUNG}`,
    [b.ho_ten, b.so_dien_thoai, b.email ?? null, hash, req.nguoiDung.id],
  );
  res.status(201).json(nv);
});

// Sửa thông tin, khóa / mở khóa, đặt lại mật khẩu cho Nhân viên
router.patch('/:id', async (req, res) => {
  const { id } = s.idThamSo.parse(req.params);
  const b = s.suaNhanVien.parse(req.body);
  const hash = b.mat_khau ? await bcrypt.hash(b.mat_khau, 10) : null;
  const nv = await motDong(
    `UPDATE nguoi_dung
        SET ho_ten        = coalesce($2, ho_ten),
            email         = CASE WHEN $3::boolean THEN $4 ELSE email END,
            bi_khoa       = coalesce($5, bi_khoa),
            mat_khau_hash = coalesce($6, mat_khau_hash),
            updated_at    = now()
      WHERE id = $1 AND vai_tro = 'nhan_vien'
      RETURNING ${COT_NGUOI_DUNG}`,
    [id, b.ho_ten ?? null, b.email !== undefined, b.email ?? null, b.bi_khoa ?? null, hash],
  );
  if (!nv) throw loi.khongTimThay('Không tìm thấy nhân viên');
  res.json(nv);
});
