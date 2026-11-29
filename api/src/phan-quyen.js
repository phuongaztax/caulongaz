// Phân quyền theo vai trò — khớp docs/use-case.md
//   Người dùng ← Khách, Nhân viên;  Nhân viên ← Chủ sân (Chủ sân làm được mọi việc của Nhân viên)

export const VAI_TRO = ['khach', 'nhan_vien', 'chu_san'];

export const NHAN_VAI_TRO = {
  khach: 'Khách',
  nhan_vien: 'Nhân viên',
  chu_san: 'Chủ sân',
};

/** Vai trò → các vai trò mà nó "là" (gồm vai trò được kế thừa) */
const KE_THUA = {
  khach: ['khach'],
  nhan_vien: ['nhan_vien'],
  chu_san: ['chu_san', 'nhan_vien'],
};

const UC_CHUNG = ['UC01'];
const UC_THEO_VAI_TRO = {
  khach: ['UC02', 'UC03', 'UC04', 'UC05', 'UC11', 'UC13'],
  nhan_vien: ['UC02', 'UC03', 'UC04', 'UC06', 'UC07', 'UC08', 'UC14', 'UC16'],
  chu_san: ['UC09', 'UC10', 'UC12', 'UC15'],
};

export function laVaiTro(vaiTroNguoiDung, vaiTroCan) {
  return (KE_THUA[vaiTroNguoiDung] ?? []).includes(vaiTroCan);
}

/** Danh sách use case người dùng được dùng — để frontend ẩn/hiện chức năng */
export function danhSachQuyen(vaiTro) {
  const uc = new Set(UC_CHUNG);
  for (const v of KE_THUA[vaiTro] ?? []) for (const u of UC_THEO_VAI_TRO[v]) uc.add(u);
  return [...uc].sort();
}
