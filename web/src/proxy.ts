// Kiểm tra nhanh (optimistic): chưa có cookie phiên → về trang đăng nhập.
// Quyền thật sự do Web API kiểm tra ở mọi request.
import { NextResponse, type NextRequest } from 'next/server';

const TEN_COOKIE = 'cl_token';
const TRANG_CONG_KHAI = ['/dang-nhap', '/dang-ky', '/quen-mat-khau'];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const daDangNhap = Boolean(req.cookies.get(TEN_COOKIE)?.value);
  const congKhai = TRANG_CONG_KHAI.includes(pathname);

  if (!daDangNhap && !congKhai) {
    const url = new URL('/dang-nhap', req.url);
    if (pathname !== '/') url.searchParams.set('tiep', pathname + search);
    return NextResponse.redirect(url);
  }
  if (daDangNhap && congKhai) return NextResponse.redirect(new URL('/', req.url));
  return NextResponse.next();
}

export const config = {
  // Bỏ qua API (tự trả 401), file tĩnh của Next và ảnh
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg)$).*)'],
};
