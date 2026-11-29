// Import ĐẦU TIÊN trong mọi file test: chuyển sang môi trường test + database caulongdb_test
// (dựng lại bởi scripts/tao-db-test.mjs trước mỗi lần `npm test`).
import { urlDbTest } from '../scripts/tao-db-test-url.mjs';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = urlDbTest();

export const MAT_KHAU_MAU = 'CauLong@2026';
export const TAI_KHOAN = {
  chu_san: '0900000000',
  nhan_vien: '0900000001',
  khach: '0900000002',
  khach2: '0900000003',
};
