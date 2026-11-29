-- =====================================================================
-- 04_du_lieu_mac_dinh.sql — Dữ liệu ban đầu cho caulongdb
-- Các con số là giả định theo thị trường (docs/use-case.md, nguồn TT).
-- Chủ sân sửa lại qua UC09 khi có số liệu thật.
-- =====================================================================

BEGIN;

-- Cấu hình mặc định (QT-02..QT-12). Tài khoản VietQR: TODO — Chủ sân điền.
INSERT INTO cau_hinh (id) VALUES (true);

-- Sân mẫu: 4 sân (GIẢ ĐỊNH — sửa theo số sân thật)
INSERT INTO san (ten) VALUES ('Sân 1'), ('Sân 2'), ('Sân 3'), ('Sân 4');

-- Bảng giá mẫu (QT-15): cao điểm 17:00–21:00 ngày thường và cả ngày T7, CN
INSERT INTO bang_gia (loai_ngay, tu_gio, den_gio, don_gia, ap_dung_tu) VALUES
    ('ngay_thuong', '05:00', '17:00',  80000, DATE '2026-01-01'),
    ('ngay_thuong', '17:00', '21:00', 120000, DATE '2026-01-01'),
    ('ngay_thuong', '21:00', '23:00',  80000, DATE '2026-01-01'),
    ('cuoi_tuan',   '05:00', '23:00', 120000, DATE '2026-01-01');

-- Tài khoản Chủ sân đầu tiên — ĐỔI MẬT KHẨU ngay sau khi đăng nhập lần đầu
--   SĐT: 0900000000   Mật khẩu: CauLong@2026   (bcrypt)
INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, mat_khau_hash, vai_tro)
VALUES ('Chủ sân', '0900000000', crypt('CauLong@2026', gen_salt('bf', 10)), 'chu_san');

COMMIT;
