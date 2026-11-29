import pg from 'pg';
import { cauHinh } from './cau-hinh.js';

// bigint (id) → number; an toàn vì id không vượt 2^53
pg.types.setTypeParser(20, (v) => Number(v));
// numeric (tiền VNĐ, không có phần lẻ) → number
pg.types.setTypeParser(1700, (v) => Number(v));
// date → giữ chuỗi 'YYYY-MM-DD' (tránh lệch ngày do đổi sang Date UTC)
pg.types.setTypeParser(1082, (v) => v);

const laTest = cauHinh.moiTruong === 'test';

// Môi trường test: 1 kết nối duy nhất, không đóng khi rảnh → datGioGiaLap() áp dụng cho mọi truy vấn
export const pool = new pg.Pool({
  connectionString: cauHinh.databaseUrl,
  max: laTest ? 1 : 10,
  idleTimeoutMillis: laTest ? 0 : 10_000,
});

// Kết nối rảnh bị PostgreSQL cắt (khởi động lại DB, DROP ... WITH (FORCE)…): chỉ ghi log.
// Không bắt sự kiện này thì cả tiến trình API bị sập; pool tự bỏ kết nối hỏng và mở kết nối mới.
pool.on('error', (e) => console.error('[db] kết nối rảnh bị lỗi:', e.message));

export async function truyVan(sql, thamSo = []) {
  const kq = await pool.query(sql, thamSo);
  return kq.rows;
}

export async function motDong(sql, thamSo = []) {
  const rows = await truyVan(sql, thamSo);
  return rows[0] ?? null;
}

/** Chạy fn(client) trong 1 transaction */
export async function giaoTac(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const kq = await fn(client);
    await client.query('COMMIT');
    return kq;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

// ---------- CHỈ DÙNG KHI TEST: giờ giả lập cho fn_bay_gio() ----------
// pg-pool hủy kết nối khi truy vấn lỗi → kết nối mới phải được đặt lại giờ giả lập.
let gioGiaLap = '';
const SQL_DAT_GIO = "SELECT set_config('caulong.gio_gia_lap', $1, false)";
if (laTest) pool.on('connect', (client) => client.query(SQL_DAT_GIO, [gioGiaLap]).catch(() => {}));

export async function datGioGiaLap(thoiDiem) {
  if (!laTest) throw new Error('datGioGiaLap chỉ dùng khi NODE_ENV=test');
  gioGiaLap = thoiDiem ?? '';
  await pool.query(SQL_DAT_GIO, [gioGiaLap]);
}
