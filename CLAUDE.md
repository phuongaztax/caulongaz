# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong dự án này.

> Đặc tả nằm ở `docs/use-case.md` (UC01–UC16, QT-01..17). Mục còn `TODO` → **hỏi lại** thay vì tự đoán.
> Quy tắc có nguồn **TT** trong use-case.md là giả định theo thị trường, chưa được người dùng xác nhận từng con số.

## Tổng quan dự án

- **Tên:** Buoi6_caulong
- **Loại:** Web – hệ thống quản lý sân cầu lông
- **Mục tiêu:** TODO
- **Người dùng chính:** Khách, Nhân viên, Chủ sân (đều đăng nhập; Chủ sân kế thừa quyền Nhân viên)
- **Use case:** `docs/use-case.md` (UC01–UC16, quy tắc QT-xx, trạng thái lượt đặt, sơ đồ `docs/diagrams/use-case.puml`)
- **Đặc tả chi tiết:** TODO – đặt trong `docs/specs/`
- **Danh sách yêu cầu:** `docs/yeu-cau.md`

### Skill dự án (`.claude/skills/`)
- `/cap-nhat-docs`: ghi hoặc cập nhật yêu cầu mới vào `docs/` và CLAUDE.md **trước khi code**

## Tech stack

- **Frontend:** Next.js 16.4 (App Router, **Cache Components + Partial Prefetching bật**), React 19.3, Tailwind 4, SWR
  trong `web/`, **cổng 3001**. Đọc `web/AGENTS.md` + `web/node_modules/next/dist/docs/` trước khi viết code Next.
  Token trong cookie httpOnly; trình duyệt gọi `/api/*` → route handler gắn Bearer → API (`API_URL`, mặc định :4001).
  Trang + vai trò: `docs/giao-dien.md`. Quyết định: `docs/decisions/ADR-003-giao-dien-nextjs.md`
- **Backend:** Node.js ≥ 22, Express 5 (JavaScript ESM) trong `api/`, **cổng 4001** (4000 là API Nha khoa; đổi bằng `API_PORT`).
  JWT Bearer (`jose`), bcrypt (`bcryptjs`), zod, Swagger tại http://localhost:4001/api-docs.
  Phân quyền: `xacThuc` + `choPhep(...vaiTro)` trong `api/src/xac-thuc.js` — Chủ sân kế thừa Nhân viên (`api/src/phan-quyen.js`).
  **Đủ 16 use case** (API) — bảng UC → endpoint: `docs/api.md`. Quyết định: `docs/decisions/ADR-002-web-api-nodejs.md`.
  Việc định kỳ QT-04 / QT-12 chạy mỗi phút trong `server.js` (`src/viec-dinh-ky.js`).
- **Package manager:** npm
- **Database:** PostgreSQL 17 – database `caulongdb`, Docker container `caulong-postgres`, **cổng 5433**
  (5432 là của dự án Nha khoa). Kết nối qua `DATABASE_URL` trong `.env`.
  Luật nghiệp vụ QT-xx nằm trong DB (trigger, EXCLUDE) — đọc `database/quyet-dinh.md` trước khi đổi schema.
  Xem DB trong VS Code: SQLTools, kết nối "Cầu lông (Docker local)" (`.vscode/settings.json`, hỏi mật khẩu = `POSTGRES_PASSWORD` trong `.env`);
  truy vấn mẫu `database/xem-nhanh.sql`.
  ERD: `docs/diagrams/erd.puml`. Quyết định: `docs/decisions/ADR-001-database-postgresql.md`
- **Hosting / Deploy:** TODO

## Cấu trúc thư mục

```
.
├── CLAUDE.md            # File này – hướng dẫn cho Claude
├── .claude/
│   ├── settings.json    # Cấu hình dùng chung (permissions, hooks) – commit
│   ├── commands/        # Slash command riêng của dự án (*.md)
│   ├── agents/          # Subagent riêng của dự án (*.md)
│   ├── skills/          # Skill riêng của dự án (<tên>/SKILL.md)
│   ├── hooks/           # Script được gọi từ hooks trong settings.json
│   └── rules/           # Quy tắc chi tiết, import vào CLAUDE.md khi cần
├── docs/
│   ├── use-case.md      # Danh sách use case + câu hỏi mở
│   ├── api.md           # Use case → endpoint, luồng điển hình
│   ├── giao-dien.md     # Trang web theo vai trò, luồng dữ liệu, cách thử giao diện
│   ├── yeu-cau.md       # Danh sách yêu cầu (YC-xxx)
│   ├── diagrams/        # Sơ đồ PlantUML (.puml) + ảnh xuất (.png/.svg)
│   ├── specs/           # Đặc tả tính năng
│   └── decisions/       # Ghi chép quyết định kiến trúc (ADR)
├── api/                 # Web API Express
│   ├── src/app.js       # ghép middleware, route, Swagger (server.js chỉ listen)
│   ├── src/xac-thuc.js  # JWT, xacThuc, choPhep
│   ├── src/phan-quyen.js# vai trò, kế thừa, vai trò → UC
│   ├── src/loi.js       # LoiApi + chuyển lỗi PostgreSQL → JSON { loi, chi_tiet }
│   ├── src/schema.js    # zod
│   ├── src/openapi*.js  # tài liệu Swagger (cập nhật khi thêm route; openapi-nghiep-vu.js cho sân/đặt sân)
│   ├── src/viec-dinh-ky.js # hủy quá hạn cọc, đánh dấu không đến
│   ├── src/routes/      # auth (UC01, UC13), nhan-vien (UC12), san (UC02, UC09),
│   │                    # dat-san (UC03–08, UC11, UC14–16), doanh-thu (UC10)
│   ├── scripts/tao-db-test.mjs # dựng lại caulongdb_test + chạy 99_kiem_thu.sql
│   └── tests/           # node:test + supertest trên caulongdb_test, giờ giả lập datGioGiaLap()
├── web/                 # Giao diện Next.js
│   ├── src/proxy.ts     # chưa có cookie → /dang-nhap (Next 16: middleware đổi tên thành proxy)
│   ├── src/app/api/     # phien (đăng nhập/xuất/ký → cookie), [...duongDan] (chuyển tiếp sang API)
│   ├── src/app/(xac-thuc)/  # dang-nhap, dang-ky, quen-mat-khau
│   ├── src/app/(ung-dung)/  # dat-san, lich-su, lich, hoan-coc, doanh-thu, quan-ly, nhan-vien, tai-khoan
│   ├── src/components/  # ui.tsx, khung-ung-dung.tsx (menu theo vai trò), chi-tiet-dat-san.tsx (thao tác theo vai trò + trạng thái)
│   ├── src/lib/         # goi-api.ts (goiApi, useApi), kieu.ts, dinh-dang.ts, may-chu.ts (server-only)
│   └── scripts/thu-giao-dien.mjs # thử giao diện bằng Edge (playwright-core ở thư mục tạm)
├── database/            # SQL đánh số (01 → 04, 90 tài khoản mẫu, 99 kiểm thử) + quyet-dinh.md
└── docker-compose.yml   # PostgreSQL local (caulong-postgres:5433)
```

