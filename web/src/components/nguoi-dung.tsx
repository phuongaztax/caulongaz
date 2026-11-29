'use client';

import { useApi } from '@/lib/goi-api';
import type { HoSo, VaiTro } from '@/lib/kieu';

/** Người đang đăng nhập (GET /api/auth/toi), dùng chung cache SWR cho mọi component */
export function useNguoiDung() {
  const { data, error, isLoading, mutate } = useApi<HoSo>('/auth/toi', { revalidateOnFocus: false });
  return { nguoiDung: data, loi: error, dangTai: isLoading, taiLai: mutate };
}

/** Kế thừa: Chủ sân làm được mọi việc của Nhân viên */
export function laVaiTro(vaiTro: VaiTro | undefined, can: VaiTro) {
  if (!vaiTro) return false;
  return vaiTro === can || (vaiTro === 'chu_san' && can === 'nhan_vien');
}
