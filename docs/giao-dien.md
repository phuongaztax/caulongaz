# Giao diện web (Next.js)

- **Cập nhật:** 2026-11-29
- **Mã nguồn:** `web/` — Next.js 16.4 (App Router, Cache Components, Partial Prefetching), React 19.3, Tailwind 4, SWR
- **Địa chỉ:** http://localhost:3001 (cần Web API chạy ở :4001)
- **Quyết định kiến trúc:** [decisions/ADR-003-giao-dien-nextjs.md](decisions/ADR-003-giao-dien-nextjs.md)

## Trang theo vai trò

Chủ sân thấy mọi trang của Nhân viên. Đăng nhập xong, trang chủ `/` tự chuyển: Khách → `/dat-san`, Nhân viên / Chủ sân → `/lich`.

| Trang | Use case | Vai trò | Nội dung |
|---|---|---|---|
| `/dang-nhap` | UC01 | Mọi người | Đăng nhập bằng SĐT / email; nút điền nhanh tài khoản mẫu |
| `/dang-ky` | UC13 | Khách | Đăng ký, vào thẳng trang đặt sân |
| `/quen-mat-khau` | UC13 | Mọi người | Nhận mã 6 số → đặt mật khẩu mới (dev: hiện mã trên màn hình) |
| `/tai-khoan` | UC13 | Mọi người | Sửa họ tên, email; đổi mật khẩu |
| `/dat-san` | UC02, UC03 | Khách, Nhân viên | Lưới giờ × sân theo ngày; bấm ô bắt đầu rồi ô kết thúc; báo giá, tiền cọc. Nhân viên nhập tên + SĐT khách vãng lai |
| `/lich-su` | UC05, UC11, UC04 | Khách | Danh sách lượt đặt; chi tiết có mã **VietQR**, nút “Tôi đã chuyển khoản”, hủy (hiện hạn hủy) |
| `/lich` | UC16, UC14, UC06, UC07, UC08, UC04 | Nhân viên | Lịch theo ngày, lọc sân / trạng thái, tìm mã / SĐT / tên. Chi tiết: xác nhận cọc, nhận khách, không đến, gia hạn, thu tiền, hủy lượt tại quầy |
| `/hoan-coc` | UC15 | Chủ sân | Lượt cần hoàn cọc, tổng tiền cần hoàn |
| `/doanh-thu` | UC10 | Chủ sân | Tổng cọc / thanh toán / hoàn / doanh thu; theo ngày, theo sân |
| `/quan-ly` | UC09 | Chủ sân | Tab Sân (thêm, tạm ngưng, ghi chú) · Bảng giá (thêm, kết thúc, xóa) · Cấu hình (giờ, cọc, tài khoản VietQR) |
| `/nhan-vien` | UC12 | Chủ sân | Thêm nhân viên, khóa / mở khóa, đặt lại mật khẩu |

Thao tác trên một lượt đặt (`src/components/chi-tiet-dat-san.tsx`) hiện theo **vai trò + trạng thái**:

| Trạng thái | Khách | Nhân viên | Chủ sân (thêm) |
|---|---|---|---|
| Chờ cọc | VietQR, báo đã chuyển, hủy | Xác nhận cọc | Hủy do sự cố |
| Đã đặt | Hủy (trước hạn) | Nhận khách, không đến, hủy (lượt tại quầy) | Hủy do sự cố |
| Đang chơi | — | Gia hạn, thu tiền | — |
| Đã hủy (còn cọc) | — | — | Hoàn cọc |

## Luồng dữ liệu

```
Trình duyệt ──/api/*──▶ Next.js route handler ──Bearer JWT──▶ Web API :4001 ──▶ PostgreSQL
              cookie httpOnly cl_token          (đọc từ cookie)
```

- `src/app/api/phien` — đăng nhập / đăng xuất / đăng ký: nhận token từ API, cất vào cookie httpOnly (JS không đọc được).
- `src/app/api/[...duongDan]` — chuyển tiếp mọi `/api/*` khác sang API, gắn `Authorization`; API trả 401 → xóa cookie.
- `src/proxy.ts` — chưa có cookie → về `/dang-nhap?tiep=…`. Quyền thật do API kiểm tra.
- Trang: server component mỏng + client component dùng SWR (`src/lib/goi-api.ts`). Không đọc cookie trong server component.

## Chạy

```bash
docker compose up -d                 # PostgreSQL
cd api && npm run dev                # API :4001
cd web && npm install && npm run dev # Web :3001
```

Biến môi trường (không bắt buộc): `API_URL` (mặc định `http://localhost:4001`).

## Kiểm tra

```bash
cd web
npx eslint src && npx tsc --noEmit && npm run build
```

**Thử giao diện bằng trình duyệt** (`web/scripts/thu-giao-dien.mjs`, 24 bước: đủ luồng 3 vai trò + màn hình điện thoại 390px không tràn ngang; ghi lỗi console, HTTP ≥ 500; chụp ảnh từng bước). Chạy trên **caulongdb_test**, không đụng dữ liệu thật:

```bash
cd api && npm run db:test                                   # dựng lại caulongdb_test
# API test :4101 → caulongdb_test (đổi tên DB trong tiến trình, không lộ mật khẩu)
API_PORT=4101 node --env-file-if-exists=../.env --input-type=module \
  -e "process.env.DATABASE_URL=process.env.DATABASE_URL.replace(/\/caulongdb(\?|$)/,'/caulongdb_test\$1');await import('./src/server.js')" &
cd ../web && npm run build && API_URL=http://localhost:4101 npx next start -p 3101 &
# playwright-core cài ở thư mục tạm, dùng Edge có sẵn trên máy
mkdir -p /tmp/e2e && cd /tmp/e2e && npm i playwright-core@1 && cp <repo>/web/scripts/thu-giao-dien.mjs . && node thu-giao-dien.mjs
```

Kết quả lần chạy 2026-11-29: **24/24 đạt**, không lỗi console, không HTTP ≥ 500.
