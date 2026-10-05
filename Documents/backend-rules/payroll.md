# Payroll — Lương Sale (Nhân viên Kinh doanh)

> Công thức tính lương cho **nhân sự kinh doanh (sale)**. Mỗi nhân sự có 1 phiếu lương trong kỳ.

## Quy tắc

- Kỳ có trạng thái `Đã chốt lương` / `Đã thanh toán lương` → khóa, không cho sửa giao dịch.
- Kỳ được ghi đè: trạng thái cấp tháng (`payrollMonthStatus`) ưu tiên hơn trạng thái cấp nhân sự.
- Nhân sự `employee`/`teamManager` chỉ thấy thẻ tổng rút gọn.

## Công thức (hiện tại — `payrollForPerson`)

```
function payrollForPerson(person, month):
    // 1. Lấy metrics của nhân sự trong kỳ
    m = employeeMonthMetrics(person, month)

    // 2. Các chỉ tiêu cơ bản
    depositRevenue    = m.depositRevenue
    gdtcRevenue       = m.gdtcRevenue
    paidGdtcRevenue   = m.paidGdtcRevenue
    gdtcAfterVat      = m.netRevenue          // netRevenue từ metrics
    kpiRevenue        = personGdtcMonthKpiRevenue(person, month)

    // 3. Thưởng KPI
    kpiBonus = kpiRevenue >= kpiSettings.bonusThreshold
        ? kpiSettings.bonusAmount
        : 0

    // 4. Hệ số lương
    salaryCoef = person.salaryCoef

    // 5. Khấu trừ & ứng lương
    revenueDeduction = payrollDeductions[person.code] || 0
    salaryAdvance    = payrollAdvances[person.code] || 0

    // 6. DT GDTC đã thu sau khấu trừ
    paidGdtcAfterVat = max(0, m.paidNetRevenue − revenueDeduction)

    // 7. Thu nhập trước khi ứng
    incomeBeforeAdvance = max(0, round(paidGdtcAfterVat × salaryCoef + kpiBonus))

    // 8. Thu nhập trước thuế
    incomeBeforeTax = max(0, incomeBeforeAdvance − salaryAdvance)

    // 9. Thuế TNCN
    tax = incomeBeforeTax >= 5,000,000
        ? round(incomeBeforeTax × 0.10)
        : 0

    // 10. Thu nhập sau thuế
    netIncome = incomeBeforeTax − tax

    return {
        depositRevenue, gdtcRevenue, paidGdtcRevenue,
        gdtcAfterVat, paidGdtcAfterVat,
        revenueDeduction, salaryAdvance,
        incomeBeforeAdvance,
        kpiRevenue, kpiBonus, salaryCoef,
        incomeBeforeTax, tax, netIncome,
        deals: m.deals
    }
```

## Thứ tự tính (dependency chain)

```
metrics (paidNetRevenue)
  → paidGdtcAfterVat = max(0, paidNetRevenue − revenueDeduction)
    → incomeBeforeAdvance = max(0, round(paidGdtcAfterVat × salaryCoef + kpiBonus))
      → incomeBeforeTax = max(0, incomeBeforeAdvance − salaryAdvance)
        → tax = incomeBeforeTax ≥ 5tr ? round(×0.1) : 0
          → netIncome = incomeBeforeTax − tax
```

## Chi tiết từng bước

### Bước 1: DT GDTC đã thu sau khấu trừ

```
paidGdtcAfterVat = max(0, paidNetRevenue − revenueDeduction)
```

- `paidNetRevenue`: tổng `netRevenue` của giao dịch `Đã Thu HH` trong kỳ
- `revenueDeduction`: giá trị nhập tay bởi kế toán (lưu trong `payrollDeductions[code]`)
- Nếu kết quả âm → quy về 0

**Ví dụ**:
```
paidNetRevenue = 20,000,000
revenueDeduction = 3,000,000
paidGdtcAfterVat = max(0, 20,000,000 − 3,000,000) = 17,000,000
```

### Bước 2: Thưởng KPI

```
kpiBonus = kpiRevenue >= bonusThreshold ? bonusAmount : 0
```

- `kpiRevenue`: tổng `netRevenue` của giao dịch GDTC/Đã Thu HH trong tháng GDTC
- Mặc định: `bonusThreshold = 27,000,000`, `bonusAmount = 1,000,000`

**Ví dụ**:
```
kpiRevenue = 30,000,000 → kpiBonus = 1,000,000 (đạt)
kpiRevenue = 25,000,000 → kpiBonus = 0 (chưa đạt)
```

### Bước 3: Thu nhập trước khi ứng

```
incomeBeforeAdvance = max(0, round(paidGdtcAfterVat × salaryCoef + kpiBonus))
```

- `salaryCoef`: hệ số lương hiện tại (0.45 | 0.5 | 0.6 | 0.65 | 0.7)

