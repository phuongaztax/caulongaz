'use client';

import { useEffect, useState } from 'react';

/** Thời điểm hiện tại (ms), tự cập nhật theo chu kỳ — dùng thay Date.now() trong render */
export function useBayGio(chuKyMs = 30_000) {
  const [bayGio, setBayGio] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setBayGio(Date.now()), chuKyMs);
    return () => clearInterval(t);
  }, [chuKyMs]);
  return bayGio;
}