## Lệnh thường dùng

```bash
# Xuất sơ đồ PlantUML (luôn có -charset UTF-8, nếu không tiếng Việt bị lỗi font):
java -jar ~/.vscode/extensions/jebbs.plantuml-2.18.1/plantuml.jar -charset UTF-8 -tpng docs/diagrams/*.puml
java -jar ~/.vscode/extensions/jebbs.plantuml-2.18.1/plantuml.jar -charset UTF-8 -tsvg docs/diagrams/*.puml

# Database (Git Bash cần MSYS_NO_PATHCONV=1 để không đổi đường dẫn /database)
docker compose up -d                                   # khởi động PostgreSQL
export MSYS_NO_PATHCONV=1; P="docker exec caulong-postgres psql -U caulong -v ON_ERROR_STOP=1"
$P -d postgres  -f /database/01_tao_database.sql      # chỉ lần đầu
$P -d caulongdb -f /database/02_schema.sql            # rồi 03_views_bao_cao, 04_du_lieu_mac_dinh
$P -d caulongdb -f /database/90_du_lieu_mau.sql       # tài khoản mẫu các vai trò (mật khẩu CauLong@2026)
$P -d caulongdb -f /database/99_kiem_thu.sql          # kiểm thử luật (ROLLBACK, phải in "TẤT CẢ PHÉP THỬ ĐẠT")

# API (chạy trong api/, đọc biến từ ../.env: DATABASE_URL, JWT_SECRET, JWT_HET_HAN, API_PORT)
cd api && npm install
npm run dev        # http://localhost:4001 — Swagger /api-docs
npm test           # dựng lại caulongdb_test (không đụng caulongdb) → 36 phép thử SQL + 40 test API

# Web (chạy trong web/, cần API đang chạy)
cd web && npm install
npm run dev        # http://localhost:3001
npx eslint src && npx tsc --noEmit && npm run build   # kiểm tra trước khi báo xong
# Thử giao diện bằng trình duyệt trên caulongdb_test: xem docs/giao-dien.md mục "Kiểm tra"
```

## Kiến trúc chính

```
Trình duyệt ─▶ web (Next :3001) ─cookie→Bearer─▶ api (Express :4001) ─▶ PostgreSQL caulongdb (:5433)
```

- **Luật nghiệp vụ ở DB** (trigger, EXCLUDE): trùng giờ, tiền, trạng thái, quyền hủy… API chỉ xác định *ai* làm và *số tiền*; web chỉ ẩn / hiện nút.
- **Quyền:** API kiểm tra ở mọi request (`choPhep`); web dùng `/api/auth/toi` để vẽ menu, `proxy.ts` chỉ chặn khi chưa đăng nhập.
- **Thời gian:** DB dùng `fn_bay_gio()` (test giả lập được); hiển thị luôn theo `Asia/Ho_Chi_Minh`.

## Quy ước code

- Tên file, biến, cột, route, thông báo lỗi: **tiếng Việt không dấu** (route kebab-case `/api/nhan-vien`,
  biến camelCase `nguoiDung`, cột DB snake_case `ho_ten`). Thông báo cho người dùng: tiếng Việt có dấu.
- Route mới: kiểm tra quyền bằng `xacThuc` + `choPhep`, validate body bằng zod, thêm vào `openapi.js` và test.
- Luật nghiệp vụ để trong DB; API không lặp lại kiểm tra mà để `xuLyLoi` chuyển lỗi trigger thành 400.
- Không commit file bí mật (`.env`, khóa API…).

## Quy trình làm việc

1. Có yêu cầu mới hoặc thay đổi yêu cầu → chạy `/cap-nhat-docs` trước.
1. Đọc spec trong `docs/specs/` trước khi code một tính năng.
2. Quyết định kiến trúc quan trọng → ghi vào `docs/decisions/`.
3. Chạy test/lint trước khi báo hoàn thành.

## Ghi chú thêm

- TODO