**Ví dụ**:
```
paidGdtcAfterVat = 17,000,000
salaryCoef = 0.5
kpiBonus = 1,000,000
incomeBeforeAdvance = max(0, round(17,000,000 × 0.5 + 1,000,000))
                    = max(0, round(8,500,000 + 1,000,000))
                    = 9,500,000
```

### Bước 4: Thu nhập trước thuế

```
incomeBeforeTax = max(0, incomeBeforeAdvance − salaryAdvance)
```

- `salaryAdvance`: ứng lương (nhập tay bởi kế toán, lưu trong `payrollAdvances[code]`)

**Ví dụ**:
```
incomeBeforeAdvance = 9,500,000
salaryAdvance = 2,000,000
incomeBeforeTax = max(0, 9,500,000 − 2,000,000) = 7,500,000
```

### Bước 5: Thuế TNCN

```
tax = incomeBeforeTax >= 5,000,000 ? round(incomeBeforeTax × 0.10) : 0
```

- Ngưỡng: 5,000,000 VND
- Tỷ lệ: 10%

**Ví dụ**:
```
incomeBeforeTax = 7,500,000 → tax = round(7,500,000 × 0.1) = 750,000
incomeBeforeTax = 4,000,000 → tax = 0 (dưới ngưỡng)
```

### Bước 6: Thu nhập sau thuế

```
netIncome = incomeBeforeTax − tax
```

**Ví dụ**:
```
incomeBeforeTax = 7,500,000
tax = 750,000
netIncome = 7,500,000 − 750,000 = 6,750,000
```

## Ví dụ tổng hợp

```
Nhân sự: A001, salaryCoef = 0.5
Kỳ: 2026-07

Giao dịch trong kỳ:
  - TX001: Đã Thu HH, netRevenue = 6,750,000
  - TX002: Đã Thu HH, netRevenue = 4,500,000
  - TX003: GDTC, netRevenue = 3,000,000

paidNetRevenue  = 6,750,000 + 4,500,000 = 11,250,000 (chỉ Đã Thu HH)
kpiRevenue      = 6,750,000 + 4,500,000 + 3,000,000 = 14,250,000 (GDTC + Đã Thu HH)
revenueDeduction = 0
salaryAdvance    = 0

paidGdtcAfterVat    = max(0, 11,250,000 − 0) = 11,250,000
kpiBonus            = 14,250,000 < 27,000,000 → 0
incomeBeforeAdvance = max(0, round(11,250,000 × 0.5 + 0)) = 5,625,000
incomeBeforeTax     = max(0, 5,625,000 − 0) = 5,625,000
tax                 = round(5,625,000 × 0.1) = 562,500
netIncome           = 5,625,000 − 562,500 = 5,062,500
```

## Công thức cho tháng trước (`payrollForPersonAtMonth`)

> **Khác biệt**: Phiên bản tháng trước dùng `kpiRevenue` thay vì `paidNetRevenue`, bỏ qua khấu trừ/ứng lương.

```
function payrollForPersonAtMonth(person, month):
    kpiRevenue = personGdtcMonthKpiRevenue(person, month)
    kpiBonus   = kpiRevenue >= bonusThreshold ? bonusAmount : 0
    salaryCoef = person.salaryCoef

    incomeBeforeTax = max(0, round(kpiRevenue × salaryCoef + kpiBonus))
    tax             = incomeBeforeTax >= 5,000,000 ? round(incomeBeforeTax × 0.1) : 0
    netIncome       = incomeBeforeTax − tax

    return {
        depositRevenue: 0,
        gdtcAfterVat: kpiRevenue,
        paidGdtcAfterVat: kpiRevenue,
        revenueDeduction: 0,
        kpiRevenue, kpiBonus, salaryCoef,
        incomeBeforeTax, tax, netIncome,
        deals: 0
    }
```

> **Lưu ý**: Phiên bản này không có `revenueDeduction`, `salaryAdvance`, `incomeBeforeAdvance`. Dùng cho theo dõi doanh thu 12 tháng (tracking).

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| `paidGdtcAfterVat` | `max(0, paidNetRevenue − deduction)` | Khớp |
| `incomeBeforeAdvance` | `max(0, round(paidGdtcAfterVat × coef + kpiBonus))` | Khớp |
| `incomeBeforeTax` | `max(0, incomeBeforeAdvance − advance)` | Khớp |
| `tax` | `≥ 5tr ? round(×0.1) : 0` | Khớp |
| `netIncome` | `incomeBeforeTax − tax` | Khớp |

## Cross-references

- `metrics.md` — `paidNetRevenue`, `kpiRevenue` đầu vào
- `kpi.md` — `kpiBonus` từ `kpiSettings`
- `period.md` — kỳ dữ liệu quyết định giao dịch计入
- `team-manager-payroll.md` — dùng `incomeBeforeTax` làm tổng lương sale
