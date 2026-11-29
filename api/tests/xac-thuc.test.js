// Kiểm thử xác thực + phân quyền (UC01, UC12, UC13) trên caulongdb_test.
import { MAT_KHAU_MAU, TAI_KHOAN as TK } from './chuan-bi.js';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

const TAI_KHOAN = { chu_san: TK.chu_san, nhan_vien: TK.nhan_vien, khach: TK.khach };
// SĐT ngẫu nhiên dải 0899xxxxxx cho dữ liệu test, xóa ở cuối
const sdtTest = () => `0899${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;
const sdtDaTao = [];

const token = {};
async function dangNhap(dang_nhap, mat_khau = MAT_KHAU_MAU) {
  return request(app).post('/api/auth/dang-nhap').send({ dang_nhap, mat_khau });
}
const voi = (vaiTro) => ({ Authorization: `Bearer ${token[vaiTro]}` });

before(async () => {
  for (const [vaiTro, sdt] of Object.entries(TAI_KHOAN)) {
    const r = await dangNhap(sdt);
    assert.equal(r.status, 200, `Đăng nhập tài khoản mẫu ${vaiTro} — đã chạy 90_du_lieu_mau.sql chưa?`);
    token[vaiTro] = r.body.token;
  }
});

after(async () => {
  if (sdtDaTao.length) await pool.query('DELETE FROM nguoi_dung WHERE so_dien_thoai = ANY($1)', [sdtDaTao]);
  await pool.end();
});

describe('UC01 Đăng nhập', () => {
  test('tài khoản mẫu của 3 vai trò đăng nhập được, nhận đúng vai trò', async () => {
    for (const [vaiTro, sdt] of Object.entries(TAI_KHOAN)) {
      const r = await dangNhap(sdt);
      assert.equal(r.status, 200);
      assert.equal(r.body.nguoi_dung.vai_tro, vaiTro);
      assert.equal(r.body.nguoi_dung.mat_khau_hash, undefined, 'không được lộ mật khẩu hash');
    }
  });

  test('đăng nhập bằng email', async () => {
    const r = await dangNhap('KHACH1@caulong.local');
    assert.equal(r.status, 200);
    assert.equal(r.body.nguoi_dung.so_dien_thoai, '0900000002');
  });

  test('sai mật khẩu / không có tài khoản → 401, cùng thông báo', async () => {
    const a = await dangNhap('0900000000', 'SaiMatKhau1');
    const b = await dangNhap('0899999999', 'SaiMatKhau1');
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.loi, b.body.loi);
  });

  test('thiếu dữ liệu → 400 kèm chi tiết', async () => {
    const r = await request(app).post('/api/auth/dang-nhap').send({});
    assert.equal(r.status, 400);
    assert.ok(Array.isArray(r.body.chi_tiet));
  });
});

describe('Token', () => {
  test('không có token / token sai → 401', async () => {
    assert.equal((await request(app).get('/api/auth/toi')).status, 401);
    const r = await request(app).get('/api/auth/toi').set('Authorization', 'Bearer abc.def.ghi');
    assert.equal(r.status, 401);
  });

  test('/toi trả hồ sơ và quyền theo vai trò (Chủ sân kế thừa Nhân viên)', async () => {
    const kh = await request(app).get('/api/auth/toi').set(voi('khach'));
    const nv = await request(app).get('/api/auth/toi').set(voi('nhan_vien'));
    const cs = await request(app).get('/api/auth/toi').set(voi('chu_san'));
    assert.deepEqual(kh.body.quyen, ['UC01', 'UC02', 'UC03', 'UC04', 'UC05', 'UC11', 'UC13']);
    assert.ok(nv.body.quyen.includes('UC14') && !nv.body.quyen.includes('UC12'));
    for (const uc of nv.body.quyen) assert.ok(cs.body.quyen.includes(uc), `Chủ sân thiếu ${uc}`);
    assert.ok(cs.body.quyen.includes('UC12') && cs.body.quyen.includes('UC15'));
  });
});

describe('UC12 Quản lý nhân viên — phân quyền', () => {
  test('Khách, Nhân viên → 403; Chủ sân → 200', async () => {
    assert.equal((await request(app).get('/api/nhan-vien').set(voi('khach'))).status, 403);
    assert.equal((await request(app).get('/api/nhan-vien').set(voi('nhan_vien'))).status, 403);
    const r = await request(app).get('/api/nhan-vien').set(voi('chu_san'));
    assert.equal(r.status, 200);
    assert.ok(r.body.some((nv) => nv.so_dien_thoai === '0900000001'));
  });

  test('Chủ sân tạo nhân viên → đăng nhập được; khóa → không đăng nhập được, token cũ bị chặn', async () => {
    const sdt = sdtTest();
    sdtDaTao.push(sdt);
    const tao = await request(app)
      .post('/api/nhan-vien')
      .set(voi('chu_san'))
      .send({ ho_ten: 'NV Kiểm thử', so_dien_thoai: sdt, mat_khau: 'NhanVien123' });
    assert.equal(tao.status, 201);
    assert.equal(tao.body.vai_tro, 'nhan_vien');

    const dn = await dangNhap(sdt, 'NhanVien123');
    assert.equal(dn.status, 200);
    const tokenNv = dn.body.token;

    const khoa = await request(app).patch(`/api/nhan-vien/${tao.body.id}`).set(voi('chu_san')).send({ bi_khoa: true });
    assert.equal(khoa.status, 200);
    assert.equal(khoa.body.bi_khoa, true);

    assert.equal((await dangNhap(sdt, 'NhanVien123')).status, 403);
    const cu = await request(app).get('/api/auth/toi').set('Authorization', `Bearer ${tokenNv}`);
    assert.equal(cu.status, 403);
  });

  test('trùng số điện thoại → 409', async () => {
    const r = await request(app)
      .post('/api/nhan-vien')
      .set(voi('chu_san'))
      .send({ ho_ten: 'Trùng', so_dien_thoai: '0900000002', mat_khau: 'NhanVien123' });
    assert.equal(r.status, 409);
  });

  test('không sửa được tài khoản không phải nhân viên qua API này → 404', async () => {
    const toi = await request(app).get('/api/auth/toi').set(voi('khach'));
    const r = await request(app).patch(`/api/nhan-vien/${toi.body.id}`).set(voi('chu_san')).send({ bi_khoa: true });
    assert.equal(r.status, 404);
  });
});

describe('UC13 Đăng ký, hồ sơ, quên mật khẩu', () => {
  const sdt = sdtTest();
  let tk;

  test('Khách tự đăng ký → 201, vai trò khach, có token', async () => {
    sdtDaTao.push(sdt);
    const r = await request(app)
      .post('/api/auth/dang-ky')
      .send({ ho_ten: 'Khách Kiểm Thử', so_dien_thoai: sdt, mat_khau: 'MatKhau123', vai_tro: 'chu_san' });
    assert.equal(r.status, 201);
    assert.equal(r.body.nguoi_dung.vai_tro, 'khach', 'không được tự chọn vai trò');
    tk = r.body.token;
  });

  test('đăng ký trùng SĐT → 409; mật khẩu yếu → 400', async () => {
    const trung = await request(app).post('/api/auth/dang-ky').send({ ho_ten: 'A B', so_dien_thoai: sdt, mat_khau: 'MatKhau123' });
    assert.equal(trung.status, 409);
    const yeu = await request(app).post('/api/auth/dang-ky').send({ ho_ten: 'A B', so_dien_thoai: sdtTest(), mat_khau: '123' });
    assert.equal(yeu.status, 400);
  });

  test('sửa hồ sơ', async () => {
    const r = await request(app).patch('/api/auth/toi').set('Authorization', `Bearer ${tk}`).send({ ho_ten: 'Tên Đã Sửa' });
    assert.equal(r.status, 200);
    assert.equal(r.body.ho_ten, 'Tên Đã Sửa');
  });

  test('quên mật khẩu → đặt lại bằng mã → đăng nhập mật khẩu mới; mã dùng 1 lần', async () => {
    const q = await request(app).post('/api/auth/quen-mat-khau').send({ dang_nhap: sdt });
    assert.equal(q.status, 200);
    assert.match(q.body.ma_dev, /^\d{6}$/);

    const sai = await request(app).post('/api/auth/dat-lai-mat-khau')
      .send({ dang_nhap: sdt, ma: q.body.ma_dev === '000000' ? '111111' : '000000', mat_khau_moi: 'MatKhauMoi9' });
    assert.equal(sai.status, 400);

    const dung = await request(app).post('/api/auth/dat-lai-mat-khau')
      .send({ dang_nhap: sdt, ma: q.body.ma_dev, mat_khau_moi: 'MatKhauMoi9' });
    assert.equal(dung.status, 200);
    assert.equal((await dangNhap(sdt, 'MatKhauMoi9')).status, 200);

    const lan2 = await request(app).post('/api/auth/dat-lai-mat-khau')
      .send({ dang_nhap: sdt, ma: q.body.ma_dev, mat_khau_moi: 'MatKhauKhac9' });
    assert.equal(lan2.status, 400);
  });

  test('quên mật khẩu với tài khoản không tồn tại → cùng thông báo, không có mã', async () => {
    const r = await request(app).post('/api/auth/quen-mat-khau').send({ dang_nhap: '0899999998' });
    assert.equal(r.status, 200);
    assert.equal(r.body.ma_dev, undefined);
  });

  test('đổi mật khẩu: sai mật khẩu cũ → 400', async () => {
    const r = await request(app).post('/api/auth/doi-mat-khau').set('Authorization', `Bearer ${tk}`)
      .send({ mat_khau_cu: 'Sai12345', mat_khau_moi: 'MatKhau456' });
    assert.equal(r.status, 400);
  });
});

describe('Swagger', () => {
  test('/api-docs.json là OpenAPI 3.1 có bearerAuth', async () => {
    const r = await request(app).get('/api-docs.json');
    assert.equal(r.status, 200);
    assert.equal(r.body.openapi, '3.1.0');
    assert.ok(r.body.components.securitySchemes.bearerAuth);
  });
  test('/api-docs trả trang Swagger UI', async () => {
    const r = await request(app).get('/api-docs/');
    assert.equal(r.status, 200);
    assert.match(r.text, /swagger/i);
  });
});
