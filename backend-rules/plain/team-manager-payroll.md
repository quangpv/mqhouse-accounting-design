# Lương quản lý team

> Cách tính lương cho quản lý team dựa trên hiệu quả doanh thu của team.

## Tổng quan

Lương quản lý team dựa trên **tổng doanh thu ròng** của tất cả nhân viên trong team trong một tháng nhất định. Giao dịch của chính quản lý không tính vào doanh thu team.

---

## Bước 1: Lấy lương cơ bản

**Khi** quản lý có lương cơ bản trong hệ thống,

**Thì** dùng giá trị đó.

**Khi** chưa có lương cơ bản,

**Thì** dùng 5.000.000 VND.

---

## Bước 2: Xác định bậc lương

Tra cứu tổng doanh thu ròng của team trong tháng vào bảng bậc:

| Doanh thu ròng team (VND) | Bậc lương |
|---|---|
| Dưới 50.000.000 | 5.000.000 |
| 50.000.000 đến dưới 100.000.000 | 7.000.000 |
| 100.000.000 đến dưới 150.000.000 | 9.000.000 |
| 150.000.000 đến dưới 200.000.000 | 11.000.000 |
| 200.000.000 trở lên | 13.000.000 |

**Lưu ý:** Nếu không có nhân viên nào được phân bổ cho team, hoặc team không có giao dịch nào trong tháng, bậc lương bằng 0.

**Ví dụ:**
- Doanh thu ròng team: 120.000.000 VND
- Bậc lương: **9.000.000 VND**

---

## Bước 3: Tính lương gross

Lương gross = Lương cơ bản + Bậc lương

**Ví dụ:**
- Lương cơ bản: 5.000.000 VND
- Bậc lương: 9.000.000 VND
- Lương gross: 5.000.000 + 9.000.000 = **14.000.000 VND**

---

## Bước 4: Tính thuế thu nhập cá nhân

**Khi** lương gross >= 5.000.000 VND,

**Thì** thuế TNCN = 10% x lương gross, làm tròn đến đơn vị VND gần nhất.

**Ví dụ:**
- Lương gross: 14.000.000 VND
- Thuế TNCN: 14.000.000 x 0,10 = **1.400.000 VND**

---

## Bước 5: Tính lương thực nhận

Lương thực nhận = Lương gross - Thuế TNCN

---

## Ví dụ: Lương quản lý team đầy đủ

| Hạng mục | Giá trị |
|---|---|
| Lương cơ bản | 5.000.000 VND |
| Doanh thu ròng team | 120.000.000 VND |
| Bậc lương | 9.000.000 VND |
| Lương gross | 14.000.000 VND |
| Thuế TNCN (10%) | 1.400.000 VND |
| **Lương thực nhận** | **12.600.000 VND** |

---

## Chế độ đơn giản hóa

**Khi** lương ở chế độ đơn giản hóa (kế toán nhập tay),

**Thì** lương = số tiền kế toán nhập, bất kể tính toán trên.
