---
name: cap-nhat-docs
description: Cập nhật tài liệu dự án web cầu lông (docs/specs, docs/decisions, docs/yeu-cau.md, CLAUDE.md) khi người dùng đưa ra yêu cầu mới, đổi yêu cầu cũ, bổ sung đặc tả, hoặc chốt một quyết định kiến trúc. Dùng trước khi code chức năng mới, hoặc khi người dùng nói "ghi lại yêu cầu", "cập nhật đặc tả", "cập nhật docs".
---

# Cập nhật docs khi có yêu cầu mới (Buoi6_caulong)

Mục tiêu: mỗi yêu cầu đều được ghi vào tài liệu **trước khi code**, có mã để tra cứu, có lịch sử thay đổi. CLAUDE.md luôn khớp với thực tế.

## 0. Phân loại yêu cầu
Đọc yêu cầu của người dùng rồi xếp vào một hoặc nhiều loại:

| Loại | Ví dụ | Ghi vào |
|---|---|---|
| Chức năng mới | "thêm đặt sân online" | `docs/specs/<ten-tinh-nang>.md` (mới) + `docs/yeu-cau.md` |
| Sửa yêu cầu cũ | "đặt sân tối thiểu 1 giờ thay vì 30 phút" | spec liên quan + mục *Lịch sử thay đổi* + `docs/yeu-cau.md` |
| Thông tin tổng quan | mục tiêu, người dùng, phạm vi | `docs/specs/dac-ta-tong-quan.md` + CLAUDE.md mục *Tổng quan* |
| Quyết định kỹ thuật | chọn stack, DB, hosting, thư viện | `docs/decisions/ADR-xxx-<ten>.md` + CLAUDE.md mục *Tech stack* |
| Quy ước | đặt tên, style code, quy trình | `.claude/rules/<ten>.md` hoặc CLAUDE.md mục *Quy ước code* |

## 1. Trước khi ghi
1. Đọc `docs/yeu-cau.md` và các spec trong `docs/specs/` để biết đã có gì. Nếu file chưa tồn tại thì tạo theo mẫu bên dưới.
2. Kiểm tra **trùng hoặc mâu thuẫn** với yêu cầu đã có. Nếu mâu thuẫn, nêu rõ cho người dùng (mã YC cũ, nội dung cũ, nội dung mới) và **hỏi** nên giữ bản nào. Không tự quyết.
3. Yêu cầu còn mơ hồ (thiếu con số, quy tắc, đối tượng dùng) thì hỏi lại. Nếu người dùng muốn ghi trước, ghi chỗ chưa rõ vào mục *Câu hỏi mở* của spec, đánh dấu `❓`.
4. Không tự bịa chi tiết nghiệp vụ (giá sân, giờ mở cửa, luật hủy…) mà người dùng chưa nói.

## 2. Ghi tài liệu

### 2.1 `docs/yeu-cau.md`: danh sách tổng
Mỗi yêu cầu một dòng, mã tăng dần `YC-001`, `YC-002`… Không xóa dòng cũ: yêu cầu bị bỏ thì đổi trạng thái thành `Hủy`.

```markdown
# Danh sách yêu cầu

| Mã | Yêu cầu (tóm tắt) | Spec | Trạng thái | Ngày |
|---|---|---|---|---|
| YC-001 | Khách đặt sân online theo khung giờ | [dat-san](specs/dat-san.md) | Mới | 2026-11-29 |
```
Trạng thái: `Mới` → `Đang làm` → `Xong` (hoặc `Hủy`, `Thay bởi YC-xxx`).

### 2.2 `docs/specs/<ten-tinh-nang>.md`: đặc tả một tính năng
Tên file là tiếng Việt không dấu, nối bằng gạch ngang (`dat-san.md`, `quan-ly-thanh-vien.md`).

```markdown
# <Tên tính năng>

- **Mã yêu cầu:** YC-xxx
- **Trạng thái:** Mới
- **Cập nhật:** YYYY-MM-DD

## Mục tiêu
Vì sao cần, ai dùng.

## Người dùng / vai trò
## Luồng chính
1. ...
## Quy tắc nghiệp vụ
- QT-1: ...
## Dữ liệu cần lưu
## Màn hình / giao diện
## Tiêu chí chấp nhận
- [ ] ...
## Câu hỏi mở
- ❓ ...
## Lịch sử thay đổi
| Ngày | Thay đổi | Mã YC |
|---|---|---|
```
Khi **sửa** spec cũ: sửa nội dung tại chỗ, thêm một dòng vào *Lịch sử thay đổi*, cập nhật ngày ở đầu file.

### 2.3 `docs/decisions/ADR-xxx-<ten>.md`: quyết định kiến trúc
Số tăng dần (`ADR-001`…). ADR đã chốt thì không sửa nội dung. Muốn đổi thì viết ADR mới và ghi `Thay thế ADR-xxx`.

```markdown
# ADR-xxx: <Tiêu đề>

- **Ngày:** YYYY-MM-DD
- **Trạng thái:** Đề xuất | Chấp nhận | Thay thế bởi ADR-yyy

## Bối cảnh
## Quyết định
## Phương án đã cân nhắc
## Hệ quả
```

### 2.4 CLAUDE.md
Chỉ cập nhật khi yêu cầu ảnh hưởng tới ngữ cảnh chung:
- Thay `TODO` bằng thông tin đã chốt (mục tiêu, người dùng, stack, lệnh…).
- Thêm đường dẫn tới spec, ADR mới vào mục *Tổng quan dự án*.
- Khi đã có spec tổng quan, bỏ dòng cảnh báo "chưa có đặc tả".
- Giữ CLAUDE.md **ngắn**. Chi tiết để ở `docs/`, CLAUDE.md chỉ trỏ link.

## 3. Kiểm tra sau khi ghi
- [ ] Mã YC trong `docs/yeu-cau.md` khớp với mã trong spec.
- [ ] Link tương đối giữa các file đúng (mở được).
- [ ] Không còn mâu thuẫn giữa spec, ADR và CLAUDE.md.
- [ ] Ngày ghi theo dạng `YYYY-MM-DD` (ngày hiện tại).
- [ ] Văn bản tiếng Việt có dấu, câu ngắn, rõ ràng.

## 4. Báo lại người dùng
Tóm tắt ngắn: những file đã tạo/sửa (link), mã YC/ADR mới, các câu hỏi mở còn chờ trả lời. Không code tính năng trong bước này, trừ khi người dùng yêu cầu làm tiếp.
