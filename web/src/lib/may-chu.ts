import 'server-only';

/** Địa chỉ Web API (api/). Đổi bằng biến môi trường API_URL. */
export const API_URL = process.env.API_URL ?? 'http://localhost:4001';

/** Cookie httpOnly giữ JWT — JavaScript trên trình duyệt không đọc được */
export const TEN_COOKIE = 'cl_token';
export const THOI_HAN_COOKIE_GIAY = 8 * 60 * 60; // khớp JWT_HET_HAN mặc định của API

/**
 * Header gửi sang API: JSON + IP thật của người dùng (X-Forwarded-For) để
 * giới hạn số lần đăng nhập tính theo từng người, không theo IP của máy chủ Next.
 */
export function headerChuyenTiep(req: Request): Headers {
  const h = new Headers({ Accept: 'application/json', 'Content-Type': 'application/json' });
  const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip');
  if (ip) h.set('X-Forwarded-For', ip);
  return h;
}

export const tuyChonCookie = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: THOI_HAN_COOKIE_GIAY,
};
