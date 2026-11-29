# Use case – Hệ thống quản lý sân cầu lông

- **Cập nhật:** 2026-11-29
- **Sơ đồ:** [diagrams/use-case.puml](diagrams/use-case.puml) ([PNG](diagrams/use-case.png), [SVG](diagrams/use-case.svg))

## Tác nhân

| Tác nhân | Mô tả | Kế thừa |
|---|---|---|
| Người dùng | Tác nhân chung: mọi người có tài khoản và phải đăng nhập | |
| Khách | Người thuê sân, tự đăng ký, đặt và quản lý lượt đặt của mình qua web | Người dùng |
| Nhân viên | Làm việc tại quầy: đặt sân hộ, xem lịch, xác nhận cọc, nhận khách, gia hạn, thu tiền. Tài khoản do Chủ sân tạo | Người dùng |
| Chủ sân | Quản lý sân, bảng giá, cấu hình, nhân viên, hoàn cọc, doanh thu; làm được mọi việc của Nhân viên | Nhân viên |

## Danh sách use case

| Mã | Use case | Tác nhân | Quy tắc | Mã YC |
|---|---|---|---|---|
| UC01 | Đăng nhập | Người dùng (cả 3 vai trò) | | YC-001 |
| UC02 | Xem sân trống | Khách, Nhân viên (+ Chủ sân) | QT-08 | YC-002 |
| UC03 | Đặt sân | Khách, Nhân viên (+ Chủ sân) | QT-01 → QT-03, QT-08, QT-09, QT-13 | YC-003 |
| UC04 | Hủy đặt sân | Khách, Nhân viên (+ Chủ sân) | QT-05, QT-06, QT-11 | YC-004, YC-024 |
| UC05 | Xem lịch sử đặt sân | Khách | | YC-005 |
| UC06 | Nhận khách tại quầy | Nhân viên (+ Chủ sân) | QT-12 | YC-006 |
| UC07 | Gia hạn giờ chơi | Nhân viên (+ Chủ sân) | QT-07, QT-09 | YC-007 |
| UC08 | Thanh toán | Nhân viên (+ Chủ sân) | QT-10 | YC-008 |
| UC09 | Quản lý sân, bảng giá và cấu hình (giờ mở cửa, tỷ lệ cọc, giờ cao điểm, các mốc thời gian QT-xx) | Chủ sân | QT-15 | YC-009 |
| UC10 | Xem doanh thu | Chủ sân | | YC-010 |
| UC11 | Đặt cọc online (`<<extend>>` UC03 khi Khách đặt online) | Khách (qua UC03) | QT-04, QT-10 | YC-016 |
| UC12 | Quản lý nhân viên (tạo, khóa tài khoản) | Chủ sân | QT-14 | YC-017 |
| UC13 | Đăng ký (gồm sửa hồ sơ, quên mật khẩu) | Khách | QT-14 | YC-021 |
| UC14 | Xác nhận cọc | Nhân viên (+ Chủ sân) | QT-16 | YC-022 |
| UC15 | Hoàn cọc | Chủ sân | QT-11, QT-17 | YC-022 |
| UC16 | Xem lịch đặt sân (mọi lượt đặt theo ngày, sân, trạng thái) | Nhân viên (+ Chủ sân) | | YC-023 |

## Quy tắc nghiệp vụ

Nguồn: **ND** = người dùng chốt · **TT** = giả định theo thị trường (2026-11-29). Chủ sân chỉnh được các con số này trong cấu hình (UC09).

