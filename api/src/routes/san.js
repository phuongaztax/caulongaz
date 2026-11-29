// UC02 Xem sân trống · UC09 Quản lý sân, bảng giá và cấu hình
import { Router } from 'express';
import { motDong, truyVan } from '../db.js';
import { loi } from '../loi.js';
import * as s from '../schema.js';
import { choPhep, xacThuc } from '../xac-thuc.js';

export const router = Router();


const chuSan = [xacThuc, choPhep('chu_san')];

/**
 * UPDATE bang SET <cột trong duLieu> WHERE <dieuKien>. Tên cột đã được zod giới hạn.
 * dieuKien dùng $1 cho khóa.
 */
async function capNhat(bang, dieuKien, khoa, duLieu) {
  const cot = Object.keys(duLieu);
  const gan = cot.map((c, i) => `${c} = $${i + 2}`).join(', ');
  return motDong(`UPDATE ${bang} SET ${gan} WHERE ${dieuKien} RETURNING *`, [khoa, ...cot.map((c) => duLieu[c])]);
}

// ---------- UC02 Xem sân trống ----------
router.get('/san-trong', xacThuc, async (req, res) => {
  const { ngay } = s.xemNgay.parse(req.query);
  const rows = await truyVan(
    `SELECT k.san_id, k.ten_san, k.bat_dau, k.ket_thuc, fn_tinh_tien_san(k.bat_dau, k.ket_thuc) AS gia_khung
     FROM fn_khung_trong($1) k`,
    [ngay],
  );
  // Gom theo sân cho frontend dễ vẽ lưới giờ
  const theoSan = new Map();
  for (const r of rows) {
    if (!theoSan.has(r.san_id)) theoSan.set(r.san_id, { san_id: r.san_id, ten_san: r.ten_san, khung_trong: [] });
    theoSan.get(r.san_id).khung_trong.push({ bat_dau: r.bat_dau, ket_thuc: r.ket_thuc, gia_khung: r.gia_khung });
  }
  res.json({ ngay, san: [...theoSan.values()] });
});

// ---------- Sân ----------
router.get('/san', xacThuc, async (req, res) => {
  res.json(await truyVan('SELECT * FROM san ORDER BY id'));
});

router.post('/san', chuSan, async (req, res) => {
  const b = s.taoSan.parse(req.body);
  res.status(201).json(await motDong('INSERT INTO san (ten, ghi_chu) VALUES ($1, $2) RETURNING *', [b.ten, b.ghi_chu ?? null]));
});

router.patch('/san/:id', chuSan, async (req, res) => {
  const { id } = s.idThamSo.parse(req.params);
  const san = await capNhat('san', 'id = $1', id, s.suaSan.parse(req.body));
  if (!san) throw loi.khongTimThay('Không tìm thấy sân');
  res.json(san);
});

// ---------- Bảng giá ----------
router.get('/bang-gia', xacThuc, async (req, res) => {
  res.json(await truyVan('SELECT * FROM bang_gia ORDER BY ap_dung_tu DESC, loai_ngay, tu_gio'));
});

router.post('/bang-gia', chuSan, async (req, res) => {
  const b = s.taoBangGia.parse(req.body);
  res.status(201).json(
    await motDong(
      `INSERT INTO bang_gia (loai_ngay, tu_gio, den_gio, don_gia, ap_dung_tu, ap_dung_den)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [b.loai_ngay, b.tu_gio, b.den_gio, b.don_gia, b.ap_dung_tu, b.ap_dung_den ?? null],
    ),
  );
});

// Đổi giá: lượt đã đặt giữ nguyên giá cũ (QĐ-03). Muốn đổi giá từ một ngày → kết thúc dòng cũ + thêm dòng mới.
router.patch('/bang-gia/:id', chuSan, async (req, res) => {
  const { id } = s.idThamSo.parse(req.params);
  const g = await capNhat('bang_gia', 'id = $1', id, s.suaBangGia.parse(req.body));
  if (!g) throw loi.khongTimThay('Không tìm thấy dòng giá');
  res.json(g);
});

router.delete('/bang-gia/:id', chuSan, async (req, res) => {
  const { id } = s.idThamSo.parse(req.params);
  const g = await motDong('DELETE FROM bang_gia WHERE id = $1 RETURNING id', [id]);
  if (!g) throw loi.khongTimThay('Không tìm thấy dòng giá');
  res.status(204).end();
});

// ---------- Cấu hình ----------
// Mọi người dùng đăng nhập đọc được (Khách cần tỷ lệ cọc, giờ mở cửa, tài khoản nhận cọc)
router.get('/cau-hinh', xacThuc, async (req, res) => {
  res.json(await motDong('SELECT * FROM cau_hinh'));
});

router.patch('/cau-hinh', chuSan, async (req, res) => {
  res.json(await capNhat('cau_hinh', 'id = $1', true, s.suaCauHinh.parse(req.body)));
});
