# Sân cầu lông AZ

Hệ thống quản lý sân cầu lông: khách đặt sân online và cọc qua VietQR, nhân viên nhận khách – gia hạn – thu tiền tại quầy, chủ sân quản lý sân, bảng giá, nhân viên, hoàn cọc và doanh thu.

| Thành phần | Công nghệ | Cổng |
|---|---|---|
| `web/` | Next.js 16, React 19, Tailwind 4 | 3001 |
| `api/` | Node.js, Express 5, JWT, Swagger | 4001 |
| `database/` | PostgreSQL 17 (Docker) | 5433 |

## Chạy trên máy

Cần Node.js ≥ 22 và Docker.

1. Tạo file `.env` ở thư mục gốc (không commit) với các biến: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT=5433`,
   `DATABASE_URL=postgresql://<user>:<mật khẩu>@localhost:5433/caulongdb`, `JWT_SECRET` (≥ 32 ký tự, ngẫu nhiên). Chi tiết: [database/quyet-dinh.md](database/quyet-dinh.md).
2. Dựng database:
   ```bash
   docker compose up -d
   export MSYS_NO_PATHCONV=1   # chỉ cần trên Git Bash (Windows)
   P="docker exec caulong-postgres psql -U caulong -v ON_ERROR_STOP=1"
   $P -d postgres -f /database/01_tao_database.sql
   for f in 02_schema 03_views_bao_cao 04_du_lieu_mac_dinh 90_du_lieu_mau; do $P -d caulongdb -f /database/$f.sql; done
   ```
3. Chạy API và web:
   ```bash
   cd api && npm install && npm run dev    # http://localhost:4001/api-docs
   cd web && npm install && npm run dev    # http://localhost:3001
   ```

Tài khoản mẫu (mật khẩu `CauLong@2026`, chỉ dùng thử): Chủ sân `0900000000`, Nhân viên `0900000001`, Khách `0900000002`.

## Kiểm thử

```bash
cd api && npm test   # dựng lại caulongdb_test: 36 phép thử SQL + 40 test API
```

Thử giao diện bằng trình duyệt: xem [docs/giao-dien.md](docs/giao-dien.md).

## Tài liệu

- [docs/use-case.md](docs/use-case.md) — tác nhân, use case UC01–UC16, quy tắc QT-01..17 ([sơ đồ](docs/diagrams/use-case.png))
- [docs/api.md](docs/api.md) — use case → endpoint
- [docs/giao-dien.md](docs/giao-dien.md) — trang web theo vai trò
- [database/quyet-dinh.md](database/quyet-dinh.md) — thiết kế database ([ERD](docs/diagrams/erd.png))
- [docs/decisions/](docs/decisions/) — quyết định kiến trúc (ADR)
