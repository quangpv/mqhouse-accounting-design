# Phân bổ kỳ dữ liệu

> Giao dịch thuộc tháng nào trong báo cáo. Hệ thống dùng chuỗi ưu tiên để quyết định.

## Quy tắc phân bổ kỳ

Khi lưu giao dịch, hệ thống quyết định giao dịch thuộc tháng nào bằng cách kiểm tra theo thứ tự sau. Điều kiện nào khớp trước sẽ được chọn.

### Ưu tiên 1: Nhập tay

**Khi** người dùng đã nhập ngày cụ thể vào trường "Ngày kỳ dữ liệu" (không để trống),

**Thì** tháng và năm đó được sử dụng.

**Ví dụ:**
- Ngày giao dịch: 15/08/2026
- Ngày kỳ dữ liệu nhập tay: 01/07/2026
- Giao dịch hiển thị trong: **tháng 7/2026**

---

### Ưu tiên 2: Ngày chốt GDTC

**Khi** giao dịch đã đạt trạng thái "GDTC" hoặc "Da Thu HH" và có ngày GDTC được ghi nhận,

**Thì** dùng tháng của ngày GDTC đó.

**Ví dụ:**
- Ngày GDTC: 08/03/2026
- Giao dịch hiển thị trong: **tháng 3/2026**

---

### Ưu tiên 3: Ngày đặt cọc

**Khi** chưa có nhập tay hoặc ngày GDTC (giao dịch vẫn ở trạng thái "Giao dich coc"),

**Thì** dùng tháng của ngày đặt cọc.

**Ví dụ:**
- Ngày đặt cọc: 22/04/2026
- Giao dịch hiển thị trong: **tháng 4/2026**

---

### Ưu tiên 4: Ngày giao dịch (dự phòng)

**Khi** không có nhập tay, ngày GDTC, hay ngày đặt cọc,

**Thì** dùng tháng của ngày giao dịch.

**Ví dụ:**
- Ngày giao dịch: 01/06/2026
- Không có ngày nào khác
- Giao dịch hiển thị trong: **tháng 6/2026**

---

## Cập nhật kỳ tự động

Khi trạng thái giao dịch thay đổi, hệ thống tự động cập nhật kỳ theo chuỗi ưu tiên trên:

| Thay đổi trạng thái | Kỳ chuyển thành |
|---|---|
| Giao dich coc | Tháng của ngày đặt cọc |
| GDTC | Tháng của ngày GDTC |
| Da Thu HH | Tháng của ngày GDTC |
| Huy giao dich | Không thay đổi (kỳ giữ nguyên) |
| Nhập tay kỳ dữ liệu | Ghi đè mọi thứ cho đến khi xóa |

**Lưu ý:** Nếu trường nhập tay kỳ dữ liệu đã được điền, nó luôn chiến thắng. Xóa nó sẽ khiến hệ thống quay lại Ưu tiên 2 hoặc 3.

---

## Ví dụ minh họa

1. 05/04: Nhân viên nhập deal. Ngày đặt cọc = 05/04. Kỳ = **tháng 4**.
2. 20/05: Deal đạt "GDTC". Ngày GDTC = 20/05. Kỳ = **tháng 5**.
3. 10/06: Deal chuyển sang "Da Thu HH". Kỳ vẫn **tháng 5** (tháng GDTC không đổi).
4. Kế toán nhập tay Ngày kỳ dữ liệu = 01/07. Kỳ = **tháng 7** (nhập tay chiến thắng).
