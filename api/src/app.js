import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { truyVan } from './db.js';
import { loi, xuLyLoi } from './loi.js';
import { openapi } from './openapi.js';
import { router as auth } from './routes/auth.js';
import { router as datSan } from './routes/dat-san.js';
import { router as doanhThu } from './routes/doanh-thu.js';
import { router as nhanVien } from './routes/nhan-vien.js';
import { router as san } from './routes/san.js';
import { chayViecDinhKy } from './viec-dinh-ky.js';
import { choPhep, xacThuc } from './xac-thuc.js';

export const app = express();

app.disable('x-powered-by');
// Web Next.js (cùng máy) chuyển tiếp request kèm X-Forwarded-For → rate limit theo IP người dùng thật
app.set('trust proxy', 'loopback');
app.use('/api', helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/api/suc-khoe', async (req, res) => {
  const [{ bay_gio }] = await truyVan('SELECT fn_bay_gio() AS bay_gio');
  res.json({ trang_thai: 'ok', database: 'caulongdb', bay_gio });
});

app.use('/api/auth', auth);
app.use('/api/nhan-vien', nhanVien);
app.use('/api/dat-san', datSan);
app.use('/api/doanh-thu', doanhThu);
app.use('/api', san); // /san, /bang-gia, /cau-hinh, /san-trong

// Chạy ngay việc định kỳ (mặc định tự chạy mỗi phút)
app.post('/api/he-thong/viec-dinh-ky', xacThuc, choPhep('chu_san'), async (req, res) => {
  res.json(await chayViecDinhKy());
});

// Swagger
app.get('/api-docs.json', (req, res) => res.json(openapi));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, {
  customSiteTitle: 'API Sân cầu lông',
  swaggerOptions: { persistAuthorization: true },
}));
app.get('/', (req, res) => res.redirect('/api-docs'));

app.use('/api', () => {
  throw loi.khongTimThay('Không có API này');
});
app.use(xuLyLoi);
