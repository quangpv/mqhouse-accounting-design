# Lương quản lý khu vực

> Cách tính lương cho quản lý khu vực, bao gồm lương cố định, hiệu quả team, chia lợi nhuận, và quyết toán chuyển khu vực.

## Tổng quan

Lương quản lý khu vực gồm 4 thành phần:
1. **Lương cố định** — lương cơ bản cộng bậc thưởng cố định
2. **Thưởng hiệu quả team** — dựa trên tổng doanh thu ròng khu vực
3. **Chia lợi nhuận** — phần trăm lợi nhuận ròng khu vực theo quý
4. **Quyết toán chuyển khu vực** — khi deal được chuyển giữa các khu vực

---

## Phần 1: Lương cố định

### Lương cơ bản

**Khi** quản lý có lương cơ bản trong hệ thống,

**Thì** dùng giá trị đó.

**Khi** chưa có lương cơ bản,

**Thì** dùng 10.000.000 VND.

### Bậc thưởng

Bậc thưởng dựa trên số **nhân viên hoạt động** trong khu vực (có giao dịch trong 3 tháng gần nhất, không tính quản lý):

| Nhân viên hoạt động | Bậc thưởng |
|---|---|
| 1 đến 14 | 5.000.000 VND |
| 15 đến 29 | 10.000.000 VND |
| 30 đến 49 | 15.000.000 VND |
| 50 đến 74 | 20.000.000 VND |
| 75 đến 99 | 25.000.000 VND |
| 100 trở lên | 30.000.000 VND |

**Ví dụ:**
- Nhân viên hoạt động: 35
- Bậc thưởng: **15.000.000 VND**

### Tổng lương cố định

Lương cố định = Lương cơ bản + Bậc thưởng

---

## Phần 2: Thưởng hiệu quả team

**Khi** tổng doanh thu ròng team (không tính giao dịch của chính quản lý) >= 200.000.000 VND trong một tháng,

**Thì** quản lý nhận thưởng một lần 5.000.000 VND cho tháng đó.

**Khi** doanh thu < 200.000.000 VND,

**Thì** không có thưởng hiệu quả.

---

## Phần 3: Chia lợi nhuận

Chia lợi nhuận tính theo quý (mỗi 3 tháng). Quản lý khu vực nhận phần trăm lợi nhuận ròng khu vực.

### Tính lợi nhuận ròng

Lợi nhuận ròng = Tổng doanh thu GDTC của tất cả nhân viên trong khu vực (cho quý) - Tổng chi phí của khu vực (cho quý)

**Doanh thu GDTC** chỉ bao gồm giao dịch có trạng thái "GDTC" hoặc "Da Thu HH", và tháng GDTC nằm trong quý.

**Chi phí** bao gồm:
- Chi phí lương cho tất cả nhân viên trong khu vực
- Thưởng đã trả cho nhân viên
- Chi phí overhead phân bổ cho khu vực

### Phần trăm chia lợi nhuận

Phần trăm dựa trên lợi nhuận ròng theo quý của khu vực:

| Lợi nhuận ròng quý (VND) | Phần trăm chia |
|---|---|
| Dưới 50.000.000 | 0% |
| 50.000.000 đến dưới 200.000.000 | 5% |
| 200.000.000 đến dưới 400.000.000 | 7% |
| 400.000.000 đến dưới 600.000.000 | 10% |
| 600.000.000 đến dưới 800.000.000 | 12% |
| 800.000.000 trở lên | 15% |

**Ví dụ:**
- Doanh thu GDTC quý: 1.500.000.000 VND
- Chi phí quý: 800.000.000 VND
- Lợi nhuận ròng: 700.000.000 VND
- Phần trăm chia: 12%
- Chia lợi nhuận: 700.000.000 x 0,12 = **84.000.000 VND**

---

## Phần 4: Quyết toán chuyển khu vực

Khi deal được chuyển từ khu vực này sang khu vực khác, quyết toán đảm bảo khu vực đúng được ghi nhận.

### Cách hoạt động

**Khi** deal được chuyển từ Khu vực A sang Khu vực B,

**Thì** doanh thu GDTC được ghi nhận cho Khu vực A giảm đi số tiền ban đầu.

**Và** doanh thu GDTC được ghi nhận cho Khu vực B tăng cùng số tiền.

**Khi** chuyển xảy ra trong cùng một quý,

**Thì** quyết toán được tính ngay trong lợi nhuận quý hiện tại.

**Khi** chuyển trải dài nhiều quý,

**Thì** quyết toán được áp dụng trong quý mà chuyển xảy ra.

---

## Tổng lương

Lương tổng = Lương cố định + Thưởng hiệu quả (nếu đạt) + Chia lợi nhuận (hàng quý)

**Ví dụ:**
- Lương cố định: 25.000.000 VND (10M cơ bản + 15M bậc thưởng)
- Thưởng hiệu quả: 5.000.000 VND (doanh thu team vượt 200M)
- Chia lợi nhuận: 84.000.000 VND (hàng quý)
- **Tổng lương quý: 114.000.000 VND**

---

## Chế độ đơn giản hóa

**Khi** lương ở chế độ đơn giản hóa (kế toán nhập tay),

**Thì** lương = số tiền kế toán nhập, bất kể tính toán trên.
