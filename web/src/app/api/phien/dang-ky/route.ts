// UC13 — Khách đăng ký, đăng nhập luôn (đặt cookie)
import { NextResponse, type NextRequest } from 'next/server';
import { API_URL, TEN_COOKIE, headerChuyenTiep, tuyChonCookie } from '@/lib/may-chu';

export async function POST(req: NextRequest) {
  const res = await fetch(`${API_URL}/api/auth/dang-ky`, {
    method: 'POST',
    headers: headerChuyenTiep(req),
    body: await req.text(),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const phanHoi = NextResponse.json({ nguoi_dung: data.nguoi_dung }, { status: 201 });
  phanHoi.cookies.set(TEN_COOKIE, data.token, tuyChonCookie);
  return phanHoi;
}
