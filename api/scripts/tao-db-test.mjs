// Dựng lại database caulongdb_test từ các file SQL trong ../database rồi chạy 99_kiem_thu.sql.
// Chạy tự động trước `npm test`. Không đụng tới caulongdb.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { urlDbTest } from './tao-db-test-url.mjs';

const THU_MUC_SQL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../database');
const FILE_SQL = ['02_schema.sql', '03_views_bao_cao.sql', '04_du_lieu_mac_dinh.sql', '90_du_lieu_mau.sql', '99_kiem_thu.sql'];

async function chay(url, fn) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

const urlTest = urlDbTest();
const urlQuanTri = Object.assign(new URL(urlTest), { pathname: '/postgres' }).toString();

await chay(urlQuanTri, async (c) => {
  await c.query('DROP DATABASE IF EXISTS caulongdb_test WITH (FORCE)');
  await c.query("CREATE DATABASE caulongdb_test WITH ENCODING 'UTF8' TEMPLATE template0");
  await c.query("ALTER DATABASE caulongdb_test SET timezone TO 'Asia/Ho_Chi_Minh'");
});

await chay(urlTest, async (c) => {
  let soPhepThu = 0;
  c.on('notice', (n) => {
    if (n.message.startsWith('ĐẠT')) soPhepThu++;
  });
  for (const f of FILE_SQL) {
    await c.query(await readFile(path.join(THU_MUC_SQL, f), 'utf8'));
  }
  console.log(`caulongdb_test: đã dựng lại; 99_kiem_thu.sql đạt ${soPhepThu} phép thử`);
});
