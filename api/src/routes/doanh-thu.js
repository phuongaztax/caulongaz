// UC10 Xem doanh thu — Chủ sân. Doanh thu = cọc + thanh toán − hoàn cọc (QĐ-04, QT-17)
import { Router } from 'express';
import { motDong, truyVan } from '../db.js';
import { loi } from '../loi.js';
import * as s from '../schema.js';
import { choPhep, xacThuc } from '../xac-thuc.js';

export const router = Router();
router.use(xacThuc, choPhep('chu_san'));

router.get('/', async (req, res) => {
  const q = s.locDoanhThu.parse(req.query);
  // Mặc định 30 ngày gần nhất tính tới hôm nay
  const { hom_nay } = await motDong(`SELECT (fn_bay_gio() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS hom_nay`);
  const den = q.den_ngay ?? hom_nay;
  const tu = q.tu_ngay ?? (await motDong(`SELECT ($1::date - 29)::text AS d`, [den])).d;
  if (tu > den) throw loi.duLieu('tu_ngay phải trước hoặc bằng den_ngay');

  const tong = `sum(tien_coc)::numeric AS tien_coc, sum(tien_thanh_toan)::numeric AS tien_thanh_toan,
                sum(tien_hoan_coc)::numeric AS tien_hoan_coc, sum(doanh_thu)::numeric AS doanh_thu`;
  const [tongCong, theoNgay, theoSan] = await Promise.all([
    motDong(`SELECT ${tong} FROM v_doanh_thu_ngay WHERE ngay BETWEEN $1 AND $2`, [tu, den]),
    truyVan(`SELECT ngay, ${tong} FROM v_doanh_thu_ngay WHERE ngay BETWEEN $1 AND $2 GROUP BY ngay ORDER BY ngay`, [tu, den]),
    truyVan(
      `SELECT san_id, ten_san, ${tong} FROM v_doanh_thu_ngay WHERE ngay BETWEEN $1 AND $2
       GROUP BY san_id, ten_san ORDER BY san_id`,
      [tu, den],
    ),
  ]);
  const khong = { tien_coc: 0, tien_thanh_toan: 0, tien_hoan_coc: 0, doanh_thu: 0 };
  const boNull = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ?? 0]));
  res.json({ tu_ngay: tu, den_ngay: den, tong: { ...khong, ...boNull(tongCong) }, theo_ngay: theoNgay, theo_san: theoSan });
});
