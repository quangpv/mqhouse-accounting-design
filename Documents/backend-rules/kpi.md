# KPI & Hệ số lương — Quy tắc tăng/giữ/mất bậc

> Quy tắc quản lý **hệ số lương (HSL)**: tăng bậc, duy trì, mất bậc, đề xuất nghỉ việc.

## Hệ số lương hiện tại

```
SalaryCoef = [0.45, 0.5, 0.6, 0.65, 0.7]
```

- Bậc cao nhất: 0.7 (không có bậc tiếp theo)
- Bậc mặc định khi tạo mới: 0.45

## Cấu hình (`kpiSettings`)

```
kpiSettings = {
    bonusThreshold:  27,000,000,     // ngưỡng thưởng KPI
    bonusAmount:     1,000,000,      // số tiền thưởng
    raiseRules: {
        ".45": { next: 0.5,  threshold: 20,000,000,  months: 2 },
        ".5":  { next: 0.6,  threshold: 30,000,000,  months: 2 },
        ".6":  { next: 0.7,  threshold: 150,000,000, months: 6 },
        ".7":  { next: "",   threshold: 0,           months: 0 },
    },
    maintainRules: {
        ".45": { threshold: 10,000,000, months: 2 },
        ".5":  { threshold: 15,000,000, months: 2 },
        ".6":  { threshold: 20,000,000, months: 2 },
        ".7":  { threshold: 25,000,000, months: 2 },
    },
    basicFailThreshold: 10,000,000,
    basicFailMonths:    2,
}
```

## Hàm `coefPlan`

Xác định kế hoạch tăng/giữ cho một bậc HSL:

```
function coefPlan(coef):
    key = String(coef).replace(/^0/, "")    // 0.45 → ".45"
    rule = kpiSettings.raiseRules[key]
    maintain = kpiSettings.maintainRules[key]

    return {
        current:          coef,
        next:             rule.next,
        threshold:        rule.threshold,
        months:           (coef === 0.6 && rule.next === 0.7)
                            ? HSL_06_TO_07_REVIEW_MONTHS   // 6 tháng
                            : KPI_REVIEW_MONTHS,            // 2 tháng
        maintainThreshold: maintain.threshold,
        maintainMonths:    KPI_REVIEW_MONTHS,               // 2 tháng
    }
```

**Bảng tham chiếu:**

| Bậc hiện tại | Bậc tiếp theo | Ngưỡng tăng | Số tháng xét | Ngưỡng duy trì |
|---|---|---|---|---|
| 0.45 | 0.5 | 20,000,000 | 2 | 10,000,000 |
| 0.5 | 0.6 | 30,000,000 | 2 | 15,000,000 |
| 0.6 | 0.7 | 150,000,000 | 6 | 20,000,000 |
| 0.7 | — | — | — | 25,000,000 |

> ⚠️ **CHƯA XÁC ĐỊNH — cần quyết định nghiệp vụ: ngưỡng duy trì của bậc `0.65`.**
>
> `0.65` là một bậc hợp lệ (`SalaryCoef` ở trên, bộ lọc `0.65-0.7` trong
> `employees.md`, quick filter `HSL 0.65` trong prototype) và đang được gán cho nhân sự thật,
> nhưng **`maintainRules` không có key `.65`** và `maintainReviewForPerson` cũng **không có nhánh
> `coef === 0.65`**.
>
> Hệ quả hiện tại: nhân sự ở bậc `0.65` không bao giờ bị xét mất bậc —
> `maintain.threshold` là `undefined` nên `total < undefined` luôn sai, rơi xuống
> `return { qualified: true, ... }`. Họ bị coi là đạt duy trì vô điều kiện.
>
> Cần PO/HR chốt: (1) ngưỡng duy trì cho `0.65`, (2) khi không đạt thì hạ về bậc nào
> (`0.6`? `0.5`? `0.45`?), (3) có cần thêm `raiseRules['.65']` (lên `0.7`) không — hiện `0.65`
> cũng không có đường tăng bậc.
>
> Chưa tự đặt giá trị để tránh ảnh hưởng lương thật. Xem `backend/src/data/repositories/settings_repo.py`
> (`maintain_rules`) cho đến khi có quyết định.

