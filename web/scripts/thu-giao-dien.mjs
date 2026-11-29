// Thử giao diện web sân cầu lông bằng Edge (playwright-core).
// Cách chạy (playwright-core cài ở thư mục tạm, KHÔNG cài vào repo — xem docs/giao-dien.md):
//   node thu-giao-dien.mjs [BASE] — mặc định http://localhost:3101 (web → API :4101 → caulongdb_test)
// Ảnh chụp ghi vào ./anh/ cạnh file script.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = process.argv[2] ?? 'http://localhost:3101';
const OUT = new URL('./anh/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
mkdirSync(OUT, { recursive: true });
const MK = 'CauLong@2026';
const loi = [];
const ok = [];

const homNay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const ngayMai = new Date(`${homNay}T12:00:00Z`);
ngayMai.setUTCDate(ngayMai.getUTCDate() + 1);
const NGAY = ngayMai.toISOString().slice(0, 10);

for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(`${BASE}/dang-nhap`);
    if (r.ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
});

async function moPhien(ten, viewport = { width: 1366, height: 900 }) {
  const ctx = await browser.newContext({ viewport, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && loi.push(`[${ten}] console: ${m.text()}`));
  page.on('pageerror', (e) => loi.push(`[${ten}] pageerror: ${e.message}`));
  page.on('response', (r) => r.status() >= 500 && loi.push(`[${ten}] HTTP ${r.status()} ${r.url()}`));
  return { ctx, page };
}

async function dangNhap(page, sdt) {
  await page.goto(`${BASE}/dang-nhap`);
  await page.getByLabel('Số điện thoại hoặc email').fill(sdt);
  await page.getByLabel('Mật khẩu').fill(MK);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/dang-nhap'));
  await page.waitForLoadState('networkidle');
}

const buoc = async (ten, fn) => {
  try {
    await fn();
    ok.push(ten);
    console.log('✔', ten);
  } catch (e) {
    loi.push(`✖ ${ten}: ${e.message.split('\n')[0]}`);
    console.log('✖', ten, '-', e.message.split('\n')[0]);
  }
};
const chup = (page, ten) => page.screenshot({ path: `${OUT}${ten}.png`, fullPage: true });

// ---------- Chưa đăng nhập → chuyển về /dang-nhap ----------
{
  const { ctx, page } = await moPhien('khach-chua-dn');
  await buoc('chưa đăng nhập vào /lich → chuyển về /dang-nhap?tiep=/lich', async () => {
    await page.goto(`${BASE}/lich`);
    if (!page.url().includes('/dang-nhap?tiep=%2Flich')) throw new Error(page.url());
    await chup(page, '00-dang-nhap');
  });
  await ctx.close();
}

// ---------- Khách đặt sân online ----------
const khach = await moPhien('khach');
let maDat = '';
await buoc('Khách đăng nhập → /dat-san', async () => {
  await dangNhap(khach.page, '0900000002');
  if (!khach.page.url().endsWith('/dat-san')) throw new Error(khach.page.url());
});
await buoc('UC02 lưới sân trống ngày mai, chọn 10:00–12:00 Sân 1, báo giá', async () => {
  const p = khach.page;
  await p.getByLabel('Chọn ngày').fill(NGAY);
  await p.getByLabel('Sân 1 10:00 trống').click();
  await p.getByLabel('Sân 1 11:30 trống').click();
  await p.getByText('10:00–12:00 (2 giờ)').waitFor();
  await p.getByText('160.000 đ').first().waitFor();
  await chup(p, '01-khach-dat-san');
});
await buoc('UC03 đặt → chuyển /lich-su, hiện hộp cọc (chưa cấu hình VietQR → cảnh báo)', async () => {
  const p = khach.page;
  await p.getByRole('button', { name: 'Đặt sân & thanh toán cọc' }).click();
  await p.waitForURL(/\/lich-su\?id=\d+/);
  await p.getByText('Chuyển khoản cọc 80.000 đ').waitFor();
  await p.getByText('Chủ sân chưa cấu hình tài khoản nhận cọc').waitFor();
  maDat = (await p.locator('[role=dialog] .font-mono').first().textContent()).trim();
  await chup(p, '02-khach-coc-chua-cau-hinh');
});
await buoc('Khách đặt thêm lượt Sân 2 14:00–15:00 (để hủy sau)', async () => {
  const p = khach.page;
  await p.goto(`${BASE}/dat-san?ngay=${NGAY}`);
  await p.getByLabel('Sân 2 14:00 trống').click();
  await p.getByRole('button', { name: 'Đặt sân & thanh toán cọc' }).click();
  await p.waitForURL(/\/lich-su\?id=\d+/);
});

// ---------- Chủ sân cấu hình VietQR ----------
const chu = await moPhien('chu-san');
await buoc('Chủ sân đăng nhập → /lich', async () => {
  await dangNhap(chu.page, '0900000000');
  if (!chu.page.url().endsWith('/lich')) throw new Error(chu.page.url());
});
await buoc('UC09 cấu hình tài khoản nhận cọc', async () => {
  const p = chu.page;
  await p.goto(`${BASE}/quan-ly`);
  await chup(p, '10-chu-quan-ly-san');
  await p.getByRole('tab', { name: 'Bảng giá' }).click();
  await p.getByText('Bảng giá theo khung giờ').waitFor();
  await chup(p, '11-chu-bang-gia');
  await p.getByRole('tab', { name: 'Cấu hình' }).click();
  await p.getByLabel('Mã BIN ngân hàng').fill('970436');
  await p.getByLabel('Số tài khoản').fill('0123456789');
  await p.getByLabel('Chủ tài khoản').fill('SAN CAU LONG AZ');
  await p.getByRole('button', { name: 'Lưu cấu hình' }).click();
  await p.getByText('Đã lưu cấu hình.').waitFor();
  await chup(p, '12-chu-cau-hinh');
});

await buoc('UC11 Khách thấy mã VietQR, báo đã chuyển khoản', async () => {
  const p = khach.page;
  await p.goto(`${BASE}/lich-su`);
  await p.getByText(maDat).click();
  const qr = p.getByAltText('Mã VietQR chuyển khoản cọc');
  await qr.waitFor();
  await p.waitForFunction(() => document.querySelector('img[alt="Mã VietQR chuyển khoản cọc"]')?.naturalWidth > 0, null, { timeout: 20000 });
  await chup(p, '03-khach-vietqr');
  await p.getByRole('button', { name: 'Tôi đã chuyển khoản' }).click();
  await p.getByText('Bạn đã báo chuyển khoản').waitFor();
});

// ---------- Nhân viên ----------
const nv = await moPhien('nhan-vien');
await buoc('Nhân viên đăng nhập → /lich, xem ngày mai', async () => {
  await dangNhap(nv.page, '0900000001');
  await nv.page.getByLabel('Chọn ngày').fill(NGAY);
  await nv.page.getByText(maDat).waitFor();
  await nv.page.getByText('Khách báo đã chuyển').first().waitFor();
  await chup(nv.page, '20-nv-lich');
});
await buoc('Nhân viên không thấy menu Chủ sân, /doanh-thu báo không có quyền', async () => {
  const p = nv.page;
  if (await p.getByRole('link', { name: 'Doanh thu' }).count()) throw new Error('thấy menu Doanh thu');
  await p.goto(`${BASE}/doanh-thu`);
  await p.getByText('Bạn không có quyền xem trang này.').waitFor();
});
await buoc('UC14 → UC06 → UC07 → UC08 trên lượt của khách', async () => {
  const p = nv.page;
  await p.goto(`${BASE}/lich?ngay=${NGAY}`);
  await p.getByText(maDat).click();
  const hop = p.getByRole('dialog');
  await hop.getByLabel('Mã giao dịch ngân hàng').fill('FT123');
  await hop.getByRole('button', { name: 'Xác nhận đã nhận cọc' }).click();
  await hop.getByText('Đã xác nhận cọc').waitFor();
  await hop.getByRole('button', { name: 'Nhận khách' }).click();
  await hop.getByText('Đã nhận khách').waitFor();
  await hop.getByRole('button', { name: 'Gia hạn' }).click();
  await hop.getByText(/Đã gia hạn tới 12:30/).waitFor();
  await hop.getByText('Thanh toán 120.000 đ').waitFor();
  await chup(p, '21-nv-dang-choi');
  await hop.getByRole('button', { name: 'Thu tiền' }).click();
  await hop.getByText('Đã thanh toán', { exact: true }).first().waitFor();
  await chup(p, '22-nv-da-thanh-toan');
  await hop.getByLabel('Đóng').click();
});
await buoc('UC03 Nhân viên đặt tại quầy cho khách vãng lai', async () => {
  const p = nv.page;
  await p.goto(`${BASE}/dat-san?ngay=${NGAY}`);
  await p.getByLabel('Sân 3 18:00 trống').click();
  await p.getByLabel('Tên khách').fill('Anh Vãng Lai');
  await p.getByLabel('SĐT khách').fill('0911222333');
  await chup(p, '23-nv-dat-tai-quay');
  await p.getByRole('button', { name: 'Đặt sân', exact: true }).click();
  await p.waitForURL(/\/lich\?ngay=.*&id=\d+/);
  await p.getByRole('dialog').getByText('Anh Vãng Lai · 0911222333').waitFor();
});

// ---------- Khách hủy, Chủ sân hoàn cọc ----------
await buoc('UC04 Khách hủy lượt Sân 2 (chờ cọc)', async () => {
  const p = khach.page;
  await p.goto(`${BASE}/lich-su`);
  await p.getByText(/Sân 2 · 14:00/).click();
  const hop = p.getByRole('dialog');
  await hop.getByRole('button', { name: 'Hủy đặt sân' }).click();
  await hop.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await hop.getByText('Đã hủy lượt đặt').waitFor();
  await chup(p, '04-khach-huy');
});
await buoc('UC04 Chủ sân hủy do sự cố một lượt đã cọc → UC15 hoàn cọc → UC10 doanh thu', async () => {
  // Khách đặt + nhân viên xác nhận cọc lượt mới
  const pk = khach.page;
  await pk.goto(`${BASE}/dat-san?ngay=${NGAY}`);
  await pk.getByLabel('Sân 4 16:00 trống').click();
  await pk.getByRole('button', { name: 'Đặt sân & thanh toán cọc' }).click();
  await pk.waitForURL(/\/lich-su\?id=\d+/);
  const id = new URL(pk.url()).searchParams.get('id');

  const p = chu.page;
  await p.goto(`${BASE}/lich?ngay=${NGAY}&id=${id}`);
  const hop = p.getByRole('dialog');
  await hop.getByRole('button', { name: 'Xác nhận đã nhận cọc' }).click();
  await hop.getByText('Đã xác nhận cọc').waitFor();
  await hop.getByRole('button', { name: 'Hủy do sân có sự cố' }).click();
  await hop.getByLabel('Lý do (bắt buộc)').fill('Dột mái');
  await hop.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await hop.getByText('Đã hủy lượt đặt').waitFor();

  await p.goto(`${BASE}/hoan-coc`);
  await p.getByText('Cần hoàn: 40.000 đ').waitFor();
  await chup(p, '13-chu-hoan-coc');
  await p.getByRole('button', { name: 'Hoàn cọc' }).first().click();
  await p.getByRole('dialog').getByRole('button', { name: 'Đã chuyển khoản hoàn cọc' }).click();
  await p.getByRole('dialog').getByRole('status').getByText('Đã hoàn cọc').waitFor();
  await p.getByRole('dialog').getByLabel('Đóng').click();
  await p.getByText('Không có khoản cọc nào cần hoàn.').waitFor();

  await p.goto(`${BASE}/doanh-thu`);
  // cọc 80k + 40k, thanh toán 120k, hoàn 40k → 200k
  await p.getByText('200.000 đ').first().waitFor();
  await chup(p, '14-chu-doanh-thu');
});
await buoc('UC12 Chủ sân tạo nhân viên', async () => {
  const p = chu.page;
  await p.goto(`${BASE}/nhan-vien`);
  await p.getByRole('button', { name: '+ Thêm nhân viên' }).click();
  const hop = p.getByRole('dialog');
  await hop.getByLabel('Họ tên').fill('Phạm Thu Ngân');
  await hop.getByLabel('Số điện thoại (tên đăng nhập)').fill('0988777666');
  await hop.getByLabel('Mật khẩu ban đầu').fill('ThuNgan123');
  await hop.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await p.getByText('Phạm Thu Ngân').waitFor();
  await chup(p, '15-chu-nhan-vien');
});
await buoc('UC13 Tài khoản, UC05 lịch sử', async () => {
  await khach.page.goto(`${BASE}/tai-khoan`);
  await chup(khach.page, '05-khach-tai-khoan');
  await khach.page.goto(`${BASE}/lich-su`);
  await khach.page.locator('li').getByText('Đã thanh toán').first().waitFor();
  await chup(khach.page, '06-khach-lich-su');
});

// ---------- Điện thoại 390px: không tràn ngang ----------
for (const [ten, sdt, trang] of [
  ['khach', '0900000002', ['/dat-san', '/lich-su', '/tai-khoan']],
  ['chu-san', '0900000000', ['/lich', '/hoan-coc', '/doanh-thu', '/quan-ly', '/nhan-vien']],
]) {
  const { ctx, page } = await moPhien(`${ten}-dt`, { width: 390, height: 844 });
  await dangNhap(page, sdt);
  for (const t of trang) {
    await buoc(`390px ${ten} ${t} không tràn ngang`, async () => {
      await page.goto(`${BASE}${t}`);
      await page.waitForLoadState('networkidle');
      const tran = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await chup(page, `dt-${ten}${t.replaceAll('/', '-')}`);
      if (tran > 1) throw new Error(`tràn ${tran}px`);
    });
  }
  await ctx.close();
}

await browser.close();
console.log(`\nĐạt ${ok.length}, lỗi ${loi.length}`);
for (const l of loi) console.log(' -', l);
console.log('Ảnh:', OUT);
process.exit(loi.length ? 1 : 0);
