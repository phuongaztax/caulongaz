# ADR-003: Giao diện web Next.js

- **Ngày:** 2026-11-29
- **Trạng thái:** Chấp nhận

## Bối cảnh
Người dùng yêu cầu giao diện web hoàn chỉnh bằng Next.js cho cả 16 use case, dùng Web API đã có (ADR-002).

## Quyết định
- **Next.js 16.4** tạo bằng `create-next-app` (TypeScript, Tailwind 4, App Router, `src/`), giữ mặc định **Cache Components + Partial Prefetching**. Thư mục `web/`, cổng **3001** (3000 dành cho dự án khác).
- **Backend-for-frontend:** token JWT cất trong cookie **httpOnly** `cl_token` (SameSite=Lax, Secure khi production). Trình duyệt chỉ gọi `/api/*` cùng origin; route handler gắn `Authorization: Bearer` rồi chuyển sang API. Không cần CORS, JS không chạm token.
- `/api/auth/dang-nhap` và `/api/auth/dang-ky` bị chặn ở route chuyển tiếp — phải đi qua `/api/phien` để token không lộ ra JS.
- Next chuyển `X-Forwarded-For` của người dùng; API bật `trust proxy = loopback` → giới hạn đăng nhập tính theo IP người dùng, không theo IP máy chủ Next.
- **Trang = server component mỏng + client component** tải dữ liệu bằng SWR. Không đọc cookie trong server component → không vướng ràng buộc Suspense / instant navigation của Cache Components; route `/[...]` đều prerender được phần khung. Component dùng `useSearchParams` nằm trong `<Suspense>`.
- `proxy.ts` (tên mới của middleware ở Next 16) chỉ kiểm tra lạc quan có cookie hay không.
- Không thêm thư viện UI: component tự viết trong `src/components/ui.tsx`, font Be Vietnam Pro (có subset tiếng Việt).

## Phương án đã cân nhắc
- **Server Actions + đọc session trong server component:** phải bọc Suspense từng chỗ đọc cookie, phức tạp hơn khi API đã là nguồn dữ liệu duy nhất → chưa dùng.
- **Lưu token ở localStorage:** lộ trước XSS → bỏ.
- **Thư viện UI (shadcn…):** thêm phụ thuộc cho số màn hình ít → chưa cần.

## Hệ quả
- Mỗi request dữ liệu đi qua 2 chặng (Next → API) — chấp nhận được khi chạy cùng máy.
- Cookie 8 giờ khớp hạn JWT mặc định; đổi `JWT_HET_HAN` thì đổi `THOI_HAN_COOKIE_GIAY` trong `src/lib/may-chu.ts`.
- Phát hiện khi kiểm thử: API phải bắt `pool.on('error')` — nếu không, PostgreSQL cắt kết nối rảnh làm sập cả tiến trình API (đã sửa trong `api/src/db.js`).