## Quy tắc tăng bậc (Raise)

```
function eligibleKpiWindow(person, threshold, count, startMonth, endMonth):
    months = kpiWindowMonths(endMonth, count)
    eligibleMonths = months.filter(m => m >= startMonth)
    total = eligibleMonths.sum(m => kpiForPersonMonth(person, m))

    return {
        qualified: eligibleMonths.length === count && total >= threshold,
        total,
        months: eligibleMonths,
        endMonth,
    }
```

- **Điều kiện**: Đủ số tháng trong cửa sổ VÀ tổng KPI ≥ ngưỡng
- **Cửa sổ 2 tháng** (0.45→0.5, 0.5→0.6): 2 tháng liên tiếp trước tháng hiện tại
- **Cửa sổ 6 tháng** (0.6→0.7): 6 tháng liên tiếp

**Ví dụ**:
```
Nhân sự: A001, salaryCoef = 0.45, salaryCoefSince = "2026-01"
Kỳ hiện tại: 2026-07

Cửa sổ 2 tháng: ["2026-06", "2026-07"]
KPI tháng 06: 12,000,000
KPI tháng 07: 15,000,000
Tổng: 27,000,000 ≥ threshold 20,000,000 → qualified = true

→ Đề xuất: tăng từ 0.45 lên 0.5
```

## Quy tắc duy trì (Maintain)

```
function maintainReviewForPerson(person, plan):
    months = kpiWindowMonths(selectedPayrollMonth(), plan.maintainMonths || 2)
        .filter(m => m >= (person.salaryCoefSince || monthFromDate(person.startDate)))

    total = months.sum(m => kpiForPersonMonth(person, m))

    if months.length !== (plan.maintainMonths || 2):
        return { qualified: true, total, months, action: "" }

    // Kiểm tra theo bậc
    coef = person.salaryCoef
    if coef === 0.45 && total < 10,000,000:
        return { qualified: false, total, months, action: "Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc" }
    if coef === 0.5 && total < 15,000,000:
        return { qualified: false, total, months, action: "Không đạt KPI duy trì, đề xuất về HSL 0.45", dropTo: 0.45 }
    if coef === 0.6 && total < 20,000,000:
        if total >= 10,000,000:
            return { qualified: false, total, months, action: "Không đạt KPI duy trì, đề xuất về HSL 0.5", dropTo: 0.5 }
        else:
            return { qualified: false, total, months, action: "Không đạt KPI cơ bản, đề xuất về HSL 0.45", dropTo: 0.45 }
    if coef === 0.7 && total < 25,000,000:
        if total >= 10,000,000:
            return { qualified: false, total, months, action: "Không đạt KPI duy trì, đề xuất về HSL 0.5", dropTo: 0.5 }
        else:
            return { qualified: false, total, months, action: "Không đạt KPI cơ bản, đề xuất về HSL 0.45", dropTo: 0.45 }

    return { qualified: true, total, months, action: "" }
```

**Ví dụ duy trì thành công**:
```
Nhân sự: B002, salaryCoef = 0.5, salaryCoefSince = "2026-01"
Kỳ hiện tại: 2026-07

Cửa sổ 2 tháng: ["2026-06", "2026-07"]
KPI tháng 06: 8,000,000
KPI tháng 07: 9,000,000
Tổng: 17,000,000 >= ngưỡng duy trì 15,000,000 → qualified = true, action = ""
→ Kết quả: Giữ HSL 0.5
```

