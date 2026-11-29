// Tài liệu OpenAPI: sân, bảng giá, cấu hình, đặt sân, doanh thu (UC02–UC11, UC14–UC16)
// Được ghép vào openapi.js.

const ref = (ten) => ({ $ref: `#/components/schemas/${ten}` });
const mang = (ten) => ({ type: 'array', items: ref(ten) });
const traVe = (schema, moTa = 'OK') => ({ description: moTa, content: { 'application/json': { schema } } });
const loi = (moTa) => traVe(ref('Loi'), moTa);
const body = (ten, viDu, required = true) => ({
  required,
  content: { 'application/json': { schema: ref(ten), ...(viDu && { example: viDu }) } },
});
const canDangNhap = [{ bearerAuth: [] }];
const idPath = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
const q = (name, schema, description, required = false) => ({ name, in: 'query', required, schema, description });

const thoiDiem = { type: 'string', format: 'date-time', example: '2026-12-01T10:00:00+07:00' };
const thoiDiemNull = { type: ['string', 'null'], format: 'date-time' };
const ngay = { type: 'string', format: 'date', example: '2026-12-01' };
const gio = { type: 'string', pattern: '^\\d{2}:\\d{2}$', example: '17:00' };
const TRANG_THAI = ['cho_coc', 'da_dat', 'dang_choi', 'da_thanh_toan', 'da_huy', 'khong_den'];

const loiChung = {
  400: loi('Dữ liệu không hợp lệ / vi phạm quy tắc QT-xx'),
  401: loi('Chưa đăng nhập'),
  403: loi('Không đủ quyền'),
};
const loiLuot = { ...loiChung, 404: loi('Không tìm thấy lượt đặt (Khách chỉ thấy lượt của mình)') };

export const tags = [
  { name: 'Sân & cấu hình', description: 'UC02 Xem sân trống · UC09 Quản lý sân, bảng giá, cấu hình (sửa: Chủ sân)' },
  {
    name: 'Đặt sân',
    description:
      'UC03 Đặt · UC04 Hủy · UC05 Lịch sử · UC06 Nhận khách · UC07 Gia hạn · UC08 Thanh toán · ' +
      'UC11 Cọc online · UC14 Xác nhận cọc · UC15 Hoàn cọc · UC16 Lịch đặt sân.\n\n' +
      'Trạng thái: `cho_coc` → `da_dat` → `dang_choi` → `da_thanh_toan`; nhánh `da_huy`, `khong_den`.',
  },
  { name: 'Doanh thu', description: 'UC10 — Chủ sân' },
];

const tongTien = {
  tien_coc: { type: 'integer' },
  tien_thanh_toan: { type: 'integer' },
  tien_hoan_coc: { type: 'integer' },
  doanh_thu: { type: 'integer' },
};

