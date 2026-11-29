// Phiên đăng nhập: POST = đăng nhập (UC01), DELETE = đăng xuất.
// Token chỉ nằm trong cookie httpOnly, không trả về cho JavaScript.
import { NextResponse, type NextRequest } from 'next/server';
import { API_URL, TEN_COOKIE, headerChuyenTiep, tuyChonCookie } from '@/lib/may-chu';

export async function POST(req: NextRequest) {
  const res = await fetch(`${API_URL}/api/auth/dang-nhap`, {
    method: 'POST',
    headers: headerChuyenTiep(req),
    body: await req.text(),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const phanHoi = NextResponse.json({ nguoi_dung: data.nguoi_dung });
  phanHoi.cookies.set(TEN_COOKIE, data.token, tuyChonCookie);
  return phanHoi;
}

export async function DELETE() {
  const phanHoi = NextResponse.json({ thong_bao: 'Đã đăng xuất' });
  phanHoi.cookies.set(TEN_COOKIE, '', { ...tuyChonCookie, maxAge: 0 });
  return phanHoi;
}
