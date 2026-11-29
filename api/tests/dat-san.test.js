// Kiểm thử luồng nghiệp vụ UC02–UC11, UC14–UC16 qua API, trên caulongdb_test.
// Giờ giả lập: thứ Ba 01/12/2026 (ngày thường). Các bước chạy theo thứ tự, dùng chung dữ liệu.
import { MAT_KHAU_MAU, TAI_KHOAN } from './chuan-bi.js';

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';
import { app } from '../src/app.js';
import { datGioGiaLap, pool } from '../src/db.js';
import { chayViecDinhKy } from '../src/viec-dinh-ky.js';

const NGAY = '2026-12-01';
const luc = (hhmm, ngay = NGAY) => `${ngay}T${hhmm}:00+07:00`;
const token = {};
const voi = (vt) => ({ Authorization: `Bearer ${token[vt]}` });
const api = {
  get: (url, vt) => request(app).get(url).set(voi(vt)),
  post: (url, vt, body = {}) => request(app).post(url).set(voi(vt)).send(body),
  patch: (url, vt, body) => request(app).patch(url).set(voi(vt)).send(body),
  del: (url, vt) => request(app).delete(url).set(voi(vt)),
};
const ok = (r, status = 200) => assert.equal(r.status, status, JSON.stringify(r.body));
const loi = (r, status, mau) => {
  assert.equal(r.status, status, JSON.stringify(r.body));
  if (mau) assert.match(r.body.loi, mau);
};

const id = {}; // các lượt đặt dùng xuyên suốt

before(async () => {
  await datGioGiaLap(luc('08:00'));
  for (const [vt, sdt] of Object.entries(TAI_KHOAN)) {
    const r = await request(app).post('/api/auth/dang-nhap').send({ dang_nhap: sdt, mat_khau: MAT_KHAU_MAU });
    ok(r);
    token[vt] = r.body.token;
  }
});

after(() => pool.end());

describe('UC09 Quản lý sân, bảng giá, cấu hình', () => {
  test('mọi người dùng xem được sân, bảng giá, cấu hình; chỉ Chủ sân sửa được', async () => {
    ok(await api.get('/api/san', 'khach'));
    ok(await api.get('/api/bang-gia', 'nhan_vien'));
    ok(await api.get('/api/cau-hinh', 'khach'));
    loi(await api.patch('/api/cau-hinh', 'nhan_vien', { ty_le_coc: 30 }), 403);
    loi(await api.post('/api/san', 'nhan_vien', { ten: 'Sân X' }), 403);
  });

  test('Chủ sân cấu hình tài khoản nhận cọc VietQR', async () => {
    const r = await api.patch('/api/cau-hinh', 'chu_san', {
      ngan_hang_bin: '970436', so_tai_khoan: '0123456789', chu_tai_khoan: 'SAN CAU LONG AZ',
    });
    ok(r);
    assert.equal(r.body.so_tai_khoan, '0123456789');
    loi(await api.patch('/api/cau-hinh', 'chu_san', { gio_mo_cua: '23:30' }), 400, /mở cửa/);
  });

  test('thêm sân, tạm ngưng sân; tên trùng → 409', async () => {
    const r = await api.post('/api/san', 'chu_san', { ten: 'Sân 5' });
    ok(r, 201);
    loi(await api.post('/api/san', 'chu_san', { ten: 'Sân 5' }), 409);
    const n = await api.patch(`/api/san/${r.body.id}`, 'chu_san', { dang_hoat_dong: false });
    ok(n);
    assert.equal(n.body.dang_hoat_dong, false);
    id.sanNgung = r.body.id;
  });

  test('bảng giá: chồng khung giờ → 409; đổi giá từ 2027 = kết thúc dòng cũ + thêm dòng mới', async () => {
    const moi = { loai_ngay: 'ngay_thuong', tu_gio: '05:00', den_gio: '17:00', don_gia: 90000, ap_dung_tu: '2027-01-01' };
    loi(await api.post('/api/bang-gia', 'chu_san', moi), 409, /chồng/);

    const cu = (await api.get('/api/bang-gia', 'chu_san')).body
      .find((g) => g.loai_ngay === 'ngay_thuong' && g.tu_gio === '05:00:00');
    ok(await api.patch(`/api/bang-gia/${cu.id}`, 'chu_san', { ap_dung_den: '2026-12-31' }));
    const r = await api.post('/api/bang-gia', 'chu_san', moi);
    ok(r, 201);

    // trả lại như cũ cho các test sau
    ok(await api.del(`/api/bang-gia/${r.body.id}`, 'chu_san'), 204);
    ok(await api.patch(`/api/bang-gia/${cu.id}`, 'chu_san', { ap_dung_den: null }));
  });
});

