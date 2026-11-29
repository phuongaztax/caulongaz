-- =====================================================================
-- 01_tao_database.sql — Tạo database caulongdb
-- Chạy khi kết nối vào database "postgres" (không chạy trong caulongdb).
-- =====================================================================

CREATE DATABASE caulongdb
    WITH ENCODING = 'UTF8'
         TEMPLATE = template0;

COMMENT ON DATABASE caulongdb IS
    'Hệ thống quản lý sân cầu lông — xem docs/use-case.md và database/quyet-dinh.md';

ALTER DATABASE caulongdb SET timezone TO 'Asia/Ho_Chi_Minh';
