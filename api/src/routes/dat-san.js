// Lượt đặt sân:
//   UC03 Đặt sân · UC04 Hủy · UC05 Lịch sử · UC06 Nhận khách · UC07 Gia hạn · UC08 Thanh toán
//   UC11 Đặt cọc online · UC14 Xác nhận cọc · UC15 Hoàn cọc · UC16 Xem lịch đặt sân
// Luật nghiệp vụ (QT-xx) nằm trong database; route chỉ xác định AI làm và lấy đúng số tiền.
import { Router } from 'express';
import { giaoTac, motDong, truyVan } from '../db.js';
import { loi } from '../loi.js';
import * as s from '../schema.js';
import { choPhep, xacThuc } from '../xac-thuc.js';

export const router = Router();
router.use(xacThuc);

const nhanVien = choPhep('nhan_vien'); // gồm Chủ sân
const laKhach = (req) => req.nguoiDung.vai_tro === 'khach';

/** Lấy lượt đặt; Khách chỉ thấy lượt của mình (lượt người khác → 404, không lộ tồn tại) */
async function layDatSan(req, id) {
  const d = await motDong('SELECT * FROM v_lich_dat_san WHERE id = $1', [id]);
  if (!d || (laKhach(req) && d.khach_id !== req.nguoiDung.id)) throw loi.khongTimThay('Không tìm thấy lượt đặt');
  return d;
}

const idTu = (req) => s.idThamSo.parse(req.params).id;

/** Thông tin chuyển khoản cọc qua VietQR (UC11, QT-04) */
async function thongTinCoc(d) {
  const ch = await motDong('SELECT ngan_hang_bin, so_tai_khoan, chu_tai_khoan FROM cau_hinh');
  const daCauHinh = Boolean(ch.ngan_hang_bin && ch.so_tai_khoan);
  const qr = daCauHinh
    ? `https://img.vietqr.io/image/${ch.ngan_hang_bin}-${ch.so_tai_khoan}-compact2.png?` +
      new URLSearchParams({ amount: String(d.tien_coc), addInfo: d.ma_dat, accountName: ch.chu_tai_khoan ?? '' })
    : null;
  return {
    ma_dat: d.ma_dat,
    so_tien: d.tien_coc,
    noi_dung_chuyen_khoan: d.ma_dat,
    han_coc: d.han_coc,
    ngan_hang_bin: ch.ngan_hang_bin,
    so_tai_khoan: ch.so_tai_khoan,
    chu_tai_khoan: ch.chu_tai_khoan,
    qr_url: qr,
    ...(daCauHinh ? {} : { canh_bao: 'Chủ sân chưa cấu hình tài khoản nhận cọc (UC09)' }),
  };
}

async function chiTiet(req, id) {
  const d = await layDatSan(req, id);
  const [gia_han, giao_dich] = await Promise.all([
    truyVan('SELECT id, tu_luc, den_luc, so_tien, nhan_vien_id, created_at FROM gia_han WHERE dat_san_id = $1 ORDER BY id', [id]),
    laKhach(req)
      ? truyVan('SELECT id, loai, so_tien, hinh_thuc, created_at FROM giao_dich WHERE dat_san_id = $1 ORDER BY id', [id])
      : truyVan('SELECT * FROM giao_dich WHERE dat_san_id = $1 ORDER BY id', [id]),
  ]);
  return { ...d, gia_han, giao_dich, ...(d.trang_thai === 'cho_coc' && { thanh_toan_coc: await thongTinCoc(d) }) };
}

// ---------- Báo giá trước khi đặt ----------
router.get('/bao-gia', async (req, res) => {
  const q = s.khungGio.parse(req.query);
  const r = await motDong(
    `SELECT fn_kiem_tra_khung_gio($1, $2), fn_tinh_tien_san($1, $2) AS tien_san, ty_le_coc FROM cau_hinh`,
    [q.bat_dau, q.ket_thuc],
  );
  const tienCoc = laKhach(req) ? Math.round((r.tien_san * r.ty_le_coc) / 100 / 1000) * 1000 : 0;
  res.json({ san_id: q.san_id, bat_dau: q.bat_dau, ket_thuc: q.ket_thuc, tien_san: r.tien_san, tien_coc: tienCoc });
});

