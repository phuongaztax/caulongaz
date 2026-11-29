-- =====================================================================
-- 90_du_lieu_mau.sql — Tài khoản mẫu cho từng tác nhân (chạy sau 04)
-- Chạy lại nhiều lần được (ON CONFLICT DO NOTHING).
-- Mật khẩu chung: CauLong@2026 (bcrypt) — CHỈ DÙNG CHO DEV / DEMO.
--
--   Vai trò     SĐT          Email
--   Chủ sân     0900000000   (tạo ở 04_du_lieu_mac_dinh.sql)
--   Nhân viên   0900000001   nhanvien@caulong.local
--   Khách       0900000002   khach1@caulong.local
--   Khách       0900000003   khach2@caulong.local
-- =====================================================================

BEGIN;

UPDATE nguoi_dung SET email = 'chusan@caulong.local'
WHERE so_dien_thoai = '0900000000' AND email IS NULL;

INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, email, mat_khau_hash, vai_tro, tao_boi_id)
SELECT 'Nguyễn Văn Nhân', '0900000001', 'nhanvien@caulong.local',
       crypt('CauLong@2026', gen_salt('bf', 10)), 'nhan_vien', id
FROM nguoi_dung WHERE so_dien_thoai = '0900000000' AND vai_tro = 'chu_san'
ON CONFLICT (so_dien_thoai) DO NOTHING;

INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, email, mat_khau_hash, vai_tro) VALUES
    ('Trần Thị Khách', '0900000002', 'khach1@caulong.local', crypt('CauLong@2026', gen_salt('bf', 10)), 'khach'),
    ('Lê Văn Cầu',     '0900000003', 'khach2@caulong.local', crypt('CauLong@2026', gen_salt('bf', 10)), 'khach')
ON CONFLICT (so_dien_thoai) DO NOTHING;

COMMIT;

SELECT vai_tro, so_dien_thoai, email, ho_ten FROM nguoi_dung ORDER BY id;
