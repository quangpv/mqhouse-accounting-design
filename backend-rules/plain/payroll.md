# Lương nhân sự kinh doanh

> Cách tính lương hàng tháng cho nhân viên kinh doanh. Bao gồm lương tháng hiện tại và điều chỉnh tháng trước (đơn giản hóa).

## Tổng quan

Mỗi tháng, hệ thống lương tính hai thứ:
1. **Lương tháng hiện tại** — bản xem trước lương ước tính tháng này
2. **Lương tháng trước** — lương chốt cho tháng trước,这才是 thực sự được thanh toán

---

## Lương tháng hiện tại (Xem trước)

Đây là ước tính sơ bộ dựa trên dữ liệu hiện có. **Không phải** lương chính thức.

### Bước 1: Lấy hệ số lương của nhân viên

Tra cứu trạng thái KPI của nhân viên trong tháng hiện tại. Trạng thái này xác định hệ số:

| Trạng thái KPI | Hệ số |
|---|---|
| Tăng lên 0,45 | 0,45 |
| Giữ 0,50 | 0,50 |
| Giữ 0,55 | 0,55 |
| Giữ 0,60 | 0,60 |
| Giữ 0,65 | 0,65 |
| Tăng lên 0,70 | 0,70 |
| Giảm xuống 0,30 | 0,30 |
| Giảm xuống 0,35 | 0,35 |
| Giảm xuống 0,40 | 0,40 |

---

### Bước 2: Lấy lương cơ bản

**Khi** nhân viên có lương cơ bản trong hệ thống,

**Thì** dùng giá trị đó.

**Khi** chưa có lương cơ bản,

**Thì** dùng 5.000.000 VND.

---

### Bước 3: Tính lương KPI

Lương KPI = lương cơ bản x hệ số

**Ví dụ:**
- Lương cơ bản: 5.000.000 VND
- Hệ số: 0,50
- Lương KPI: 5.000.000 x 0,50 = **2.500.000 VND**

---

### Bước 4: Áp dụng thưởng và khấu trừ doanh thu

**Khi** doanh thu KPI của nhân viên >= ngưỡng thưởng (9.000.000 VND),

**Thì** cộng thưởng 5.000.000 VND.

**Khi** nhân viên có khấu trừ doanh thu trong tháng này,

**Thì** trừ tổng khấu trừ.

**Khi** nhân viên có phụ cấp,

**Thì** cộng phụ cấp.

---

### Bước 5: Tính thuế thu nhập cá nhân

**Khi** tổng thu nhập (lương KPI + thưởng + phụ cấp - khấu trừ) >= 5.000.000 VND,

**Thì** thuế TNCN = 10% x thu nhập, làm tròn đến đơn vị VND gần nhất.

**Khi** thu nhập < 5.000.000 VND,

**Thì** thuế TNCN = 0.

---

### Bước 6: Tính lương thực nhận

Lương thực nhận = Lương KPI + thưởng + phụ cấp - khấu trừ - thuế TNCN

---

### Bước 7: Cộng nợ chuyển kỳ

**Khi** nhân viên còn nợ chưa thanh toán từ tháng trước,

**Thì** cộng vào lương tháng hiện tại dưới dạng trường nợ riêng.

**Lưu ý:** Nợ chuyển kỳ không trừ vào lương tháng này. Nó được ghi nhận riêng.

---

### Ví dụ: Lương tháng hiện tại

| Hạng mục | Giá trị |
|---|---|
| Lương cơ bản | 5.000.000 VND |
| Hệ số | 0,55 |
| Lương KPI | 2.750.000 VND |
| Doanh thu KPI | 12.000.000 VND (vượt ngưỡng 9M) |
| Thưởng | 5.000.000 VND |
| Phụ cấp | 2.000.000 VND |
| Khấu trừ | 1.000.000 VND |
| Thu nhập (KPI + thưởng + phụ cấp - khấu trừ) | 8.750.000 VND |
| Thuế TNCN (10%) | 875.000 VND |
| Lương thực nhận | 7.875.000 VND |
| Nợ chuyển kỳ | 3.000.000 VND (ghi nhận, không trừ) |

---

## Lương tháng trước (Chốt)

Khi tháng kết thúc, hệ thống tính lương thực sự cho tháng trước. Đây là số tiền thực sự thanh toán cho nhân viên.

### So sánh với tháng hiện tại

| Bước | Tháng hiện tại | Tháng trước |
|---|---|---|
| Dữ liệu giao dịch | Chưa đầy đủ (tháng chưa đóng) | Đầy đủ (tháng đã đóng) |
| Doanh thu KPI | Dựa trên deal hiện có | Dựa trên tất cả deal đã chốt |
| Phân bổ kỳ | Có thể thay đổi | Đã khóa |
| Lọc tháng GDTC | Có thể thay đổi | Đã khóa |

### Tính lương tháng trước (đơn giản hóa)

**Khi** tháng trước ở chế độ đơn giản hóa (kế toán nhập tay),

**Thì** lương = số tiền kế toán nhập, bất kể tính toán tự động.

**Khi** không ở chế độ đơn giản hóa,

**Thì** dùng quy trình Bước 1–7 đầy đủ, nhưng với dữ liệu hoàn chỉnh.

---

## Lương gross và thu nhập hoa hồng

Cho mỗi tháng đã chốt, hai giá trị bổ sung được báo cáo:

**Lương gross** = Lương KPI + thưởng + phụ cấp

**Thu nhập hoa hồng** = Tổng hoa hồng đã thu từ giao dịch tháng đó (doanh thu GDTC đã nhận tiền)

Hai giá trị này dùng để báo cáo và quyết toán thuế.
