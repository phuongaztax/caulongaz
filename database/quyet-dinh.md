# Database caulongdb – quyết định thiết kế

- **Cập nhật:** 2026-11-29
- **Căn cứ:** [docs/use-case.md](../docs/use-case.md) (UC01–UC16, QT-01..17)
- **ERD:** [docs/diagrams/erd.puml](../docs/diagrams/erd.puml) ([PNG](../docs/diagrams/erd.png))

## Môi trường local

- PostgreSQL 17 trong Docker, container `caulong-postgres`, **cổng 5433** (5432 đang dùng cho `nhakhoa-postgres`).
- Biến trong `.env` ở thư mục gốc (không commit):

| Biến | Ý nghĩa |
|---|---|
| `POSTGRES_USER` | `caulong` |
| `POSTGRES_PASSWORD` | mật khẩu (sinh ngẫu nhiên khi tạo) |
| `POSTGRES_PORT` | `5433` |
| `DATABASE_URL` | `postgresql://caulong:<mật khẩu>@localhost:5433/caulongdb` |
| `JWT_SECRET` | khóa ký JWT cho API, ≥ 32 ký tự (sinh ngẫu nhiên) |
| `JWT_HET_HAN` | thời hạn token, mặc định `8h` |
| `API_PORT` | cổng API, mặc định `4001` (không cần khai báo) |

- Tài khoản Chủ sân mặc định: SĐT `0900000000`, mật khẩu `CauLong@2026` (bcrypt). **Đổi ngay** khi dùng thật.

## Thứ tự chạy

| File | Chạy trong | Nội dung |
|---|---|---|
| `01_tao_database.sql` | `postgres` | Tạo `caulongdb`, timezone `Asia/Ho_Chi_Minh` |
| `02_schema.sql` | `caulongdb` | ENUM, bảng, ràng buộc, trigger luật nghiệp vụ, hàm định kỳ |
| `03_views_bao_cao.sql` | `caulongdb` | `fn_khung_trong` (UC02), `v_lich_dat_san` (UC05, UC16), `v_doanh_thu_ngay` (UC10) |
| `04_du_lieu_mac_dinh.sql` | `caulongdb` | Cấu hình, 4 sân mẫu, bảng giá mẫu, Chủ sân đầu tiên |
| `90_du_lieu_mau.sql` | `caulongdb` | Tài khoản mẫu: Nhân viên 0900000001, Khách 0900000002 / 0900000003 (mật khẩu `CauLong@2026`) |
| `99_kiem_thu.sql` | `caulongdb` | 36 phép thử luật nghiệp vụ, ROLLBACK cuối file |

Dựng lại từ đầu: `DROP DATABASE caulongdb WITH (FORCE)` rồi chạy lại 01 → 04.

## Use case → bảng / hàm

| UC | Dữ liệu | Thao tác |
|---|---|---|
| UC01 Đăng nhập | `nguoi_dung` | so khớp `mat_khau_hash` (bcrypt) ở ứng dụng; `bi_khoa` = không cho đăng nhập |
| UC13 Đăng ký | `nguoi_dung`, `ma_dat_lai_mat_khau` | INSERT vai trò `khach`; quên mật khẩu: lưu hash mã, dùng 1 lần |
| UC12 Quản lý nhân viên | `nguoi_dung` | INSERT `nhan_vien` với `tao_boi_id` = Chủ sân; khóa bằng `bi_khoa` |
| UC09 Sân, bảng giá, cấu hình | `san`, `bang_gia`, `cau_hinh` | sửa trực tiếp |
| UC02 Xem sân trống | `fn_khung_trong(ngay)` | |
| UC03 Đặt sân | `dat_san` | INSERT; trigger tự tính tiền, cọc, trạng thái |
| UC11 Đặt cọc online | `dat_san.ma_dat`, `tien_coc`, `khach_bao_da_chuyen_luc` | ứng dụng sinh VietQR từ `cau_hinh` + `ma_dat` |
| UC14 Xác nhận cọc | `giao_dich` (`coc`) | INSERT → lượt đặt tự chuyển `da_dat` |
| UC04 Hủy đặt sân | `dat_san` | UPDATE `trang_thai='da_huy'`, `loai_huy`, `huy_boi_id` |
| UC15 Hoàn cọc | `giao_dich` (`hoan_coc`) | INSERT, chỉ Chủ sân |
| UC06 Nhận khách | `dat_san` | UPDATE `trang_thai='dang_choi'`, `nhan_khach_boi_id` |
| UC07 Gia hạn | `gia_han` | INSERT `den_luc` → trigger tính tiền, kéo dài `dat_san.ket_thuc` |
| UC08 Thanh toán | `giao_dich` (`thanh_toan`) | INSERT đúng số còn phải trả → `da_thanh_toan` |
| UC05 / UC16 | `v_lich_dat_san` | lọc theo `khach_id` / ngày, sân |
| UC10 Doanh thu | `v_doanh_thu_ngay` | |

