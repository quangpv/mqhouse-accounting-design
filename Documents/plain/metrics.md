# Tổng hợp doanh thu

> Cách gộp số tiền từ từng giao dịch thành tổng cho dashboard, lương, và xếp hạng.

## 7 chỉ tiêu doanh thu

| Chỉ tiêu | Ý nghĩa | Loại giao dịch tính |
|---|---|---|
| **Số lượng giao dịch** | Số lượng deal (cộng dồn theo tỷ lệ) | Tất cả giao dịch chưa hủy |
| **Doanh thu đặt cọc** | Tổng doanh thu đặt cọc | Tất cả giao dịch chưa hủy |
| **Doanh thu GDTC** | Tổng doanh thu GDTC | Chỉ "GDTC" và "Da Thu HH" |
| **Doanh thu ròng** | Tổng doanh thu ròng (sau VAT) | Chỉ "GDTC" và "Da Thu HH" |
| **Doanh thu GDTC đã thu** | Tổng doanh thu GDTC đã nhận tiền | Chỉ "Da Thu HH" |
| **Doanh thu ròng đã thu** | Tổng doanh thu ròng đã nhận tiền | Chỉ "Da Thu HH" |
| **Doanh thu KPI** | Doanh thu dùng để đánh giá KPI | "GDTC" hoặc "Da Thu HH", đúng tháng |

**Lưu ý:** Giao dịch "Giao dich coc" **không** tính vào doanh thu GDTC, doanh thu ròng, hay doanh thu KPI. Chúng chỉ tính vào doanh thu đặt cọc và số lượng giao dịch.

---

## Doanh thu KPI theo tháng GDTC

Có một quy tắc đặc biệt cho doanh thu KPI dùng trong tính lương:

**Khi** tính doanh thu KPI cho một tháng cụ thể,

**Thì** chỉ tính doanh thu ròng của các giao dịch có **tháng GDTC** trùng khớp (không phải tháng hiển thị).

**Ví dụ:**
- Giao dịch A: Tháng GDTC = tháng 7/2026, doanh thu ròng = 6.750.000 VND
- Giao dịch B: Tháng GDTC = tháng 7/2026, doanh thu ròng = 4.500.000 VND
- Giao dịch C: Tháng GDTC = tháng 6/2026, doanh thu ròng = 3.000.000 VND

Doanh thu KPI tháng 7/2026 = 6.750.000 + 4.500.000 = **11.250.000 VND**
(Giao dịch C bị loại vì tháng GDTC là tháng 6, không phải tháng 7.)

---

## Chỉ tiêu theo nhân viên

**Khi** tính chỉ tiêu cho một nhân viên cụ thể trong một tháng cụ thể,

**Thì** chỉ tính các giao dịch mà nhân viên đó là nhân viên kinh doanh được phân bổ **và** kỳ hiển thị của giao dịch trùng với tháng mục tiêu.

Doanh thu KPI của nhân viên trong tháng đó tuân theo quy tắc tháng GDTC nói trên.

---

## Sự khác biệt quan trọng: Kỳ hiển thị vs Tháng GDTC

- **Kỳ hiển thị**: Xác định giao dịch xuất hiện trong tháng nào của báo cáo và dashboard.
- **Tháng GDTC**: Xác định tháng nào tính vào KPI của nhân viên cho mục đích lương.

Hai giá trị này có thể khác nhau. Ví dụ, một deal hoàn thành trong tháng 6 nhưng hoa hồng được thu trong tháng 7 sẽ xuất hiện trong kỳ hiển thị tháng 7, nhưng tháng GDTC là tháng 6.