**Ví dụ duy trì thất bại (mất bậc)**:
```
Nhân sự: C003, salaryCoef = 0.6, salaryCoefSince = "2026-01"
Kỳ hiện tại: 2026-07

Cửa sổ 2 tháng: ["2026-06", "2026-07"]
KPI tháng 06: 6,000,000
KPI tháng 07: 7,000,000
Tổng: 13,000,000 < ngưỡng duy trì 20,000,000
Tổng >= 10,000,000 → qualified = false, dropTo = 0.5
→ Kết quả: Đề xuất hạ từ 0.6 xuống 0.5
```

**Logic mất bậc:**

| Bậc | Tổng KPI < ngưỡng | Hành động |
|---|---|---|
| 0.45 | < 10,000,000 | Đề xuất Nghỉ Việc |
| 0.5 | < 15,000,000 | Về 0.45 |
| 0.6 | < 20,000,000 & ≥ 10,000,000 | Về 0.5 |
| 0.6 | < 10,000,000 | Về 0.45 |
| 0.7 | < 25,000,000 & ≥ 10,000,000 | Về 0.5 |
| 0.7 | < 10,000,000 | Về 0.45 |

## Quy tắc KPI cơ bản (Basic Fail)

```
under10TwoMonths = basicMonths.length === kpiSettings.basicFailMonths
    && basicTotal < kpiSettings.basicFailThreshold
```

- Nếu nhân sự **bậc 0.45** có KPI dưới 10,000,000 trong 2 tháng liên tiếp → đề xuất nghỉ việc.

**Ví dụ**:
```
Nhân sự: D004, salaryCoef = 0.45, salaryCoefSince = "2026-01"
Kỳ hiện tại: 2026-07

Cửa sổ 2 tháng: ["2026-06", "2026-07"]
KPI tháng 06: 5,000,000
KPI tháng 07: 4,000,000
Tổng: 9,000,000 < basicFailThreshold 10,000,000
Số tháng: 2 = basicFailMonths 2

→ under10TwoMonths = true
→ action: "Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc"
```

## Hàm `hrReviewForPerson`

Tổng hợp đánh giá HR cho một nhân sự:

```
function hrReviewForPerson(person):
    plan = coefPlan(person.salaryCoef)
    raise = eligibleKpiWindow(person, plan.threshold, plan.months, ...)
    maintain = maintainReviewForPerson(person, plan)
    under10TwoMonths = ...

    canIncrease = !!plan.next && raise.qualified

    action = canIncrease
        ? "Đề xuất tăng hệ số X → Y"
        : maintain.action || (under10TwoMonths && coef === 0.45
            ? "Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc"
            : "Theo dõi tiếp")

    return { ..., canIncrease, action, tone, status }
```

## Duyệt tăng hệ số

```
function approveRaise(person):
    // Chỉ duyệt khi canIncrease = true
    person.salaryCoef = plan.next
    person.salaryCoefSince = currentMonth
    person.kpiTarget = coefPlan(plan.next).threshold
    person.salaryHistory.push({
        month: currentMonth,
        coef: plan.next,
        note: "Duyệt tăng hệ số từ X lên Y"
    })
    hrActions[person.code] = "Chờ duyệt"  // reset vòng đánh giá
```

## `kpiTarget` trên Employee

```
kpiTarget = coefPlan(salaryCoef).threshold
```

- Khi thay đổi `kpiSettings` → tính lại `kpiTarget` cho **mọi nhân sự**.

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| Raise rules | Khớp | Khớp |
| Maintain rules | Khớp | Khớp |
| 0.6→0.7 window | 6 tháng | 6 tháng (`HSL_06_TO_07_REVIEW_MONTHS`) |
| Basic fail | 0.45 + 2 tháng < 10tr → nghỉ việc | Khớp |

## Cross-references

- `payroll.md` — `kpiBonus` dùng `kpiSettings.bonusThreshold`
- `defaults.md` — giá trị mặc định `kpiSettings`
- `region-manager-payroll.md` — không ảnh hưởng trực tiếp
