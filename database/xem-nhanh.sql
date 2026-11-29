-- =====================================================================
-- xem-nhanh.sql — Truy vấn xem nhanh caulongdb trong VS Code (SQLTools)
-- Đặt con trỏ vào một câu rồi bấm Ctrl+E Ctrl+E để chạy câu đó.
-- Chỉ đọc, không sửa dữ liệu.
-- =====================================================================

-- Cấu hình hiện tại (UC09)
SELECT * FROM cau_hinh;

-- Sân và bảng giá (UC09)
SELECT * FROM san ORDER BY id;
SELECT * FROM bang_gia ORDER BY loai_ngay, tu_gio;

-- Người dùng (không hiện mật khẩu)
SELECT id, ho_ten, so_dien_thoai, email, vai_tro, bi_khoa, tao_boi_id, created_at
FROM nguoi_dung ORDER BY id;

-- Khung trống hôm nay (UC02)
SELECT * FROM fn_khung_trong(current_date);

-- Lịch đặt sân hôm nay (UC16)
SELECT ma_dat, ten_san, bat_dau, ket_thuc, kenh, trang_thai, ten_khach, sdt_khach,
       tien_san, tien_gia_han, tien_coc, da_coc, con_phai_tra
FROM v_lich_dat_san
WHERE ngay = current_date
ORDER BY san_id, bat_dau;

-- Lượt đang chờ cọc (UC14)
SELECT ma_dat, ten_san, bat_dau, ten_khach, tien_coc, han_coc, khach_bao_da_chuyen_luc
FROM v_lich_dat_san WHERE trang_thai = 'cho_coc' ORDER BY han_coc;

-- Doanh thu 30 ngày gần nhất (UC10)
SELECT ngay, sum(tien_coc) AS coc, sum(tien_thanh_toan) AS thanh_toan,
       sum(tien_hoan_coc) AS hoan_coc, sum(doanh_thu) AS doanh_thu
FROM v_doanh_thu_ngay
WHERE ngay >= current_date - 30
GROUP BY ngay ORDER BY ngay DESC;
