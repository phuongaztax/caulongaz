'use client';

import useSWR, { type SWRConfiguration } from 'swr';

export class LoiGoiApi extends Error {
  constructor(
    public status: number,
    message: string,
    public chiTiet?: { truong: string; loi: string }[],
  ) {
    super(message);
  }
}

/** Gọi Web API qua /api (Next.js gắn token từ cookie). Lỗi → LoiGoiApi với thông báo tiếng Việt. */
export async function goiApi<T = unknown>(
  duong: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(`/api${duong}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !location.pathname.startsWith('/dang-nhap')) {
      location.replace(`/dang-nhap?tiep=${encodeURIComponent(location.pathname + location.search)}`);
    }
    const chiTiet = data.chi_tiet as { truong: string; loi: string }[] | undefined;
    const thongBao = chiTiet?.length ? `${data.loi}: ${chiTiet.map((c) => c.loi).join('; ')}` : data.loi;
    throw new LoiGoiApi(res.status, thongBao ?? `Lỗi ${res.status}`, chiTiet);
  }
  return data as T;
}

/** Đọc dữ liệu bằng SWR. duong = null → chưa tải. */
export function useApi<T>(duong: string | null, cfg?: SWRConfiguration<T>) {
  return useSWR<T, LoiGoiApi>(duong, (d: string) => goiApi<T>(d), { revalidateOnFocus: true, ...cfg });
}