export const schemas = {
  San: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      ten: { type: 'string', example: 'Sân 1' },
      dang_hoat_dong: { type: 'boolean' },
      ghi_chu: { type: ['string', 'null'] },
    },
  },
  TaoSan: { type: 'object', required: ['ten'], properties: { ten: { type: 'string' }, ghi_chu: { type: 'string' } } },
  SuaSan: {
    type: 'object',
    properties: { ten: { type: 'string' }, dang_hoat_dong: { type: 'boolean' }, ghi_chu: { type: ['string', 'null'] } },
  },
  BangGia: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      loai_ngay: { type: 'string', enum: ['ngay_thuong', 'cuoi_tuan'] },
      tu_gio: { type: 'string', example: '17:00:00' },
      den_gio: { type: 'string', example: '21:00:00' },
      don_gia: { type: 'integer', example: 120000, description: 'đ / giờ / sân' },
      ap_dung_tu: ngay,
      ap_dung_den: { type: ['string', 'null'], format: 'date' },
    },
  },
  TaoBangGia: {
    type: 'object',
    required: ['loai_ngay', 'tu_gio', 'den_gio', 'don_gia', 'ap_dung_tu'],
    properties: {
      loai_ngay: { type: 'string', enum: ['ngay_thuong', 'cuoi_tuan'] },
      tu_gio: gio,
      den_gio: gio,
      don_gia: { type: 'integer' },
      ap_dung_tu: ngay,
      ap_dung_den: { type: ['string', 'null'], format: 'date' },
    },
  },
  SuaBangGia: {
    type: 'object',
    properties: { don_gia: { type: 'integer' }, ap_dung_den: { type: ['string', 'null'], format: 'date' } },
  },
  CauHinh: {
    type: 'object',
    properties: {
      gio_mo_cua: gio,
      gio_dong_cua: gio,
      buoc_phut: { type: 'integer', enum: [15, 30, 60] },
      thoi_luong_toi_thieu_phut: { type: 'integer', example: 60 },
      dat_truoc_toi_thieu_phut: { type: 'integer', example: 60 },
      ty_le_coc: { type: 'integer', example: 50, description: '%' },
      giu_cho_coc_phut: { type: 'integer', example: 15 },
      han_huy_truoc_phut: { type: 'integer', example: 120 },
      tre_toi_da_phut: { type: 'integer', example: 15 },
      ngan_hang_bin: { type: ['string', 'null'], example: '970436', description: 'Mã BIN ngân hàng (VietQR)' },
      so_tai_khoan: { type: ['string', 'null'] },
      chu_tai_khoan: { type: ['string', 'null'] },
    },
  },
  SanTrong: {
    type: 'object',
    properties: {
      ngay,
      san: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            san_id: { type: 'integer' },
            ten_san: { type: 'string' },
            khung_trong: {
              type: 'array',
              items: {
                type: 'object',
                properties: { bat_dau: thoiDiem, ket_thuc: thoiDiem, gia_khung: { type: 'integer', example: 40000 } },
              },
            },
          },
        },
      },
    },
  },
  BaoGia: {
    type: 'object',
    properties: {
      san_id: { type: 'integer' },
      bat_dau: thoiDiem,
      ket_thuc: thoiDiem,
      tien_san: { type: 'integer' },
      tien_coc: { type: 'integer' },
    },
  },
  DatSanMoi: {
    type: 'object',
    required: ['san_id', 'bat_dau', 'ket_thuc'],
    description:
      '**Khách** → đặt online (chỉ cần san_id, bat_dau, ket_thuc).\n\n' +
      '**Nhân viên / Chủ sân** → đặt tại quầy, thêm `khach_id` (khách có tài khoản) ' +
      'hoặc `ten_khach` + `sdt_khach` (khách vãng lai).',
    properties: {
      san_id: { type: 'integer', example: 1 },
      bat_dau: thoiDiem,
      ket_thuc: { ...thoiDiem, example: '2026-12-01T12:00:00+07:00' },
      khach_id: { type: 'integer' },
      ten_khach: { type: 'string' },
      sdt_khach: { type: 'string' },
    },
  },
  ThongTinCoc: {
    type: 'object',
    properties: {
      ma_dat: { type: 'string', example: 'CL3F9A1B' },
      so_tien: { type: 'integer', example: 80000 },
      noi_dung_chuyen_khoan: { type: 'string', example: 'CL3F9A1B' },
      han_coc: thoiDiem,
      ngan_hang_bin: { type: ['string', 'null'] },
      so_tai_khoan: { type: ['string', 'null'] },
      chu_tai_khoan: { type: ['string', 'null'] },
      qr_url: { type: ['string', 'null'], description: 'Ảnh mã VietQR (img.vietqr.io)' },
      canh_bao: { type: 'string' },
    },
  },
  LuotDat: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      ma_dat: { type: 'string' },
      san_id: { type: 'integer' },
      ten_san: { type: 'string' },
      ngay,
      bat_dau: thoiDiem,
      ket_thuc: thoiDiem,
      kenh: { type: 'string', enum: ['online', 'tai_quay'] },
      trang_thai: { type: 'string', enum: TRANG_THAI },
      khach_id: { type: ['integer', 'null'] },
      ten_khach: { type: 'string' },
      sdt_khach: { type: 'string' },
      tien_san: { type: 'integer' },
      tien_gia_han: { type: 'integer' },
      tien_coc: { type: 'integer' },
      da_coc: { type: 'integer' },
      da_thanh_toan: { type: 'integer' },
      da_hoan: { type: 'integer' },
      con_phai_tra: { type: 'integer' },
      han_coc: thoiDiemNull,
      khach_bao_da_chuyen_luc: thoiDiemNull,
      nhan_khach_luc: thoiDiemNull,
      loai_huy: { type: ['string', 'null'], enum: ['khach_huy', 'tai_quay', 'su_co', 'qua_han_coc', null] },
      ly_do_huy: { type: ['string', 'null'] },
      huy_luc: thoiDiemNull,
      created_at: thoiDiem,
    },
  },
  ChiTietLuotDat: {
    allOf: [
      ref('LuotDat'),
      {
        type: 'object',
        properties: {
          gia_han: { type: 'array', items: { type: 'object' } },
          giao_dich: { type: 'array', items: { type: 'object' } },
          thanh_toan_coc: { ...ref('ThongTinCoc'), description: 'Chỉ có khi đang chờ cọc' },
        },
      },
    ],
  },
  GiaoDichTien: {
    type: 'object',
    description: 'Số tiền do server tự tính',
    properties: {
      hinh_thuc: { type: 'string', enum: ['tien_mat', 'chuyen_khoan'], default: 'chuyen_khoan' },
      ma_tham_chieu: { type: 'string', description: 'Mã giao dịch ngân hàng' },
      ghi_chu: { type: 'string' },
    },
  },
  HuyDatSan: {
    type: 'object',
    properties: {
      su_co: {
        type: 'boolean',
        default: false,
        description: 'Chỉ Chủ sân: hủy do sân có sự cố (bắt buộc ly_do, hoàn 100% cọc)',
      },
      ly_do: { type: 'string' },
    },
  },
  GiaHan: { type: 'object', required: ['den_luc'], properties: { den_luc: thoiDiem } },
  TongDoanhThu: { type: 'object', properties: tongTien },
  DoanhThu: {
    type: 'object',
    properties: {
      tu_ngay: ngay,
      den_ngay: ngay,
      tong: ref('TongDoanhThu'),
      theo_ngay: { type: 'array', items: { type: 'object', properties: { ngay, ...tongTien } } },
      theo_san: {
        type: 'array',
        items: { type: 'object', properties: { san_id: { type: 'integer' }, ten_san: { type: 'string' }, ...tongTien } },
      },
    },
  },
  KetQuaDinhKy: {
    type: 'object',
    properties: { huy_qua_han_coc: { type: 'integer' }, khong_den: { type: 'integer' } },
  },
};

