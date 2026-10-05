# Phiếu thu hoa hồng

> Cách tạo phiếu thu từ nhóm giao dịch, và ý nghĩa của hoa hồng ròng.

## Tổng quan

Phiếu thu đại diện cho hoa hồng mà nhân viên thực sự nhận được. Nó được tạo bằng cách nhóm các giao dịch đã thanh toán (trạng thái: "Da Thu HH").

---

## Cách tạo phiếu thu

### Bước 1: Xác định giao dịch đã thanh toán

**Khi** giao dịch đạt trạng thái "Da Thu HH",

**Thì** nó đủ điều kiện để gộp vào phiếu thu.

Các giao dịch có trạng thái khác ("Giao dich coc", "GDTC") **không** được đưa vào phiếu thu.

**Ví dụ:**
- Giao dịch A: Trạng thái "Da Thu HH" → **Đủ điều kiện**
- Giao dịch B: Trạng thái "GDTC" → **Không đủ điều kiện**
- Giao dịch C: Trạng thái "Giao dich coc" → **Không đủ điều kiện**

---

### Bước 2: Gộp theo kỳ hiển thị

**Khi** nhiều giao dịch đã thanh toán của cùng một nhân viên trong cùng một kỳ hiển thị,

**Thì** chúng được gộp thành một phiếu thu cho kỳ đó.

**Ví dụ:**
- Giao dịch A: Kỳ hiển thị = tháng 7/2026, trạng thái = Da Thu HH
- Giao dịch B: Kỳ hiển thị = tháng 7/2026, trạng thái = Da Thu HH
- Giao dịch C: Kỳ hiển thị = tháng 7/2026, trạng thái = GDTC (chưa thu)

Phiếu thu tháng 7/2026 gồm: Giao dịch A + Giao dịch B (C bị loại).

---

### Bước 3: Tính hoa hồng ròng

**Khi** tạo phiếu thu,

**Thì** hoa hồng ròng = tổng doanh thu GDTC của các giao dịch đã gộp trừ VAT, làm tròn đến đơn vị VND gần nhất.

**Khi** bất kỳ giao dịch nào trong nhóm có khấu trừ doanh thu,

**Thì** khấu trừ đó được trừ khỏi hoa hồng ròng.

**Công thức:**
Hoa hồng ròng = Tổng (doanh thu GDTC - VAT) cho từng giao dịch đã gộp - Tổng khấu trừ

**Ví dụ:**
- Giao dịch A: Doanh thu GDTC = 7.500.000 VND, VAT = 750.000 VND
- Giao dịch B: Doanh thu GDTC = 5.000.000 VND, VAT = 500.000 VND
- Tổng khấu trừ: 200.000 VND

Hoa hồng ròng = (7.500.000 - 750.000) + (5.000.000 - 500.000) - 200.000 = **11.050.000 VND**

---

### Bước 4: Gán số phiếu thu

Mỗi phiếu thu có số duy nhất dựa trên kỳ:

**Khi** kỳ là tháng 7/2026 và đây là phiếu thu đầu tiên của nhân viên trong kỳ đó,

**Thì** số phiếu thu là: [mã nhân viên]-07/2026-01

**Khi** đã có một phiếu thu cho tháng 7/2026,

**Thì** số phiếu thu tiếp theo là: [mã nhân viên]-07/2026-02

---

## Thông tin hiển thị trên phiếu thu

| Trường | Nguồn |
|---|---|
| Tên nhân viên | Từ hồ sơ nhân viên |
| Mã nhân viên | Từ hồ sơ nhân viên |
| Kỳ (tháng/năm) | Kỳ hiển thị |
| Giao dịch GDTC | Danh sách giao dịch đã gộp |
| Tổng doanh thu GDTC | Tổng doanh thu GDTC của tất cả giao dịch đã gộp |
| Tổng VAT | Tổng VAT của tất cả giao dịch đã gộp |
| Tổng khấu trừ | Tổng khấu trừ doanh thu trong kỳ |
| **Hoa hồng ròng** | GDTC - VAT - khấu trừ |

---

## Khi phiếu thu thay đổi

**Khi** trạng thái giao dịch thay đổi từ "Da Thu HH" về trạng thái trước đó,

**Thì** phiếu thu được tính lại (giao dịch đó bị xóa khỏi nhóm).

**Khi** kỳ hiển thị của giao dịch thay đổi,

**Thì** nó chuyển sang nhóm phiếu thu khác.

---

## Ví dụ: Luồng phiếu thu đầy đủ

1. Tháng 7/2026: Ba giao dịch được tạo và phân bổ cho nhân viên E001.
2. 15/07: Giao dịch A đạt "Da Thu HH". Doanh thu GDTC = 7.500.000 VND.
3. 22/07: Giao dịch B đạt "Da Thu HH". Doanh thu GDTC = 5.000.000 VND.
4. 30/07: Giao dịch C vẫn ở "GDTC" (chưa thu).
5. Cuối tháng 7: Phiếu thu E001-07/2026-01 được tạo:
   - Giao dịch GDTC: A, B
   - Doanh thu GDTC: 12.500.000 VND
   - VAT: 1.250.000 VND
   - Hoa hồng ròng: 11.250.000 VND
6. 05/08: Giao dịch C đạt "Da Thu HH". Phiếu thu mới E001-07/2026-02 được tạo:
   - Doanh thu GDTC: 5.000.000 VND
   - VAT: 500.000 VND
   - Hoa hồng ròng: 4.500.000 VND
