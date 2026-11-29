// Đọc và kiểm tra biến môi trường (nạp từ ../.env bằng --env-file-if-exists)

function batBuoc(ten) {
  const v = process.env[ten];
  if (!v) throw new Error(`Thiếu biến môi trường ${ten} (xem database/quyet-dinh.md)`);
  return v;
}

const jwtSecret = batBuoc('JWT_SECRET');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET phải dài ít nhất 32 ký tự');

export const cauHinh = {
  moiTruong: process.env.NODE_ENV ?? 'development',
  // 4000 là API Nha khoa → dự án này mặc định 4001
  cong: Number(process.env.API_PORT ?? 4001),
  databaseUrl: batBuoc('DATABASE_URL'),
  jwtSecret: new TextEncoder().encode(jwtSecret),
  jwtHetHan: process.env.JWT_HET_HAN ?? '8h',
  // Mã quên mật khẩu: chưa có dịch vụ SMS/email → môi trường dev trả mã trong response
  traMaDatLaiTrongResponse: (process.env.NODE_ENV ?? 'development') !== 'production',
};