describe('UC02 Xem sân trống · báo giá', () => {
  test('khung trống từ giờ hiện tại, không có sân tạm ngưng, có giá khung', async () => {
    const r = await api.get(`/api/san-trong?ngay=${NGAY}`, 'khach');
    ok(r);
    assert.equal(r.body.san.length, 4, 'chỉ 4 sân đang hoạt động');
    const san1 = r.body.san.find((x) => x.san_id === 1);
    assert.equal(new Date(san1.khung_trong[0].bat_dau).toISOString(), new Date(luc('08:00')).toISOString());
    assert.equal(san1.khung_trong[0].gia_khung, 40000);
    assert.ok(!r.body.san.some((x) => x.san_id === id.sanNgung));
  });

  test('báo giá: Khách thấy cọc 50%, Nhân viên (tại quầy) cọc 0', async () => {
    const q = `san_id=1&bat_dau=${encodeURIComponent(luc('16:00'))}&ket_thuc=${encodeURIComponent(luc('18:00'))}`;
    const kh = await api.get(`/api/dat-san/bao-gia?${q}`, 'khach');
    ok(kh);
    assert.deepEqual([kh.body.tien_san, kh.body.tien_coc], [200000, 100000]);
    const nv = await api.get(`/api/dat-san/bao-gia?${q}`, 'nhan_vien');
    assert.equal(nv.body.tien_coc, 0);
  });
});

describe('UC03 Đặt sân · UC11 Đặt cọc online', () => {
  test('Khách đặt online → chờ cọc, có mã VietQR', async () => {
    const r = await api.post('/api/dat-san', 'khach', { san_id: 1, bat_dau: luc('10:00'), ket_thuc: luc('12:00') });
    ok(r, 201);
    assert.equal(r.body.kenh, 'online');
    assert.equal(r.body.trang_thai, 'cho_coc');
    assert.deepEqual([r.body.tien_san, r.body.tien_coc], [160000, 80000]);
    assert.match(r.body.thanh_toan_coc.qr_url, /^https:\/\/img\.vietqr\.io\/image\/970436-0123456789/);
    assert.match(r.body.thanh_toan_coc.qr_url, /amount=80000/);
    assert.ok(r.body.thanh_toan_coc.qr_url.includes(r.body.ma_dat));
    id.A = r.body.id;
  });

  test('trùng giờ → 409; đặt sát giờ → QT-03; sai bước → QT-09; sân tạm ngưng → 400', async () => {
    loi(await api.post('/api/dat-san', 'khach2', { san_id: 1, bat_dau: luc('11:00'), ket_thuc: luc('12:00') }), 409);
    loi(await api.post('/api/dat-san', 'khach', { san_id: 2, bat_dau: luc('08:30'), ket_thuc: luc('09:30') }), 400, /QT-03/);
    loi(await api.post('/api/dat-san', 'khach', { san_id: 2, bat_dau: luc('13:10'), ket_thuc: luc('14:10') }), 400, /QT-09/);
    loi(await api.post('/api/dat-san', 'khach', { san_id: id.sanNgung, bat_dau: luc('13:00'), ket_thuc: luc('14:00') }), 400, /tạm ngưng/);
  });

  test('Khách khác không xem được lượt đặt của người khác → 404', async () => {
    loi(await api.get(`/api/dat-san/${id.A}`, 'khach2'), 404);
    ok(await api.get(`/api/dat-san/${id.A}/coc`, 'khach'));
  });

  test('Khách báo đã chuyển khoản', async () => {
    const r = await api.post(`/api/dat-san/${id.A}/bao-da-chuyen`, 'khach');
    ok(r);
    assert.ok(r.body.khach_bao_da_chuyen_luc);
  });

  test('Nhân viên đặt tại quầy cho khách vãng lai → Đã đặt, không cọc', async () => {
    const r = await api.post('/api/dat-san', 'nhan_vien', {
      san_id: 2, bat_dau: luc('08:00'), ket_thuc: luc('09:00'), ten_khach: 'Vãng lai C', sdt_khach: '0911000001',
    });
    ok(r, 201);
    assert.deepEqual([r.body.kenh, r.body.trang_thai, r.body.tien_coc], ['tai_quay', 'da_dat', 0]);
    id.C = r.body.id;
    loi(await api.post('/api/dat-san', 'nhan_vien', { san_id: 3, bat_dau: luc('13:00'), ket_thuc: luc('14:00') }), 400);
  });
});

