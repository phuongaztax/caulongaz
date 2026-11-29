# Web API – use case → endpoint

- **Cập nhật:** 2026-11-29
- **Swagger:** http://localhost:4001/api-docs (chạy `cd api && npm run dev`)
- **Xác thực:** `Authorization: Bearer <token>` lấy từ `POST /api/auth/dang-nhap`
- **Lỗi:** JSON `{ "loi": "...", "chi_tiet"?: [...] }` — 400 dữ liệu / vi phạm QT-xx, 401 chưa đăng nhập, 403 không đủ quyền, 404 không có, 409 trùng

Chủ sân kế thừa mọi quyền của Nhân viên.

| UC | Endpoint | Vai trò |
|---|---|---|
| UC01 Đăng nhập | `POST /api/auth/dang-nhap` · `GET /api/auth/toi` (hồ sơ + danh sách quyền) | Mọi người |
| UC13 Đăng ký | `POST /api/auth/dang-ky` · `PATCH /api/auth/toi` · `POST /api/auth/doi-mat-khau` · `POST /api/auth/quen-mat-khau` · `POST /api/auth/dat-lai-mat-khau` | Khách (đổi / quên mật khẩu: mọi người) |
| UC12 Quản lý nhân viên | `GET/POST /api/nhan-vien` · `PATCH /api/nhan-vien/{id}` | Chủ sân |
| UC09 Sân, bảng giá, cấu hình | `GET/POST /api/san` · `PATCH /api/san/{id}` · `GET/POST /api/bang-gia` · `PATCH/DELETE /api/bang-gia/{id}` · `GET/PATCH /api/cau-hinh` | Xem: mọi người · Sửa: Chủ sân |
| UC02 Xem sân trống | `GET /api/san-trong?ngay=` · `GET /api/dat-san/bao-gia` | Khách, Nhân viên |
| UC03 Đặt sân | `POST /api/dat-san` (Khách → online; Nhân viên → tại quầy) | Khách, Nhân viên |
| UC11 Đặt cọc online | `GET /api/dat-san/{id}/coc` (VietQR) · `POST /api/dat-san/{id}/bao-da-chuyen` | Khách |
| UC14 Xác nhận cọc | `POST /api/dat-san/{id}/xac-nhan-coc` | Nhân viên |
| UC16 Xem lịch đặt sân | `GET /api/dat-san?ngay=&san_id=&trang_thai=&tim=` · `GET /api/dat-san/{id}` | Nhân viên |
| UC05 Lịch sử đặt sân | `GET /api/dat-san/cua-toi` · `GET /api/dat-san/{id}` (chỉ lượt của mình) | Khách |
| UC04 Hủy đặt sân | `POST /api/dat-san/{id}/huy` (`su_co: true` = Chủ sân hủy do sự cố) | Khách, Nhân viên, Chủ sân |
| UC06 Nhận khách | `POST /api/dat-san/{id}/nhan-khach` · `POST /api/dat-san/{id}/khong-den` | Nhân viên |
| UC07 Gia hạn | `POST /api/dat-san/{id}/gia-han` | Nhân viên |
| UC08 Thanh toán | `POST /api/dat-san/{id}/thanh-toan` (server tự tính số tiền) | Nhân viên |
| UC15 Hoàn cọc | `GET /api/dat-san/can-hoan-coc` · `POST /api/dat-san/{id}/hoan-coc` | Chủ sân |
| UC10 Doanh thu | `GET /api/doanh-thu?tu_ngay=&den_ngay=` | Chủ sân |
| QT-04, QT-12 | Server tự chạy mỗi phút · `POST /api/he-thong/viec-dinh-ky` để chạy tay | Chủ sân |

## Luồng điển hình

**Khách đặt online:** `GET /san-trong` → `POST /dat-san` (nhận `thanh_toan_coc.qr_url`) → chuyển khoản đúng nội dung `ma_dat` → `POST /dat-san/{id}/bao-da-chuyen` → Nhân viên `POST /dat-san/{id}/xac-nhan-coc` → đến sân: `nhan-khach` → (`gia-han`) → `thanh-toan`.

**Khách vãng lai tại quầy:** Nhân viên `POST /dat-san` với `ten_khach`, `sdt_khach` (không cọc) → `nhan-khach` → `thanh-toan`.

## Kiểm thử

`cd api && npm test` — dựng lại `caulongdb_test`, chạy `database/99_kiem_thu.sql` (36 phép thử SQL) rồi 40 test API. Test dùng giờ giả lập (`datGioGiaLap`) nên chạy giờ nào cũng cho cùng kết quả, không đụng `caulongdb`.
