# ADR-002: Web API Node.js — xác thực và phân quyền

- **Ngày:** 2026-11-29
- **Trạng thái:** Chấp nhận

## Bối cảnh
Người dùng yêu cầu Web API bằng Node.js cho xác thực, phân quyền, có Swagger và tài khoản mẫu cho từng tác nhân (UC01, UC12, UC13).

## Quyết định
- **Express 5**, JavaScript ESM, Node ≥ 22. Mã trong `api/`, chạy cổng **4001** (4000 là API Nha khoa).
- **Xác thực:** JWT HS256 (`jose`), gửi qua header `Authorization: Bearer`. Hết hạn theo `JWT_HET_HAN` (mặc định 8h). Mật khẩu băm **bcrypt** (`bcryptjs`, tương thích hash `crypt(..., gen_salt('bf'))` của pgcrypto).
- **Mỗi request đọc lại người dùng từ DB** → khóa tài khoản có hiệu lực ngay, token cũ bị chặn.
- **Phân quyền:** middleware `choPhep(...vaiTro)` có kế thừa: Chủ sân ⊃ Nhân viên. `/api/auth/toi` trả danh sách use case (`quyen`) để frontend ẩn / hiện chức năng.
- **Kiểm tra đầu vào:** zod. Lỗi PostgreSQL (trigger, unique, check) được chuyển thành JSON `{ loi, chi_tiet? }`.
- **Swagger:** OpenAPI 3.1 viết tay trong `api/src/openapi.js`, giao diện tại `/api-docs`.
- **Quên mật khẩu:** mã 6 số, băm SHA-256, hết hạn 15 phút, dùng 1 lần. Chưa có SMS / email → ngoài production trả mã trong trường `ma_dev`.
- **Chống dò mật khẩu:** giới hạn 20 lần / 15 phút / IP cho đăng nhập, đăng ký, quên / đặt lại / đổi mật khẩu.

- **Nghiệp vụ (cập nhật 2026-11-29):** đủ 16 use case. Route chỉ xác định *ai* làm và *số tiền* (server tự tính, không nhận từ client); luật QT-xx do trigger trong DB kiểm tra. Vai trò quyết định kênh đặt: Khách → online, Nhân viên / Chủ sân → tại quầy.
- **Việc định kỳ** (QT-04, QT-12) chạy bằng `setInterval` mỗi phút trong tiến trình API.
- **Kiểm thử:** database riêng `caulongdb_test` dựng lại mỗi lần `npm test`; giờ giả lập qua `fn_bay_gio()` (pool 1 kết nối, đặt lại khi kết nối mới).

## Phương án đã cân nhắc
- **NestJS + TypeScript** (như dự án Nha khoa): mạnh nhưng nặng cho phạm vi hiện tại → để sau nếu API lớn.
- **Cookie httpOnly:** an toàn hơn trước XSS khi có frontend web, nhưng khó thử trên Swagger → chọn Bearer; xem xét lại khi chọn frontend.
- **Refresh token:** cần thêm bảng lưu phiên → chưa làm.

## Hệ quả
- Đổi mật khẩu **không** vô hiệu token cũ (chỉ khóa tài khoản mới chặn ngay). Cần thêm cơ chế (vd. `token_version`) nếu yêu cầu.
- Rate limit và việc định kỳ chạy trong tiến trình: chạy nhiều tiến trình API thì việc định kỳ chạy lặp (vô hại vì hàm DB idempotent) và rate limit không dùng chung.
- Mã VietQR dùng dịch vụ ảnh công khai `img.vietqr.io`; xác nhận cọc vẫn thủ công (UC14) cho tới khi tích hợp cổng thanh toán / webhook ngân hàng.