describe('UC16 Xem lịch đặt sân · UC14 Xác nhận cọc', () => {
  test('Nhân viên xem lịch hôm nay, lọc chờ cọc, tìm theo mã; Khách → 403', async () => {
    const r = await api.get('/api/dat-san', 'nhan_vien');
    ok(r);
    assert.ok(r.body.some((d) => d.id === id.A) && r.body.some((d) => d.id === id.C));
    const cho = await api.get('/api/dat-san?trang_thai=cho_coc', 'nhan_vien');
    assert.ok(cho.body.every((d) => d.trang_thai === 'cho_coc'));
    const ma = (await api.get(`/api/dat-san/${id.A}`, 'nhan_vien')).body.ma_dat;
    const tim = await api.get(`/api/dat-san?tim=${ma}`, 'nhan_vien');
    assert.equal(tim.body.length, 1);
    loi(await api.get('/api/dat-san', 'khach'), 403);
  });

  test('Khách không tự xác nhận cọc; Nhân viên xác nhận → Đã đặt', async () => {
    loi(await api.post(`/api/dat-san/${id.A}/xac-nhan-coc`, 'khach'), 403);
    const r = await api.post(`/api/dat-san/${id.A}/xac-nhan-coc`, 'nhan_vien', { ma_tham_chieu: 'FT001' });
    ok(r);
    assert.equal(r.body.trang_thai, 'da_dat');
    assert.equal(r.body.da_coc, 80000);
    loi(await api.post(`/api/dat-san/${id.A}/xac-nhan-coc`, 'nhan_vien'), 400, /chờ cọc/);
  });
});

describe('UC06 Nhận khách · UC07 Gia hạn · UC08 Thanh toán', () => {
  test('nhận khách → Đang chơi', async () => {
    const r = await api.post(`/api/dat-san/${id.C}/nhan-khach`, 'nhan_vien');
    ok(r);
    assert.equal(r.body.trang_thai, 'dang_choi');
  });

  test('gia hạn 30 phút → 40.000 đ; khung kế tiếp đã có người → QT-07', async () => {
    const r = await api.post(`/api/dat-san/${id.C}/gia-han`, 'nhan_vien', { den_luc: luc('09:30') });
    ok(r);
    assert.equal(r.body.tien_gia_han, 40000);
    ok(await api.post('/api/dat-san', 'nhan_vien', {
      san_id: 2, bat_dau: luc('09:30'), ket_thuc: luc('10:30'), ten_khach: 'Vãng lai F', sdt_khach: '0911000002',
    }), 201);
    loi(await api.post(`/api/dat-san/${id.C}/gia-han`, 'nhan_vien', { den_luc: luc('10:00') }), 400, /QT-07/);
  });

  test('thanh toán: server tự tính 80.000 + 40.000 = 120.000 → Đã thanh toán', async () => {
    loi(await api.post(`/api/dat-san/${id.A}/thanh-toan`, 'nhan_vien'), 400, /đang chơi/);
    const r = await api.post(`/api/dat-san/${id.C}/thanh-toan`, 'nhan_vien', { hinh_thuc: 'tien_mat' });
    ok(r);
    assert.equal(r.body.trang_thai, 'da_thanh_toan');
    assert.equal(r.body.da_thanh_toan, 120000);
    assert.equal(r.body.con_phai_tra, 0);
  });
});

