# ADR-001: Database PostgreSQL `caulongdb`

- **Ngày:** 2026-11-29
- **Trạng thái:** Chấp nhận

## Bối cảnh
Hệ thống có luật chống trùng giờ (QT-01, QT-07), tính tiền theo khung giờ (QT-15), luồng tiền cọc / hoàn cọc (QT-04, QT-11). Người dùng yêu cầu dùng PostgreSQL, tên database `caulongdb`.

## Quyết định
- PostgreSQL 17, chạy local bằng Docker (`docker-compose.yml`, container `caulong-postgres`, cổng 5433).
- Luật nghiệp vụ đặt trong database: `EXCLUDE USING gist` chống trùng giờ, trigger cho trạng thái và tiền. Chi tiết: [database/quyet-dinh.md](../../database/quyet-dinh.md).
- Script SQL đánh số trong `database/`, có bộ kiểm thử `99_kiem_thu.sql`.

## Phương án đã cân nhắc
- **Kiểm tra trùng giờ ở ứng dụng:** dễ lọt khi hai người đặt cùng lúc → bỏ.
- **Dùng chung server `nhakhoa-postgres`:** tiết kiệm nhưng hai dự án ràng buộc nhau → bỏ.

## Hệ quả
- Ứng dụng (chưa chọn stack) phải chuyển lỗi database thành thông báo cho người dùng; thông báo trigger đã viết bằng tiếng Việt, có mã QT-xx.
- Bản cloud (Neon, Supabase…) chọn sau; cần extension `btree_gist`, `pgcrypto`.