const sanCauHinh = (summary, extra = {}) => ({ tags: ['Sân & cấu hình'], summary, security: canDangNhap, ...extra });
const datSan = (summary, extra = {}) => ({ tags: ['Đặt sân'], summary, security: canDangNhap, ...extra });
const hanhDong = (summary, bodyRef, viDu) =>
  datSan(summary, {
    parameters: idPath,
    ...(bodyRef && { requestBody: body(bodyRef, viDu, false) }),
    responses: { 200: traVe(ref('ChiTietLuotDat')), ...loiLuot },
  });

export const paths = {
  '/api/san-trong': {
    get: sanCauHinh('UC02 — Khung giờ trống của các sân trong một ngày', {
      parameters: [q('ngay', ngay, 'Ngày cần xem', true)],
      responses: { 200: traVe(ref('SanTrong')), ...loiChung },
    }),
  },
  '/api/san': {
    get: sanCauHinh('Danh sách sân', { responses: { 200: traVe(mang('San')), 401: loi('Chưa đăng nhập') } }),
    post: sanCauHinh('UC09 — Thêm sân (Chủ sân)', {
      requestBody: body('TaoSan', { ten: 'Sân 5' }),
      responses: { 201: traVe(ref('San'), 'Đã tạo'), ...loiChung, 409: loi('Tên sân đã tồn tại') },
    }),
  },
  '/api/san/{id}': {
    patch: sanCauHinh('UC09 — Sửa / tạm ngưng sân (Chủ sân)', {
      parameters: idPath,
      requestBody: body('SuaSan', { dang_hoat_dong: false, ghi_chu: 'Đang thay thảm' }),
      responses: { 200: traVe(ref('San')), ...loiChung, 404: loi('Không tìm thấy sân') },
    }),
  },
  '/api/bang-gia': {
    get: sanCauHinh('Bảng giá', { responses: { 200: traVe(mang('BangGia')), 401: loi('Chưa đăng nhập') } }),
    post: sanCauHinh('UC09 — Thêm dòng giá (Chủ sân)', {
      description:
        'Không được chồng khung giờ với dòng cùng loại ngày và thời gian áp dụng. ' +
        'Đổi giá từ một ngày: đặt `ap_dung_den` cho dòng cũ rồi thêm dòng mới.',
      requestBody: body('TaoBangGia', {
        loai_ngay: 'cuoi_tuan', tu_gio: '05:00', den_gio: '23:00', don_gia: 130000, ap_dung_tu: '2027-01-01',
      }),
      responses: { 201: traVe(ref('BangGia'), 'Đã tạo'), ...loiChung, 409: loi('Chồng khung giờ') },
    }),
  },
  '/api/bang-gia/{id}': {
    patch: sanCauHinh('UC09 — Sửa đơn giá / ngày kết thúc áp dụng (Chủ sân)', {
      parameters: idPath,
      requestBody: body('SuaBangGia', { ap_dung_den: '2026-12-31' }),
      responses: { 200: traVe(ref('BangGia')), ...loiChung, 404: loi('Không tìm thấy') },
    }),
    delete: sanCauHinh('UC09 — Xóa dòng giá (Chủ sân)', {
      parameters: idPath,
      responses: { 204: { description: 'Đã xóa' }, ...loiChung, 404: loi('Không tìm thấy') },
    }),
  },
  '/api/cau-hinh': {
    get: sanCauHinh('Cấu hình chung (giờ mở cửa, cọc, tài khoản nhận cọc…)', {
      responses: { 200: traVe(ref('CauHinh')), 401: loi('Chưa đăng nhập') },
    }),
    patch: sanCauHinh('UC09 — Sửa cấu hình (Chủ sân)', {
      requestBody: body('CauHinh', { ngan_hang_bin: '970436', so_tai_khoan: '0123456789', chu_tai_khoan: 'SAN CAU LONG AZ' }),
      responses: { 200: traVe(ref('CauHinh')), ...loiChung },
    }),
  },
  '/api/dat-san/bao-gia': {
    get: datSan('Báo giá trước khi đặt (tiền sân, tiền cọc)', {
      parameters: [
        q('san_id', { type: 'integer' }, 'Sân', true),
        q('bat_dau', thoiDiem, 'Giờ bắt đầu', true),
        q('ket_thuc', { ...thoiDiem, example: '2026-12-01T12:00:00+07:00' }, 'Giờ kết thúc', true),
      ],
      responses: { 200: traVe(ref('BaoGia')), ...loiChung },
    }),
  },
  '/api/dat-san': {
    post: datSan('UC03 — Đặt sân (Khách: online, phải cọc · Nhân viên: tại quầy)', {
      requestBody: body('DatSanMoi', {
        san_id: 1, bat_dau: '2026-12-01T10:00:00+07:00', ket_thuc: '2026-12-01T12:00:00+07:00',
      }),
      responses: {
        201: traVe(ref('ChiTietLuotDat'), 'Đã đặt'),
        ...loiChung,
        409: loi('Khung giờ đã có người đặt (QT-01)'),
      },
    }),
    get: datSan('UC16 — Lịch đặt sân (Nhân viên). Không lọc gì → hôm nay', {
      parameters: [
        q('ngay', ngay, 'Một ngày'),
        q('tu_ngay', ngay, 'Từ ngày'),
        q('den_ngay', ngay, 'Đến ngày'),
        q('san_id', { type: 'integer' }, 'Sân'),
        q('trang_thai', { type: 'string', enum: TRANG_THAI }, 'Trạng thái'),
        q('tim', { type: 'string' }, 'Mã đặt, SĐT hoặc tên khách'),
        q('gioi_han', { type: 'integer', default: 200, maximum: 500 }, 'Số dòng tối đa'),
      ],
      responses: { 200: traVe(mang('LuotDat')), ...loiChung },
    }),
  },
  '/api/dat-san/cua-toi': {
    get: datSan('UC05 — Lịch sử đặt sân của Khách', {
      parameters: [
        q('trang_thai', { type: 'string', enum: TRANG_THAI }, 'Lọc trạng thái'),
        q('gioi_han', { type: 'integer', default: 200 }, 'Số dòng'),
      ],
      responses: { 200: traVe(mang('LuotDat')), ...loiChung },
    }),
  },
  '/api/dat-san/can-hoan-coc': {
    get: datSan('UC15 — Lượt đã hủy còn cọc phải hoàn (Chủ sân)', {
      responses: { 200: traVe(mang('LuotDat')), ...loiChung },
    }),
  },
  '/api/dat-san/{id}': {
    get: datSan('Chi tiết lượt đặt (kèm gia hạn, giao dịch, thông tin cọc)', {
      parameters: idPath,
      responses: { 200: traVe(ref('ChiTietLuotDat')), ...loiLuot },
    }),
  },
  '/api/dat-san/{id}/coc': {
    get: datSan('UC11 — Thông tin chuyển khoản cọc + mã VietQR', {
      parameters: idPath,
      responses: { 200: traVe(ref('ThongTinCoc')), ...loiLuot },
    }),
  },
  '/api/dat-san/{id}/bao-da-chuyen': {
    post: hanhDong('UC11 — Khách báo đã chuyển khoản (giữ chỗ tới khi được xác nhận, QT-16)'),
  },
  '/api/dat-san/{id}/xac-nhan-coc': {
    post: hanhDong('UC14 — Xác nhận đã nhận cọc (Nhân viên) → Đã đặt', 'GiaoDichTien', {
      hinh_thuc: 'chuyen_khoan', ma_tham_chieu: 'FT2633512345',
    }),
  },
  '/api/dat-san/{id}/huy': {
    post: hanhDong(
      'UC04 — Hủy (Khách: lượt online của mình, chậm nhất 2 tiếng trước · Nhân viên: lượt tại quầy · Chủ sân: su_co)',
      'HuyDatSan',
      { ly_do: 'Bận việc đột xuất' },
    ),
  },
  '/api/dat-san/{id}/nhan-khach': { post: hanhDong('UC06 — Nhận khách tại quầy (Nhân viên) → Đang chơi') },
  '/api/dat-san/{id}/khong-den': { post: hanhDong('QT-12 — Đánh dấu không đến (quá 15 phút sau giờ bắt đầu)') },
  '/api/dat-san/{id}/gia-han': {
    post: datSan('UC07 — Gia hạn giờ chơi (Nhân viên). Chỉ khi khung kế tiếp còn trống (QT-07)', {
      parameters: idPath,
      requestBody: body('GiaHan', { den_luc: '2026-12-01T12:30:00+07:00' }),
      responses: { 200: traVe(ref('ChiTietLuotDat')), ...loiLuot },
    }),
  },
  '/api/dat-san/{id}/thanh-toan': {
    post: hanhDong('UC08 — Thanh toán phần còn lại (tiền sân + gia hạn − cọc), server tự tính', 'GiaoDichTien', {
      hinh_thuc: 'tien_mat',
    }),
  },
  '/api/dat-san/{id}/hoan-coc': {
    post: hanhDong('UC15 — Hoàn cọc (Chủ sân): khách hủy đúng hạn hoặc sân có sự cố', 'GiaoDichTien', {
      hinh_thuc: 'chuyen_khoan', ma_tham_chieu: 'HOAN001',
    }),
  },
  '/api/doanh-thu': {
    get: {
      tags: ['Doanh thu'],
      summary: 'UC10 — Doanh thu (cọc + thanh toán − hoàn cọc) theo ngày và theo sân',
      security: canDangNhap,
      parameters: [q('tu_ngay', ngay, 'Mặc định: 29 ngày trước den_ngay'), q('den_ngay', ngay, 'Mặc định: hôm nay')],
      responses: { 200: traVe(ref('DoanhThu')), ...loiChung },
    },
  },
  '/api/he-thong/viec-dinh-ky': {
    post: {
      tags: ['Hệ thống'],
      summary: 'Chạy ngay việc định kỳ: hủy lượt quá hạn cọc (QT-04), đánh dấu không đến (QT-12) — Chủ sân',
      description: 'Server tự chạy mỗi phút; endpoint này để chạy tay.',
      security: canDangNhap,
      responses: { 200: traVe(ref('KetQuaDinhKy')), ...loiChung },
    },
  },
};
