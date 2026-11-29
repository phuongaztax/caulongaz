-- =====================================================================
-- 03_views_bao_cao.sql — View và hàm tra cứu cho caulongdb
--   fn_khung_trong   : UC02 Xem sân trống
--   v_lich_dat_san   : UC16 Xem lịch đặt sân, UC05 Xem lịch sử (lọc khach_id)
--   v_doanh_thu_ngay : UC10 Xem doanh thu
-- =====================================================================

BEGIN;

-- UC02 — các khung trống (theo bước giờ) của mọi sân đang hoạt động trong một ngày
CREATE OR REPLACE FUNCTION fn_khung_trong(p_ngay date)
RETURNS TABLE (san_id smallint, ten_san varchar, bat_dau timestamptz, ket_thuc timestamptz)
LANGUAGE sql STABLE AS $$
    WITH ch AS (SELECT make_interval(mins => buoc_phut) AS buoc, gio_mo_cua, gio_dong_cua FROM cau_hinh),
    khung AS (
        SELECT s.id AS sid, s.ten AS sten,
               (t AT TIME ZONE 'Asia/Ho_Chi_Minh')            AS bd,
               ((t + ch.buoc) AT TIME ZONE 'Asia/Ho_Chi_Minh') AS kt
        FROM san s
        CROSS JOIN ch
        CROSS JOIN LATERAL generate_series(p_ngay + ch.gio_mo_cua,
                                           p_ngay + ch.gio_dong_cua - ch.buoc,
                                           ch.buoc) AS t
        WHERE s.dang_hoat_dong
    )
    SELECT k.sid, k.sten, k.bd, k.kt
    FROM khung k
    WHERE k.kt > fn_bay_gio()
      AND NOT EXISTS (
          SELECT 1 FROM dat_san d
          WHERE d.san_id = k.sid
            AND d.trang_thai NOT IN ('da_huy', 'khong_den')
            AND tstzrange(d.bat_dau, d.ket_thuc, '[)') && tstzrange(k.bd, k.kt, '[)')
      )
    ORDER BY k.sid, k.bd;
$$;

-- UC16 / UC05 — lịch đặt sân kèm tình hình tiền
CREATE OR REPLACE VIEW v_lich_dat_san AS
SELECT d.id,
       d.ma_dat,
       d.san_id,
       s.ten                                              AS ten_san,
       (d.bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date  AS ngay,
       d.bat_dau,
       d.ket_thuc,
       d.kenh,
       d.trang_thai,
       d.khach_id,
       d.ten_khach,
       d.sdt_khach,
       d.tien_san,
       coalesce(gh.tien_gia_han, 0)                       AS tien_gia_han,
       d.tien_coc,
       coalesce(gd.da_coc, 0)                             AS da_coc,
       coalesce(gd.da_thanh_toan, 0)                      AS da_thanh_toan,
       coalesce(gd.da_hoan, 0)                            AS da_hoan,
       CASE WHEN d.trang_thai IN ('da_huy', 'khong_den', 'da_thanh_toan') THEN 0
            ELSE d.tien_san + coalesce(gh.tien_gia_han, 0)
                 - coalesce(gd.da_coc, 0) - coalesce(gd.da_thanh_toan, 0)
       END                                                AS con_phai_tra,
       d.han_coc,
       d.khach_bao_da_chuyen_luc,
       d.nhan_khach_luc,
       d.loai_huy,
       d.ly_do_huy,
       d.huy_luc,
       d.created_at
FROM dat_san d
JOIN san s ON s.id = d.san_id
LEFT JOIN (SELECT dat_san_id, sum(so_tien) AS tien_gia_han
           FROM gia_han GROUP BY dat_san_id) gh ON gh.dat_san_id = d.id
LEFT JOIN (SELECT dat_san_id,
                  sum(so_tien) FILTER (WHERE loai = 'coc')        AS da_coc,
                  sum(so_tien) FILTER (WHERE loai = 'thanh_toan') AS da_thanh_toan,
                  sum(so_tien) FILTER (WHERE loai = 'hoan_coc')   AS da_hoan
           FROM giao_dich GROUP BY dat_san_id) gd ON gd.dat_san_id = d.id;

COMMENT ON VIEW v_lich_dat_san IS 'UC16 Xem lịch đặt sân; UC05 = lọc theo khach_id';

-- UC10 — doanh thu theo dòng tiền thực nhận (QĐ-04): cọc + thanh toán − hoàn cọc
CREATE OR REPLACE VIEW v_doanh_thu_ngay AS
SELECT (g.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date                   AS ngay,
       d.san_id,
       s.ten                                                                  AS ten_san,
       coalesce(sum(g.so_tien) FILTER (WHERE g.loai = 'coc'), 0)              AS tien_coc,
       coalesce(sum(g.so_tien) FILTER (WHERE g.loai = 'thanh_toan'), 0)       AS tien_thanh_toan,
       coalesce(sum(g.so_tien) FILTER (WHERE g.loai = 'hoan_coc'), 0)         AS tien_hoan_coc,
       sum(CASE WHEN g.loai = 'hoan_coc' THEN -g.so_tien ELSE g.so_tien END)  AS doanh_thu,
       count(DISTINCT d.id)                                                   AS so_luot_co_giao_dich
FROM giao_dich g
JOIN dat_san d ON d.id = g.dat_san_id
JOIN san s     ON s.id = d.san_id
GROUP BY 1, 2, 3;

COMMENT ON VIEW v_doanh_thu_ngay IS 'UC10 — doanh thu theo ngày và sân (QT-17: hoàn cọc trừ vào doanh thu)';

COMMIT;