## Quyết định (QĐ)

- **QĐ-01 – Luật nghiệp vụ nằm trong database.** Mọi QT-xx kiểm tra được bằng dữ liệu đều viết thành CHECK / EXCLUDE / trigger. Ứng dụng chỉ kiểm tra **ai** đang đăng nhập; trigger kiểm tra vai trò người thực hiện (`nguoi_tao_id`, `huy_boi_id`, `nguoi_thuc_hien_id`…) nhưng không xác thực phiên đăng nhập.
- **QĐ-02 – Chống trùng giờ bằng `EXCLUDE USING gist`** (`ex_dat_san_khong_trung`), bỏ qua lượt `da_huy`, `khong_den`. Gia hạn cũng đi qua ràng buộc này (QT-07). Ứng dụng bắt lỗi theo **tên ràng buộc** để báo "Khung giờ đã có người đặt".
- **QĐ-03 – Tiền tính trong database.** `fn_tinh_tien_san` cộng từng bước 30 phút theo `bang_gia`. Giá lưu cố định vào `dat_san.tien_san` / `gia_han.so_tien` lúc đặt → đổi bảng giá không ảnh hưởng lượt cũ. Cọc làm tròn đến nghìn đồng.
- **QĐ-04 – Doanh thu theo dòng tiền thực nhận**, ghi nhận theo ngày phát sinh giao dịch: cọc + thanh toán − hoàn cọc. Cọc của lượt "Không đến" giữ lại thành doanh thu (QT-12).
- **QĐ-05 – Chuyển trạng thái có kiểm soát.** `cho_coc → da_dat` chỉ qua giao dịch cọc; `dang_choi → da_thanh_toan` chỉ qua giao dịch thanh toán; `ket_thuc` chỉ tăng qua `gia_han` (kiểm bằng `pg_trigger_depth()`).
- **QĐ-06 – Sổ tiền bất biến.** `giao_dich`, `gia_han` không sửa / xóa; `dat_san` không xóa (dùng trạng thái hủy).
- **QĐ-07 – Việc định kỳ** `fn_huy_qua_han_coc()` (QT-04) và `fn_danh_dau_khong_den()` (QT-12) do ứng dụng / cron gọi mỗi phút. Chưa dùng `pg_cron`.
- **QĐ-08 – Giờ giả lập cho kiểm thử.** Mọi luật dùng `fn_bay_gio()`; kiểm thử đặt `caulong.gio_gia_lap` trong transaction.
- **QĐ-09 – Khách vãng lai** không cần tài khoản: lượt tại quầy lưu `ten_khach`, `sdt_khach`, `khach_id` = NULL. Lượt online bắt buộc có `khach_id`.
- **QĐ-10 – Bảng giá chung cho mọi sân**, phân theo ngày thường / cuối tuần và khung giờ. Chưa có giá riêng từng sân, chưa có ngày lễ (thêm bảng khi cần).