// ---------- UC03 Đặt sân ----------
// Khách → đặt online (phải cọc, UC11). Nhân viên / Chủ sân → đặt tại quầy (QT-13).
router.post('/', choPhep('khach', 'nhan_vien'), async (req, res) => {
  const nd = req.nguoiDung;
  let id;
  if (laKhach(req)) {
    const b = s.khungGio.parse(req.body);
    ({ id } = await motDong(
      `INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
       VALUES ($1, 'online', $2, $2, $3, $4) RETURNING id`,
      [b.san_id, nd.id, b.bat_dau, b.ket_thuc],
    ));
  } else {
    const b = s.datSanTaiQuay.parse(req.body);
    ({ id } = await motDong(
      `INSERT INTO dat_san (san_id, kenh, khach_id, ten_khach, sdt_khach, nguoi_tao_id, bat_dau, ket_thuc)
       VALUES ($1, 'tai_quay', $2, $3, $4, $5, $6, $7) RETURNING id`,
      [b.san_id, b.khach_id ?? null, b.ten_khach ?? null, b.sdt_khach ?? null, nd.id, b.bat_dau, b.ket_thuc],
    ));
  }
  res.status(201).json(await chiTiet(req, id));
});

// ---------- UC05 Lịch sử đặt sân của Khách ----------
router.get('/cua-toi', choPhep('khach'), async (req, res) => {
  const q = s.locDatSan.parse(req.query);
  res.json(
    await truyVan(
      `SELECT * FROM v_lich_dat_san
       WHERE khach_id = $1 AND ($2::trang_thai_dat IS NULL OR trang_thai = $2)
       ORDER BY bat_dau DESC LIMIT $3`,
      [req.nguoiDung.id, q.trang_thai ?? null, q.gioi_han],
    ),
  );
});

// ---------- UC16 Xem lịch đặt sân (Nhân viên) ----------
router.get('/', nhanVien, async (req, res) => {
  const q = s.locDatSan.parse(req.query);
  const dk = [];
  const ts = [];
  const them = (sql, v) => {
    ts.push(v);
    dk.push(sql.replaceAll('?', `$${ts.length}`));
  };
  if (q.ngay) them('ngay = ?', q.ngay);
  if (q.tu_ngay) them('ngay >= ?', q.tu_ngay);
  if (q.den_ngay) them('ngay <= ?', q.den_ngay);
  if (q.san_id) them('san_id = ?', q.san_id);
  if (q.trang_thai) them('trang_thai = ?', q.trang_thai);
  if (q.tim) them("(ma_dat ILIKE '%' || ? || '%' OR sdt_khach LIKE '%' || ? || '%' OR ten_khach ILIKE '%' || ? || '%')", q.tim);
  // Không lọc gì → mặc định hôm nay
  if (!dk.length) dk.push("ngay = (fn_bay_gio() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date");
  ts.push(q.gioi_han);
  res.json(
    await truyVan(
      `SELECT * FROM v_lich_dat_san WHERE ${dk.join(' AND ')} ORDER BY bat_dau, san_id LIMIT $${ts.length}`,
      ts,
    ),
  );
});

// ---------- UC15 Danh sách lượt cần hoàn cọc (Chủ sân) ----------
router.get('/can-hoan-coc', choPhep('chu_san'), async (req, res) => {
  res.json(
    await truyVan(
      `SELECT *, da_coc - da_hoan AS can_hoan FROM v_lich_dat_san
       WHERE trang_thai = 'da_huy' AND loai_huy IN ('khach_huy', 'su_co') AND da_coc > da_hoan
       ORDER BY huy_luc`,
    ),
  );
});

// ---------- Chi tiết ----------
router.get('/:id', async (req, res) => {
  res.json(await chiTiet(req, idTu(req)));
});

// ---------- UC11 Đặt cọc online ----------
router.get('/:id/coc', async (req, res) => {
  const d = await layDatSan(req, idTu(req));
  if (d.trang_thai !== 'cho_coc') throw loi.duLieu('Lượt đặt không ở trạng thái chờ cọc');
  res.json(await thongTinCoc(d));
});

// Khách báo đã chuyển khoản → giữ chỗ tới khi Nhân viên xác nhận (QT-16)
router.post('/:id/bao-da-chuyen', choPhep('khach'), async (req, res) => {
  const id = idTu(req);
  const d = await layDatSan(req, id);
  if (d.trang_thai !== 'cho_coc') throw loi.duLieu('Lượt đặt không ở trạng thái chờ cọc');
  await truyVan('UPDATE dat_san SET khach_bao_da_chuyen_luc = fn_bay_gio() WHERE id = $1', [id]);
  res.json(await chiTiet(req, id));
});