describe('UC04 Hủy · UC15 Hoàn cọc', () => {
  test('08:30 — Khách hủy trễ (QT-06), Nhân viên hủy lượt online (QT-05) → bị chặn', async () => {
    await datGioGiaLap(luc('08:30'));
    loi(await api.post(`/api/dat-san/${id.A}/huy`, 'khach'), 400, /QT-06/);
    loi(await api.post(`/api/dat-san/${id.A}/huy`, 'nhan_vien'), 400, /QT-05/);
    loi(await api.post(`/api/dat-san/${id.A}/huy`, 'khach2'), 404);
  });

  test('Khách hủy đúng hạn lượt ngày mai; Chủ sân hủy A do sự cố (phải có lý do)', async () => {
    const g = await api.post('/api/dat-san', 'khach', { san_id: 1, bat_dau: luc('18:00', '2026-12-02'), ket_thuc: luc('19:00', '2026-12-02') });
    ok(g, 201);
    id.G = g.body.id;
    ok(await api.post(`/api/dat-san/${id.G}/xac-nhan-coc`, 'nhan_vien'));
    const h = await api.post(`/api/dat-san/${id.G}/huy`, 'khach', { ly_do: 'Bận việc' });
    ok(h);
    assert.equal(h.body.loai_huy, 'khach_huy');

    loi(await api.post(`/api/dat-san/${id.A}/huy`, 'chu_san', { su_co: true }), 400, /lý do/);
    const a = await api.post(`/api/dat-san/${id.A}/huy`, 'chu_san', { su_co: true, ly_do: 'Mất điện' });
    ok(a);
    assert.equal(a.body.loai_huy, 'su_co');
  });

  test('danh sách cần hoàn cọc; Nhân viên không được hoàn; Chủ sân hoàn đủ, không hoàn 2 lần', async () => {
    const ds = await api.get('/api/dat-san/can-hoan-coc', 'chu_san');
    ok(ds);
    assert.deepEqual(ds.body.map((d) => d.id).sort(), [id.A, id.G].sort());
    loi(await api.post(`/api/dat-san/${id.A}/hoan-coc`, 'nhan_vien'), 403);
    const r = await api.post(`/api/dat-san/${id.A}/hoan-coc`, 'chu_san', { ma_tham_chieu: 'HOAN001' });
    ok(r);
    assert.equal(r.body.da_hoan, 80000);
    loi(await api.post(`/api/dat-san/${id.A}/hoan-coc`, 'chu_san'), 400, /Số tiền hoàn/);
    ok(await api.post(`/api/dat-san/${id.G}/hoan-coc`, 'chu_san'));
    assert.equal((await api.get('/api/dat-san/can-hoan-coc', 'chu_san')).body.length, 0);
  });
});

describe('Việc định kỳ (QT-04, QT-12)', () => {
  test('quá hạn cọc → tự hủy; quá 15 phút không đến → Không đến', async () => {
    const e = await api.post('/api/dat-san', 'khach2', { san_id: 4, bat_dau: luc('15:00'), ket_thuc: luc('16:00') });
    ok(e, 201);
    const d = await api.post('/api/dat-san', 'nhan_vien', {
      san_id: 3, bat_dau: luc('08:30'), ket_thuc: luc('09:30'), ten_khach: 'Vãng lai D', sdt_khach: '0911000003',
    });
    ok(d, 201);
    loi(await api.post(`/api/dat-san/${d.body.id}/khong-den`, 'nhan_vien'), 400, /QT-12/);

    await datGioGiaLap(luc('08:50'));
    const kq = await chayViecDinhKy();
    assert.deepEqual(kq, { huy_qua_han_coc: 1, khong_den: 1 });
    assert.equal((await api.get(`/api/dat-san/${e.body.id}`, 'khach2')).body.loai_huy, 'qua_han_coc');
    assert.equal((await api.get(`/api/dat-san/${d.body.id}`, 'nhan_vien')).body.trang_thai, 'khong_den');
    loi(await request(app).post('/api/he-thong/viec-dinh-ky').set(voi('nhan_vien')), 403);
    ok(await request(app).post('/api/he-thong/viec-dinh-ky').set(voi('chu_san')));
  });
});

describe('UC05 Lịch sử · UC10 Doanh thu', () => {
  test('Khách xem lịch sử của mình (không thấy lượt của khách khác); Nhân viên → 403', async () => {
    const r = await api.get('/api/dat-san/cua-toi', 'khach');
    ok(r);
    assert.deepEqual(r.body.map((d) => d.id).sort(), [id.A, id.G].sort());
    const huy = await api.get('/api/dat-san/cua-toi?trang_thai=da_huy', 'khach');
    assert.equal(huy.body.length, 2);
    loi(await api.get('/api/dat-san/cua-toi', 'nhan_vien'), 403);
  });

  test('doanh thu 01/12 = cọc 140k + thanh toán 120k − hoàn 140k = 120.000 đ; chỉ Chủ sân', async () => {
    loi(await api.get('/api/doanh-thu', 'nhan_vien'), 403);
    const r = await api.get(`/api/doanh-thu?tu_ngay=${NGAY}&den_ngay=${NGAY}`, 'chu_san');
    ok(r);
    assert.deepEqual(r.body.tong, { tien_coc: 140000, tien_thanh_toan: 120000, tien_hoan_coc: 140000, doanh_thu: 120000 });
    assert.equal(r.body.theo_ngay.length, 1);
    const san2 = r.body.theo_san.find((x) => x.san_id === 2);
    assert.equal(san2.doanh_thu, 120000);
    const macDinh = await api.get('/api/doanh-thu', 'chu_san');
    assert.equal(macDinh.body.den_ngay, NGAY);
    assert.equal(macDinh.body.tu_ngay, '2026-11-02');
  });
});
