// Tài liệu OpenAPI 3.1 cho Swagger UI (/api-docs)
import * as nghiepVu from './openapi-nghiep-vu.js';

const loi = (moTa) => ({
  description: moTa,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Loi' } } },
});
const json = (ref) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } });
const body = (ref, viDu) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` }, ...(viDu && { example: viDu }) } },
});
const canDangNhap = [{ bearerAuth: [] }];

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'API Quản lý sân cầu lông',
    version: '0.1.0',
    description: [
      'Xác thực (JWT Bearer) và phân quyền theo vai trò.',
      '',
      '**Cách thử:** gọi `POST /api/auth/dang-nhap` với một tài khoản mẫu → chép `token` → bấm **Authorize**.',
      '',
      '| Vai trò | Số điện thoại | Mật khẩu |',
      '|---|---|---|',
      '| Chủ sân | 0900000000 | CauLong@2026 |',
      '| Nhân viên | 0900000001 | CauLong@2026 |',
      '| Khách | 0900000002 | CauLong@2026 |',
      '| Khách | 0900000003 | CauLong@2026 |',
      '',
      'Kế thừa quyền: **Chủ sân** làm được mọi việc của **Nhân viên**.',
    ].join('\n'),
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Xác thực', description: 'UC01 Đăng nhập, UC13 Đăng ký (hồ sơ, quên mật khẩu)' },
    { name: 'Nhân viên', description: 'UC12 Quản lý nhân viên — chỉ Chủ sân' },
    { name: 'Hệ thống' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Loi: {
        type: 'object',
        properties: {
          loi: { type: 'string', example: 'Bạn không có quyền thực hiện thao tác này' },
          chi_tiet: {
            type: 'array',
            items: { type: 'object', properties: { truong: { type: 'string' }, loi: { type: 'string' } } },
          },
        },
      },
      VaiTro: { type: 'string', enum: ['khach', 'nhan_vien', 'chu_san'] },
      NguoiDung: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          ho_ten: { type: 'string', example: 'Nguyễn Văn Nhân' },
          so_dien_thoai: { type: 'string', example: '0900000001' },
          email: { type: ['string', 'null'], example: 'nhanvien@caulong.local' },
          vai_tro: { $ref: '#/components/schemas/VaiTro' },
          bi_khoa: { type: 'boolean' },
          tao_boi_id: { type: ['integer', 'null'] },
          lan_dang_nhap_cuoi: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      HoSo: {
        allOf: [
          { $ref: '#/components/schemas/NguoiDung' },
          {
            type: 'object',
            properties: {
              quyen: {
                type: 'array',
                items: { type: 'string' },
                description: 'Các use case được dùng',
                example: ['UC01', 'UC02', 'UC03', 'UC04', 'UC05', 'UC11', 'UC13'],
              },
            },
          },
        ],
      },
      PhienDangNhap: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          loai_token: { type: 'string', example: 'Bearer' },
          het_han_sau: { type: 'string', example: '8h' },
          nguoi_dung: { $ref: '#/components/schemas/HoSo' },
        },
      },
      DangKy: {
        type: 'object',
        required: ['ho_ten', 'so_dien_thoai', 'mat_khau'],
        properties: {
          ho_ten: { type: 'string', minLength: 2, maxLength: 100 },
          so_dien_thoai: { type: 'string', pattern: '^0\\d{9}$' },
          email: { type: 'string', format: 'email' },
          mat_khau: { type: 'string', minLength: 8, maxLength: 72, description: 'Có chữ và số' },
        },
      },
      DangNhap: {
        type: 'object',
        required: ['dang_nhap', 'mat_khau'],
        properties: {
          dang_nhap: { type: 'string', description: 'Số điện thoại hoặc email' },
          mat_khau: { type: 'string' },
        },
      },
      SuaHoSo: {
        type: 'object',
        properties: { ho_ten: { type: 'string' }, email: { type: ['string', 'null'], format: 'email' } },
      },
      DoiMatKhau: {
        type: 'object',
        required: ['mat_khau_cu', 'mat_khau_moi'],
        properties: { mat_khau_cu: { type: 'string' }, mat_khau_moi: { type: 'string', minLength: 8 } },
      },
      QuenMatKhau: {
        type: 'object',
        required: ['dang_nhap'],
        properties: { dang_nhap: { type: 'string', description: 'Số điện thoại hoặc email' } },
      },
      DatLaiMatKhau: {
        type: 'object',
        required: ['dang_nhap', 'ma', 'mat_khau_moi'],
        properties: {
          dang_nhap: { type: 'string' },
          ma: { type: 'string', pattern: '^\\d{6}$' },
          mat_khau_moi: { type: 'string', minLength: 8 },
        },
      },
      TaoNhanVien: { $ref: '#/components/schemas/DangKy' },
      SuaNhanVien: {
        type: 'object',
        properties: {
          ho_ten: { type: 'string' },
          email: { type: ['string', 'null'], format: 'email' },
          bi_khoa: { type: 'boolean' },
          mat_khau: { type: 'string', minLength: 8, description: 'Đặt lại mật khẩu' },
        },
      },
      ThongBao: { type: 'object', properties: { thong_bao: { type: 'string' } } },
    },
  },
  paths: {
    '/api/suc-khoe': {
      get: {
        tags: ['Hệ thống'],
        summary: 'Kiểm tra API và kết nối database',
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/auth/dang-ky': {
      post: {
        tags: ['Xác thực'],
        summary: 'UC13 — Khách tự đăng ký tài khoản',
        requestBody: body('DangKy', {
          ho_ten: 'Phạm Thị Mới',
          so_dien_thoai: '0912345678',
          email: 'moi@example.com',
          mat_khau: 'MatKhau123',
        }),
        responses: {
          201: { description: 'Đã tạo, trả về phiên đăng nhập', content: json('PhienDangNhap') },
          400: loi('Dữ liệu không hợp lệ'),
          409: loi('Số điện thoại / email đã được dùng'),
        },
      },
    },
    '/api/auth/dang-nhap': {
      post: {
        tags: ['Xác thực'],
        summary: 'UC01 — Đăng nhập bằng số điện thoại hoặc email',
        requestBody: body('DangNhap', { dang_nhap: '0900000000', mat_khau: 'CauLong@2026' }),
        responses: {
          200: { description: 'Đăng nhập thành công', content: json('PhienDangNhap') },
          401: loi('Sai thông tin đăng nhập'),
          403: loi('Tài khoản đã bị khóa'),
          429: loi('Thử quá nhiều lần'),
        },
      },
    },
    '/api/auth/toi': {
      get: {
        tags: ['Xác thực'],
        summary: 'Hồ sơ người đang đăng nhập và danh sách quyền',
        security: canDangNhap,
        responses: { 200: { description: 'OK', content: json('HoSo') }, 401: loi('Chưa đăng nhập') },
      },
      patch: {
        tags: ['Xác thực'],
        summary: 'UC13 — Sửa hồ sơ (họ tên, email)',
        security: canDangNhap,
        requestBody: body('SuaHoSo', { ho_ten: 'Tên mới' }),
        responses: { 200: { description: 'OK', content: json('HoSo') }, 401: loi('Chưa đăng nhập') },
      },
    },
    '/api/auth/doi-mat-khau': {
      post: {
        tags: ['Xác thực'],
        summary: 'Đổi mật khẩu',
        security: canDangNhap,
        requestBody: body('DoiMatKhau'),
        responses: { 200: { description: 'OK', content: json('ThongBao') }, 400: loi('Mật khẩu cũ không đúng') },
      },
    },
    '/api/auth/quen-mat-khau': {
      post: {
        tags: ['Xác thực'],
        summary: 'UC13 — Quên mật khẩu: tạo mã 6 số (hết hạn 15 phút)',
        description: 'Chưa có dịch vụ SMS/email: ngoài production, mã được trả trong trường `ma_dev`.',
        requestBody: body('QuenMatKhau', { dang_nhap: '0900000002' }),
        responses: { 200: { description: 'Luôn trả cùng thông báo', content: json('ThongBao') } },
      },
    },
    '/api/auth/dat-lai-mat-khau': {
      post: {
        tags: ['Xác thực'],
        summary: 'UC13 — Đặt lại mật khẩu bằng mã',
        requestBody: body('DatLaiMatKhau'),
        responses: { 200: { description: 'OK', content: json('ThongBao') }, 400: loi('Mã sai hoặc hết hạn') },
      },
    },
    '/api/nhan-vien': {
      get: {
        tags: ['Nhân viên'],
        summary: 'UC12 — Danh sách nhân viên (Chủ sân)',
        security: canDangNhap,
        responses: {
          200: { description: 'OK', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/NguoiDung' } } } } },
          401: loi('Chưa đăng nhập'),
          403: loi('Không phải Chủ sân'),
        },
      },
      post: {
        tags: ['Nhân viên'],
        summary: 'UC12 — Tạo tài khoản nhân viên (Chủ sân)',
        security: canDangNhap,
        requestBody: body('TaoNhanVien', {
          ho_ten: 'Nhân viên Mới',
          so_dien_thoai: '0987654321',
          mat_khau: 'NhanVien123',
        }),
        responses: {
          201: { description: 'Đã tạo', content: json('NguoiDung') },
          403: loi('Không phải Chủ sân'),
          409: loi('Số điện thoại đã được dùng'),
        },
      },
    },
    '/api/nhan-vien/{id}': {
      patch: {
        tags: ['Nhân viên'],
        summary: 'UC12 — Sửa / khóa / đặt lại mật khẩu nhân viên (Chủ sân)',
        security: canDangNhap,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: body('SuaNhanVien', { bi_khoa: true }),
        responses: {
          200: { description: 'OK', content: json('NguoiDung') },
          403: loi('Không phải Chủ sân'),
          404: loi('Không tìm thấy nhân viên'),
        },
      },
    },
  },
};

// Ghép phần nghiệp vụ
openapi.tags.push(...nghiepVu.tags);
Object.assign(openapi.components.schemas, nghiepVu.schemas);
Object.assign(openapi.paths, nghiepVu.paths);
