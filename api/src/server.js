import { app } from './app.js';
import { cauHinh } from './cau-hinh.js';
import { pool } from './db.js';
import { batDauViecDinhKy } from './viec-dinh-ky.js';

const server = app.listen(cauHinh.cong, () => {
  console.log(`API sân cầu lông: http://localhost:${cauHinh.cong}`);
  console.log(`Swagger:          http://localhost:${cauHinh.cong}/api-docs`);
});

// QT-04 hủy lượt quá hạn cọc, QT-12 đánh dấu không đến — mỗi phút
batDauViecDinhKy();

for (const tinHieu of ['SIGINT', 'SIGTERM']) {
  process.on(tinHieu, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
