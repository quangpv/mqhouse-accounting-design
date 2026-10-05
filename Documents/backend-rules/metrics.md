# Metrics — Tổng hợp doanh thu

> Cách tổng hợp doanh thu từ nhiều giao dịch. Dùng cho dashboard, bảng lương, xếp hạng.

## Hàm `transactionMetrics`

Tính tổng các chỉ tiêu từ danh sách giao dịch theo kỳ:

```
function transactionMetrics(rows, month):
    result = {
        dealCount:        0,
        depositRevenue:   0,
        gdtcRevenue:      0,
        gdtcVat:          0,
        netRevenue:       0,
        paidGdtcRevenue:  0,
        paidVat:          0,
        paidNetRevenue:   0,
        kpiRevenue:       0,
    }

    for each tx in rows:
        // 1. Đếm giao dịch (deal units)
        result.dealCount += dealUnits(tx)
        // dealUnits = isCancel ? 0 : ratio (mặc định 1)

        // 2. Doanh thu cọc — tất cả giao dịch (trừ hủy)
        result.depositRevenue += tx.depositRevenue

        // 3. Doanh thu GDTC — chỉ GDTC + Đã Thu HH
        if isGdtcStatus(tx) || isPaidStatus(tx):
            result.gdtcRevenue += tx.gdtcRevenue
            result.gdtcVat     += tx.vat
            result.netRevenue  += tx.netRevenue

        // 4. Doanh thu đã thu — chỉ Đã Thu HH
        if isPaidStatus(tx):
            result.paidGdtcRevenue += tx.gdtcRevenue
            result.paidVat         += tx.vat
            result.paidNetRevenue  += tx.netRevenue

        // 5. KPI — GDTC + Đã Thu HH, cùng kỳ hiển thị
        if (isGdtcStatus(tx) || isPaidStatus(tx)) && displayPeriodMonth(tx) === month:
            result.kpiRevenue += tx.netRevenue

    return result
```

## Ý nghĩa từng chỉ tiêu

| Chỉ tiêu | Ý nghĩa | Giao dịch计入 |
|---|---|---|
| `dealCount` | Số giao dịch (theo ratio) | Tất cả (trừ hủy) |
| `depositRevenue` | Tổng doanh thu cọc | Tất cả giao dịch (trừ hủy) |
| `gdtcRevenue` | Tổng GDTC | GDTC + Đã Thu HH |
| `netRevenue` | Tổng doanh thu thuần | GDTC + Đã Thu HH |
| `paidGdtcRevenue` | Tổng GDTC đã thu | Chỉ Đã Thu HH |
| `paidNetRevenue` | Tổng đã thu (sau VAT) | Chỉ Đã Thu HH |
| `kpiRevenue` | Doanh thu KPI theo kỳ | GDTC + Đã Thu HH, trong kỳ |

## Hàm `gdtcMonthKpiRevenue`

Tính doanh thu KPI theo tháng GDTC (dùng cho lương):

```
function gdtcMonthKpiRevenue(rows, month):
    return rows
        .filter(tx => (isGdtcStatus(tx) || isPaidStatus(tx)) && tx.gdtcMonth === month)
        .sum(tx => tx.netRevenue)
```

- **Input**: danh sách giao dịch, tháng (`YYYY-MM`)
- **Output**: tổng `netRevenue` của giao dịch GDTC/Đã Thu HH có `gdtcMonth` trùng tháng

**Ví dụ**:
```
Giao dịch A: dealType="GDTC", gdtcMonth="2026-07", netRevenue=6,750,000
Giao dịch B: dealType="Đã Thu HH", gdtcMonth="2026-07", netRevenue=4,500,000
Giao dịch C: dealType="GDTC", gdtcMonth="2026-06", netRevenue=3,000,000

gdtcMonthKpiRevenue(month="2026-07") = 6,750,000 + 4,500,000 = 11,250,000
```

## Hàm `personGdtcMonthKpiRevenue`

Doanh thu KPI của **một nhân sự** trong tháng:

```
function personGdtcMonthKpiRevenue(person, month):
    personTx = transactions.filter(tx => tx.employeeCode === person.code)
    return gdtcMonthKpiRevenue(personTx, month)
```

## Hàm `employeeMonthMetrics`

Metrics đầy đủ của một nhân sự trong một tháng:

```
function employeeMonthMetrics(person, month):
    monthTx = transactions.filter(tx =>
        tx.employeeCode === person.code &&
        displayPeriodMonth(tx) === month
    )
    metrics = transactionMetrics(monthTx, month)
    kpiRevenue = personGdtcMonthKpiRevenue(person, month)
    return { ...metrics, kpiRevenue, deals: metrics.dealCount }
```

**Ví dụ**:
```
Nhân sự: A001
Kỳ: 2026-07

Giao dịch trong kỳ:
  - TX001: employeeCode="A001", displayPeriodMonth="2026-07", dealType="Đã Thu HH", netRevenue=6,750,000, ratio=1
  - TX002: employeeCode="A001", displayPeriodMonth="2026-07", dealType="Đã Thu HH", netRevenue=4,500,000, ratio=1
  - TX003: employeeCode="A001", displayPeriodMonth="2026-07", dealType="GDTC", netRevenue=3,000,000, ratio=1
  - TX004: employeeCode="A002", displayPeriodMonth="2026-07", dealType="Đã Thu HH", netRevenue=5,000,000, ratio=1

Kết quả:
  dealCount       = 3 (chỉ TX001, TX002, TX003 — của A001)
  depositRevenue  = sum depositRevenue của A001
  gdtcRevenue     = sum gdtcRevenue của A001 (GDTC + Đã Thu HH)
  paidNetRevenue  = 6,750,000 + 4,500,000 = 11,250,000 (chỉ Đã Thu HH)
  kpiRevenue      = 6,750,000 + 4,500,000 + 3,000,000 = 14,250,000
```

## So sánh với contract

| Chỉ tiêu | `types.md` (contract) | `app.js` (prototype) | Ghi chú |
|---|---|---|---|
| `kpiRevenue` | `gdtcRevenue` của giao dịch trong tháng GDTC | `netRevenue` của giao dịch GDTC/Đã Thu HH trong tháng GDTC | **Khác**: contract dùng `gdtcRevenue`, prototype dùng `netRevenue`. Prototype đang chạy thực tế. |
| `depositRevenue` | Tổng `depositRevenue` | Tổng `depositRevenue` | Khớp |

> **Lưu ý**: Nếu backend theo contract, `kpiRevenue` sẽ khác prototype. Cần xác nhận lại nguồn truth.

## Cross-references

- `transaction.md` — công thức từng giao dịch
- `payroll.md` — dùng `paidNetRevenue`, `kpiRevenue` để tính lương
- `period.md` — quy tắc `displayPeriodMonth`
- `team-manager-payroll.md` — dùng `paidNetRevenue` của team
- `region-manager-payroll.md` — dùng `paidNetRevenue` của khu vực