// ---------- UC14 Xác nhận cọc ----------
router.post('/:id/xac-nhan-coc', nhanVien, async (req, res) => {
  const id = idTu(req);
  const b = s.giaoDichTien.parse(req.body ?? {});
  const d = await layDatSan(req, id);
  await truyVan(
    `INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, ma_tham_chieu, nguoi_thuc_hien_id, ghi_chu)
     VALUES ($1, 'coc', $2, $3, $4, $5, $6)`,
    [id, d.tien_coc, b.hinh_thuc, b.ma_tham_chieu ?? null, req.nguoiDung.id, b.ghi_chu ?? null],
  );
  res.json(await chiTiet(req, id));
});

// ---------- UC04 Hủy đặt sân ----------
// Khách: lượt online của mình · Nhân viên: lượt tại quầy · Chủ sân: tại quầy, hoặc su_co = true cho mọi lượt
router.post('/:id/huy', choPhep('khach', 'nhan_vien'), async (req, res) => {
  const id = idTu(req);
  const b = s.huyDatSan.parse(req.body ?? {});
  await layDatSan(req, id);
  const vt = req.nguoiDung.vai_tro;
  const loaiHuy = vt === 'khach' ? 'khach_huy' : b.su_co ? 'su_co' : 'tai_quay';
  await truyVan(
    `UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = $2, huy_boi_id = $3, ly_do_huy = $4 WHERE id = $1`,
    [id, loaiHuy, req.nguoiDung.id, b.ly_do ?? null],
  );
  res.json(await chiTiet(req, id));
});

// ---------- UC06 Nhận khách tại quầy ----------
router.post('/:id/nhan-khach', nhanVien, async (req, res) => {
  const id = idTu(req);
  await layDatSan(req, id);
  await truyVan(`UPDATE dat_san SET trang_thai = 'dang_choi', nhan_khach_boi_id = $2 WHERE id = $1`, [id, req.nguoiDung.id]);
  res.json(await chiTiet(req, id));
});

// Đánh dấu không đến bằng tay (QT-12; việc định kỳ cũng tự làm)
router.post('/:id/khong-den', nhanVien, async (req, res) => {
  const id = idTu(req);
  await layDatSan(req, id);
  await truyVan(`UPDATE dat_san SET trang_thai = 'khong_den' WHERE id = $1`, [id]);
  res.json(await chiTiet(req, id));
});

// ---------- UC07 Gia hạn giờ chơi ----------
router.post('/:id/gia-han', nhanVien, async (req, res) => {
  const id = idTu(req);
  const b = s.giaHan.parse(req.body);
  await layDatSan(req, id);
  await truyVan('INSERT INTO gia_han (dat_san_id, den_luc, nhan_vien_id) VALUES ($1, $2, $3)', [id, b.den_luc, req.nguoiDung.id]);
  res.json(await chiTiet(req, id));
});

// ---------- UC08 Thanh toán ----------
// Số tiền = tiền sân + gia hạn − cọc (QT-10), server tự tính; trigger kiểm tra lại.
router.post('/:id/thanh-toan', nhanVien, async (req, res) => {
  const id = idTu(req);
  const b = s.giaoDichTien.parse(req.body ?? {});
  await giaoTac(async (c) => {
    const d = (await c.query('SELECT con_phai_tra FROM v_lich_dat_san WHERE id = $1', [id])).rows[0];
    if (!d) throw loi.khongTimThay('Không tìm thấy lượt đặt');
    await c.query(
      `INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, ma_tham_chieu, nguoi_thuc_hien_id, ghi_chu)
       VALUES ($1, 'thanh_toan', $2, $3, $4, $5, $6)`,
      [id, d.con_phai_tra, b.hinh_thuc, b.ma_tham_chieu ?? null, req.nguoiDung.id, b.ghi_chu ?? null],
    );
  });
  res.json(await chiTiet(req, id));
});

// ---------- UC15 Hoàn cọc ----------
router.post('/:id/hoan-coc', choPhep('chu_san'), async (req, res) => {
  const id = idTu(req);
  const b = s.giaoDichTien.parse(req.body ?? {});
  const d = await layDatSan(req, id);
  await truyVan(
    `INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, ma_tham_chieu, nguoi_thuc_hien_id, ghi_chu)
     VALUES ($1, 'hoan_coc', $2, $3, $4, $5, $6)`,
    [id, d.da_coc - d.da_hoan, b.hinh_thuc, b.ma_tham_chieu ?? null, req.nguoiDung.id, b.ghi_chu ?? null],
  );
  res.json(await chiTiet(req, id));
});
