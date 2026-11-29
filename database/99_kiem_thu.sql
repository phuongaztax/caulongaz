-- =====================================================================
-- 99_kiem_thu.sql — Kiểm thử luật nghiệp vụ của caulongdb
-- Chạy trong 1 transaction rồi ROLLBACK → không để lại dữ liệu.
-- Giờ giả lập: thứ Ba 01/12/2026 (ngày thường), múi giờ +07.
-- Kết quả: mỗi phép thử in "ĐẠT: ...". Có lỗi → dừng với "KHÔNG ĐẠT: ...".
-- =====================================================================

BEGIN;

CREATE FUNCTION pg_temp.phai_loi(p_sql text, p_mau text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE p_sql;
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT ILIKE '%' || p_mau || '%' THEN
            RAISE EXCEPTION 'KHÔNG ĐẠT: lỗi khác mong đợi. Mong "%", nhận "%"', p_mau, SQLERRM;
        END IF;
        RAISE NOTICE 'ĐẠT: chặn đúng — %', p_mau;
        RETURN;
    END;
    RAISE EXCEPTION 'KHÔNG ĐẠT: lệnh phải bị chặn (%) nhưng chạy được: %', p_mau, p_sql;
END $$;

CREATE FUNCTION pg_temp.dat(p_ten text, p_dk boolean)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF NOT p_dk THEN
        RAISE EXCEPTION 'KHÔNG ĐẠT: %', p_ten;
    END IF;
    RAISE NOTICE 'ĐẠT: %', p_ten;
END $$;

CREATE FUNCTION pg_temp.gio(p text)
RETURNS void LANGUAGE plpgsql AS
$$ BEGIN PERFORM set_config('caulong.gio_gia_lap', p, true); END $$;

DO $$
DECLARE
    chu  bigint;  nv bigint;  kh bigint;
    a bigint; b bigint; c bigint; dd bigint; e bigint; f bigint; g bigint;
    n integer;
    r record;
BEGIN
    PERFORM pg_temp.gio('2026-12-01 08:00+07');

    -- ---------- Người dùng (QT-14) ----------
    SELECT id INTO chu FROM nguoi_dung WHERE vai_tro = 'chu_san' ORDER BY id LIMIT 1;
    INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, mat_khau_hash, vai_tro, tao_boi_id)
    VALUES ('NV Test', '0911111111', 'x', 'nhan_vien', chu) RETURNING id INTO nv;
    INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, mat_khau_hash)
    VALUES ('Khách Test', '0922222222', 'x') RETURNING id INTO kh;
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, mat_khau_hash, vai_tro, tao_boi_id)
           VALUES ('NV2', '0933333333', 'x', 'nhan_vien', %s)$q$, nv), 'QT-14');

    -- ---------- Đặt sân online (UC03, UC11) ----------
    INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
    VALUES (1, 'online', kh, kh, '2026-12-01 10:00+07', '2026-12-01 12:00+07') RETURNING id INTO a;
    SELECT * INTO r FROM dat_san WHERE id = a;
    PERFORM pg_temp.dat('A online: chờ cọc, 160.000 đ, cọc 50% = 80.000 đ',
        r.trang_thai = 'cho_coc' AND r.tien_san = 160000 AND r.tien_coc = 80000
        AND r.han_coc = '2026-12-01 08:15+07' AND r.ma_dat LIKE 'CL%');

    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
           VALUES (1, 'online', %1$s, %1$s, '2026-12-01 10:30+07', '2026-12-01 11:30+07')$q$, kh),
        'ex_dat_san_khong_trung');                                                    -- QT-01
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
           VALUES (2, 'online', %1$s, %1$s, '2026-12-01 08:30+07', '2026-12-01 09:30+07')$q$, kh),
        'QT-03');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
           VALUES (2, 'online', %1$s, %1$s, '2026-12-01 13:00+07', '2026-12-01 13:30+07')$q$, kh),
        'QT-02');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
           VALUES (2, 'online', %1$s, %1$s, '2026-12-01 13:15+07', '2026-12-01 14:15+07')$q$, kh),
        'QT-09');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
           VALUES (2, 'online', %1$s, %1$s, '2026-12-01 22:00+07', '2026-12-01 23:30+07')$q$, kh),
        'QT-08');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO dat_san (san_id, kenh, nguoi_tao_id, ten_khach, sdt_khach, bat_dau, ket_thuc)
           VALUES (2, 'tai_quay', %s, 'X', '0900000001', '2026-12-01 13:00+07', '2026-12-01 14:00+07')$q$, kh),
        'Đặt tại quầy chỉ do Nhân viên');

    -- Giá cao điểm (QT-15): 16:00–17:00 thấp điểm 80k + 17:00–18:00 cao điểm 120k
    INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
    VALUES (3, 'online', kh, kh, '2026-12-01 16:00+07', '2026-12-01 18:00+07') RETURNING id INTO b;
    PERFORM pg_temp.dat('B tính giá qua giờ cao điểm = 200.000 đ',
        (SELECT tien_san FROM dat_san WHERE id = b) = 200000);

    -- ---------- Đặt tại quầy (QT-03, QT-13) ----------
    INSERT INTO dat_san (san_id, kenh, nguoi_tao_id, ten_khach, sdt_khach, bat_dau, ket_thuc)
    VALUES (2, 'tai_quay', nv, 'Vãng lai C', '0900000002', '2026-12-01 08:00+07', '2026-12-01 09:00+07')
    RETURNING id INTO c;
    INSERT INTO dat_san (san_id, kenh, nguoi_tao_id, ten_khach, sdt_khach, bat_dau, ket_thuc)
    VALUES (4, 'tai_quay', nv, 'Vãng lai D', '0900000003', '2026-12-01 08:00+07', '2026-12-01 09:00+07')
    RETURNING id INTO dd;
    PERFORM pg_temp.dat('C tại quầy: chơi ngay, không cọc, trạng thái Đã đặt',
        (SELECT trang_thai = 'da_dat' AND tien_coc = 0 FROM dat_san WHERE id = c));

    INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
    VALUES (4, 'online', kh, kh, '2026-12-01 15:00+07', '2026-12-01 16:00+07') RETURNING id INTO e;

    -- ---------- Xác nhận cọc (UC14) ----------
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE dat_san SET trang_thai = 'da_dat' WHERE id = %s$q$, a), 'UC14');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'coc', 50000, 'chuyen_khoan', %s)$q$, a, nv), 'Số tiền cọc phải là 80000');
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'coc', 80000, 'chuyen_khoan', %s)$q$, a, kh), 'Chỉ Nhân viên hoặc Chủ sân');
    INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, ma_tham_chieu, nguoi_thuc_hien_id)
    VALUES (a, 'coc', 80000, 'chuyen_khoan', 'FT001', nv);
    PERFORM pg_temp.dat('A xác nhận cọc → Đã đặt', (SELECT trang_thai = 'da_dat' FROM dat_san WHERE id = a));

    -- ---------- Nhận khách (UC06) ----------
    UPDATE dat_san SET trang_thai = 'dang_choi', nhan_khach_boi_id = nv WHERE id = c;
    PERFORM pg_temp.dat('C nhận khách → Đang chơi',
        (SELECT trang_thai = 'dang_choi' AND nhan_khach_luc IS NOT NULL FROM dat_san WHERE id = c));

    -- ===== 08:20 =====
    PERFORM pg_temp.gio('2026-12-01 08:20+07');
    -- B, E quá hạn cọc 15 phút → tự hủy (QT-04); khách đã báo chuyển khoản thì giữ (QT-16)
    UPDATE dat_san SET khach_bao_da_chuyen_luc = fn_bay_gio() WHERE id = e;
    n := fn_huy_qua_han_coc();
    PERFORM pg_temp.dat('Tự hủy lượt quá hạn cọc (B), giữ lượt đã báo chuyển khoản (E)',
        n = 1 AND (SELECT trang_thai FROM dat_san WHERE id = b) = 'da_huy'
              AND (SELECT trang_thai FROM dat_san WHERE id = e) = 'cho_coc');

    -- D quá 15 phút không đến (QT-12)
    n := fn_danh_dau_khong_den();
    PERFORM pg_temp.dat('D quá 15 phút → Không đến',
        n = 1 AND (SELECT trang_thai FROM dat_san WHERE id = dd) = 'khong_den');

    -- ---------- Gia hạn (UC07, QT-07) ----------
    INSERT INTO gia_han (dat_san_id, den_luc, nhan_vien_id) VALUES (c, '2026-12-01 09:30+07', nv);
    PERFORM pg_temp.dat('C gia hạn 30 phút = 40.000 đ, giờ kết thúc 09:30',
        (SELECT so_tien FROM gia_han WHERE dat_san_id = c) = 40000
        AND (SELECT ket_thuc FROM dat_san WHERE id = c) = '2026-12-01 09:30+07');
    INSERT INTO dat_san (san_id, kenh, nguoi_tao_id, ten_khach, sdt_khach, bat_dau, ket_thuc)
    VALUES (2, 'tai_quay', nv, 'Vãng lai F', '0900000004', '2026-12-01 09:30+07', '2026-12-01 10:30+07')
    RETURNING id INTO f;
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO gia_han (dat_san_id, den_luc, nhan_vien_id) VALUES (%s, '2026-12-01 10:00+07', %s)$q$, c, nv),
        'QT-07');
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE dat_san SET ket_thuc = '2026-12-01 09:00+07' WHERE id = %s$q$, c), 'UC07');

    -- ---------- Thanh toán (UC08, QT-10) ----------
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'thanh_toan', 80000, 'tien_mat', %s)$q$, c, nv), 'còn phải trả là 120000');
    INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
    VALUES (c, 'thanh_toan', 120000, 'tien_mat', nv);
    PERFORM pg_temp.dat('C thanh toán 80.000 + 40.000 gia hạn → Đã thanh toán',
        (SELECT trang_thai = 'da_thanh_toan' FROM dat_san WHERE id = c));
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE giao_dich SET so_tien = 0 WHERE dat_san_id = %s$q$, c), 'Không sửa / xóa');

    -- ===== 08:30 =====
    PERFORM pg_temp.gio('2026-12-01 08:30+07');
    -- ---------- Hủy (UC04, QT-05, QT-06) ----------
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'khach_huy', huy_boi_id = %s WHERE id = %s$q$, kh, a),
        'QT-06');
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'tai_quay', huy_boi_id = %s WHERE id = %s$q$, nv, a),
        'QT-05');
    PERFORM pg_temp.phai_loi(format(
        $q$UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'su_co', huy_boi_id = %s, ly_do_huy = 'x' WHERE id = %s$q$, nv, a),
        'QT-05');
    UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'tai_quay', huy_boi_id = nv WHERE id = f;
    PERFORM pg_temp.dat('Nhân viên hủy lượt tại quầy F',
        (SELECT trang_thai = 'da_huy' FROM dat_san WHERE id = f));

    -- G: thứ Tư 02/12, 18:00–19:00 cao điểm 120k, cọc 60k; khách hủy đúng hạn
    INSERT INTO dat_san (san_id, kenh, khach_id, nguoi_tao_id, bat_dau, ket_thuc)
    VALUES (1, 'online', kh, kh, '2026-12-02 18:00+07', '2026-12-02 19:00+07') RETURNING id INTO g;
    INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
    VALUES (g, 'coc', 60000, 'chuyen_khoan', nv);
    UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'khach_huy', huy_boi_id = kh WHERE id = g;
    PERFORM pg_temp.dat('G khách hủy đúng hạn', (SELECT trang_thai = 'da_huy' FROM dat_san WHERE id = g));

    -- Chủ sân hủy A do sự cố
    UPDATE dat_san SET trang_thai = 'da_huy', loai_huy = 'su_co', huy_boi_id = chu, ly_do_huy = 'Mất điện'
    WHERE id = a;
    PERFORM pg_temp.dat('Chủ sân hủy A do sự cố', (SELECT trang_thai = 'da_huy' FROM dat_san WHERE id = a));

    -- ---------- Hoàn cọc (UC15, QT-11) ----------
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'hoan_coc', 80000, 'chuyen_khoan', %s)$q$, a, nv), 'UC15');
    INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
    VALUES (a, 'hoan_coc', 80000, 'chuyen_khoan', chu);
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'hoan_coc', 80000, 'chuyen_khoan', %s)$q$, a, chu), 'Số tiền hoàn phải là 0');
    INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
    VALUES (g, 'hoan_coc', 60000, 'chuyen_khoan', chu);
    PERFORM pg_temp.phai_loi(format(
        $q$INSERT INTO giao_dich (dat_san_id, loai, so_tien, hinh_thuc, nguoi_thuc_hien_id)
           VALUES (%s, 'hoan_coc', 1, 'tien_mat', %s)$q$, dd, chu), 'QT-11');

    -- ---------- Tra cứu (UC02, UC10, UC16) ----------
    PERFORM pg_temp.dat('UC02: sân 1 lúc 10:00 trống lại sau khi hủy A; sân 2 lúc 09:00 đang bận (C gia hạn)',
        EXISTS (SELECT 1 FROM fn_khung_trong('2026-12-01') k
                WHERE k.san_id = 1 AND k.bat_dau = '2026-12-01 10:00+07')
        AND NOT EXISTS (SELECT 1 FROM fn_khung_trong('2026-12-01') k
                WHERE k.san_id = 2 AND k.bat_dau = '2026-12-01 09:00+07'));
    PERFORM pg_temp.dat('UC10: doanh thu 01/12 = cọc 140k + thanh toán 120k − hoàn 140k = 120.000 đ',
        (SELECT sum(doanh_thu) FROM v_doanh_thu_ngay WHERE ngay = '2026-12-01') = 120000);
    PERFORM pg_temp.dat('UC16: lịch đặt sân thấy E chờ cọc 40.000 đ, còn phải trả 80.000 đ',
        (SELECT trang_thai = 'cho_coc' AND tien_coc = 40000 AND con_phai_tra = 80000
         FROM v_lich_dat_san WHERE id = e));

    PERFORM pg_temp.phai_loi(format($q$DELETE FROM dat_san WHERE id = %s$q$, c), 'Không xóa được');

    RAISE NOTICE '===== TẤT CẢ PHÉP THỬ ĐẠT =====';
END $$;

ROLLBACK;
