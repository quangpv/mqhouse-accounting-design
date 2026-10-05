# KPI & Hệ số lương

> Quy tắc tăng, giữ, hoặc giảm hệ số lương của nhân viên dựa trên hiệu quả KPI hàng tháng.

## Tổng quan

Mỗi nhân viên kinh doanh có một **hệ số lương** — một số (ví dụ 0,30, 0,45, 0,50...) nhân với lương cơ bản để xác định lương. Hệ số thay đổi dựa trên doanh thu ròng họ tạo ra trong tháng.

Hệ số hoạt động theo bậc thang. Mỗi bậc có ngưỡng doanh thu. Nếu nhân viên đạt hoặc vượt ngưỡng, họ được thăng bậc. Nếu không đạt, họ bị hạ bậc.

---

## Bảng bậc thang

| Bậc | Ngưỡng doanh thu KPI (VND) | Quy tắc thăng |
|---|---|---|
| 0,30 → 0,35 | 50.000.000 | Thăng nếu doanh thu >= 50M |
| 0,35 → 0,40 | 100.000.000 | Thăng nếu doanh thu >= 100M |
| 0,40 → 0,45 | 150.000.000 | Thăng nếu doanh thu >= 150M |
| 0,45 → 0,50 | 200.000.000 | Thăng nếu doanh thu >= 200M |
| 0,50 → 0,55 | 300.000.000 | Thăng nếu doanh thu >= 300M |
| 0,55 → 0,60 | 400.000.000 | Thăng nếu doanh thu >= 400M |
| 0,60 → 0,65 | 500.000.000 | Thăng nếu doanh thu >= 500M |
| 0,65 → 0,70 | 600.000.000 | Thăng nếu doanh thu >= 600M |

---

## Cách thăng bậc

**Khi** doanh thu KPI tháng của nhân viên **đạt hoặc vượt** ngưỡng cho bậc tiếp theo,

**Thì** hệ số được thăng lên bậc tiếp theo cho tháng sau.

**Ví dụ:**
- Hệ số hiện tại: 0,50
- Doanh thu KPI tháng này: 320.000.000 VND (>= ngưỡng 300M)
- Hệ số mới: **0,55**

---

## Cách giữ bậc

**Khi** doanh thu KPI tháng của nhân viên **dưới** ngưỡng thăng bậc hiện tại nhưng **ít nhất bằng nửa** ngưỡng đó,

**Thì** hệ số giữ nguyên.

**Ví dụ:**
- Hệ số hiện tại: 0,55
- Doanh thu KPI tháng này: 200.000.000 VND
- Ngưỡng thăng 0,55 → 0,60: 400.000.000 VND
- Nửa ngưỡng: 200.000.000 VND
- Doanh thu >= nửa ngưỡng: **Giữ 0,55**

---

## Cách hạ bậc

**Khi** doanh thu KPI tháng của nhân viên **dưới nửa** ngưỡng thăng bậc hiện tại,

**Thì** hệ số bị hạ xuống bậc phù hợp với doanh thu.

**Ví dụ:**
- Hệ số hiện tại: 0,55
- Doanh thu KPI tháng này: 100.000.000 VND
- Ngưỡng thăng 0,55 → 0,60: 400.000.000 VND
- Nửa ngưỡng: 200.000.000 VND
- Doanh thu < nửa ngưỡng: **Bị hạ**
- 100M phù hợp bậc 0,35: Hệ số mới = **0,35**

---

## Trường hợp đặc biệt

### Nhân viên mới (chưa có hệ số)

**Khi** nhân viên chưa có hệ số (tháng đầu tiên),

**Thì** hệ số bắt đầu = **0,45**.

### Hệ số 0,70 (bậc cao nhất)

**Khi** nhân viên đã ở 0,70,

**Thì** giữ 0,70 bất kể doanh thu (không thể lên cao hơn).

### Hệ số 0,30 (bậc thấp nhất)

**Khi** nhân viên ở 0,30 và doanh thu dưới ngưỡng đầu tiên (50M),

**Thì** giữ 0,30 (không thể xuống thấp hơn).

---

## Thời điểm đánh giá KPI

KPI được đánh giá vào cuối mỗi tháng. Hệ số có hiệu lực **tháng sau**.

**Ví dụ:**
- Doanh thu KPI tháng 6: 320.000.000 VND
- Hệ số tháng 6: 0,50
- Thăng lên 0,55 vào **ngày 01/07**
- Lương tháng 7 dùng 0,55

---

## Tóm tắt quyết định

1. Doanh thu >= ngưỡng thăng bậc tiếp theo? → **Thăng**
2. Doanh thu >= nửa ngưỡng bậc hiện tại? → **Giữ**
3. Doanh thu < nửa ngưỡng bậc hiện tại? → **Hạ** xuống bậc phù hợp
4. Nhân viên ở 0,70? → **Giữ 0,70** (không đổi)
5. Nhân viên ở 0,30 và dưới ngưỡng? → **Giữ 0,30** (không đổi)
