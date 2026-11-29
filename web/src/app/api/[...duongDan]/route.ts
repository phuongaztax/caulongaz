// Chuyển tiếp /api/* của trình duyệt sang Web API, gắn token từ cookie httpOnly.
// (Backend-for-frontend: trình duyệt không bao giờ thấy JWT.)
import { NextResponse, type NextRequest } from 'next/server';
import { API_URL, TEN_COOKIE, headerChuyenTiep, tuyChonCookie } from '@/lib/may-chu';

// Các API trả token phải đi qua /api/phien để token được cất vào cookie
const CHAN = new Set(['auth/dang-nhap', 'auth/dang-ky']);

async function chuyenTiep(req: NextRequest, ctx: RouteContext<'/api/[...duongDan]'>) {
  const { duongDan } = await ctx.params;
  const duong = duongDan.join('/');
  if (CHAN.has(duong)) return NextResponse.json({ loi: 'Dùng /api/phien' }, { status: 404 });

  const token = req.cookies.get(TEN_COOKIE)?.value;
  const headers = headerChuyenTiep(req);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const coBody = !['GET', 'HEAD'].includes(req.method);
  if (!coBody) headers.delete('Content-Type');

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/${duong}${req.nextUrl.search}`, {
      method: req.method,
      headers,
      body: coBody ? await req.text() : undefined,
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ loi: 'Không kết nối được máy chủ API (cổng 4001)' }, { status: 502 });
  }

  const phanHoi = new NextResponse(res.status === 204 ? null : await res.text(), {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') ?? 'application/json' },
  });
  // Token hết hạn / không hợp lệ → xóa cookie để proxy.ts đưa về trang đăng nhập
  if (res.status === 401 && token) phanHoi.cookies.set(TEN_COOKIE, '', { ...tuyChonCookie, maxAge: 0 });
  return phanHoi;
}

export { chuyenTiep as GET, chuyenTiep as POST, chuyenTiep as PATCH, chuyenTiep as PUT, chuyenTiep as DELETE };
