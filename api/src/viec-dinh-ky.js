// Việc định kỳ (QĐ-07): tự hủy lượt quá hạn cọc (QT-04), đánh dấu khách không đến (QT-12)
import { motDong } from './db.js';

export async function chayViecDinhKy() {
  const { huy_qua_han_coc } = await motDong('SELECT fn_huy_qua_han_coc() AS huy_qua_han_coc');
  const { khong_den } = await motDong('SELECT fn_danh_dau_khong_den() AS khong_den');
  return { huy_qua_han_coc, khong_den };
}

export function batDauViecDinhKy(chuKyMs = 60_000) {
  const chay = () =>
    chayViecDinhKy()
      .then((kq) => {
        if (kq.huy_qua_han_coc || kq.khong_den) console.log('[định kỳ]', kq);
      })
      .catch((e) => console.error('[định kỳ] lỗi', e.message));
  chay();
  return setInterval(chay, chuKyMs).unref();
}