| Mã | Quy tắc | Use case | Nguồn |
|---|---|---|---|
| QT-01 | Lượt đặt không trùng giờ với lượt đặt khác trên cùng sân | UC03 | ND |
| QT-02 | Thời lượng đặt ít nhất 1 giờ | UC03 | ND |
| QT-03 | Đặt **online** phải trước giờ chơi ít nhất 60 phút. Đặt **tại quầy** (Nhân viên đặt hộ) thì chơi ngay được nếu sân trống | UC03 | ND + TT |
| QT-04 | Khách đặt online phải **cọc 50%** tiền sân, chuyển khoản qua **VietQR**, nội dung chuyển khoản là mã đặt sân. Lượt đặt được giữ 15 phút để chờ cọc, quá hạn tự hủy | UC11 | ND + TT |
| QT-05 | Quyền hủy: **Khách** hủy lượt đặt online của mình. **Nhân viên** chỉ hủy lượt đặt tại quầy, khi khách yêu cầu. **Chủ sân** hủy được mọi lượt đặt khi sân có sự cố (bảo trì, mất điện…) | UC04 | ND + TT |
| QT-06 | Khách hủy chậm nhất 2 tiếng trước giờ chơi | UC04 | ND |
| QT-07 | Chỉ gia hạn được khi khung giờ kế tiếp của sân chưa có ai đặt | UC07 | ND |
| QT-08 | Giờ mở cửa mặc định **05:00–23:00**, mọi ngày trong tuần | UC02, UC03 | TT |
| QT-09 | Giờ bắt đầu / kết thúc và gia hạn theo **bước 30 phút** | UC03, UC07 | TT |
| QT-10 | Tiền sân = số giờ × đơn giá theo khung giờ (QT-15). Khi chơi xong, trả phần còn lại (đã trừ cọc) + tiền gia hạn tại quầy, bằng tiền mặt hoặc chuyển khoản | UC08, UC11 | TT |
| QT-11 | Hoàn **100% tiền cọc** khi: Khách hủy đúng hạn (QT-06), hoặc Chủ sân hủy do sân có sự cố | UC04, UC15 | TT |
| QT-12 | Quá **15 phút** sau giờ bắt đầu mà khách không đến → đánh dấu "Không đến", **mất cọc**, sân được trả lại để bán tiếp | UC06 | TT |
| QT-13 | Nhân viên đặt hộ tại quầy không bắt buộc cọc | UC03 | TT |
| QT-14 | Chỉ Khách tự đăng ký (UC13). Tài khoản Nhân viên do Chủ sân tạo (UC12) | UC12, UC13 | TT |
| QT-15 | Bảng giá theo khung giờ: **thấp điểm** và **cao điểm** (17:00–21:00 và cả ngày thứ Bảy, Chủ nhật). Giá do Chủ sân đặt; tham khảo thị trường 2026: 50.000–150.000 đ/giờ, cao điểm cao hơn 10.000–30.000 đ/giờ | UC09 | TT |
| QT-16 | Nhân viên đối chiếu sao kê ngân hàng theo mã đặt sân rồi xác nhận cọc → lượt đặt chuyển từ "Chờ cọc" sang "Đã đặt". Lượt đặt khách đã báo "Đã chuyển khoản" thì không bị tự hủy sau 15 phút cho tới khi Nhân viên xử lý | UC14 | TT |
| QT-17 | Chủ sân chuyển khoản hoàn cọc rồi đánh dấu "Đã hoàn" trên hệ thống; khoản hoàn được trừ khỏi doanh thu (UC10) | UC15 | TT |

## Trạng thái lượt đặt

`Chờ cọc` → `Đã đặt` → `Đang chơi` → `Đã thanh toán`
Các nhánh khác: `Đã hủy` (UC04 hoặc quá hạn cọc) · `Không đến` (QT-12).
Lượt đặt tại quầy bắt đầu ngay ở `Đã đặt` (không cần cọc).

## Câu hỏi mở

- ❓ Nếu sau này tích hợp cổng thanh toán, việc xác nhận cọc (UC14) và hoàn cọc (UC15) có thể tự động. Quyết định khi chọn tech stack.

## Lịch sử thay đổi

| Ngày | Thay đổi | Mã YC |
|---|---|---|
| 2026-11-29 | Tạo danh sách UC01–UC10 | YC-001 → YC-010 |
| 2026-11-29 | Thêm tác nhân Người dùng; mọi vai trò đều đăng nhập; Chủ sân kế thừa Nhân viên | YC-001, YC-011 |
| 2026-11-29 | Thêm QT-03, QT-04, QT-05, QT-07 | YC-012 → YC-015 |
| 2026-11-29 | Chốt các câu hỏi mở theo thị trường: thêm UC11, UC12, QT-08 → QT-15 | YC-016 → YC-020 |
| 2026-11-29 | Rà soát: tách UC01 thành Đăng nhập + UC13 Đăng ký; thêm UC14 Xác nhận cọc, UC15 Hoàn cọc, UC16 Xem lịch đặt sân; mở rộng quyền hủy (QT-05); UC09 thêm cấu hình; bỏ nối trực tiếp Khách–UC11; thêm QT-16, QT-17, trạng thái lượt đặt | YC-021 → YC-024 |
