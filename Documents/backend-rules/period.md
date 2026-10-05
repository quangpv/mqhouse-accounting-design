# Period — Quy tắc gán kỳ dữ liệu

> Quy tắc xác định **kỳ hiển thị** (`displayPeriodMonth`) của mỗi giao dịch. Kỳ dữ liệu quyết định giao dịch thuộc tháng nào trong bảng lương, báo cáo.

## Kỳ dữ liệu

- Kỳ dữ liệu là `Month = "YYYY-MM"`, e.g. `"2026-07"`.
- Người dùng chọn kỳ (5 năm: năm hiện tại ± 2).
- "Hôm nay" có thể ghi đè để kiểm thử (`window.__mqhouseToday`).

## Quy tắc gán kỳ hiển thị (`displayPeriodMonth`)

```
function displayPeriodMonth(tx):
    // Ưu tiên 1: Nếu đã thu hoa hồng → kỳ của commissionDate
    if isCommissionCollected(tx) && tx.commissionDate:
        return monthFromDate(tx.commissionDate)

    // Ưu tiên 2: Nếu có gdtcMonth → dùng gdtcMonth
    txMonth = transactionMonth(tx)  // monthFromDate(tx.actualGdtcDate || tx.depositDate || "")
    if tx.gdtcMonth:
        txMonth = tx.gdtcMonth

    // Ưu tiên 3: Nếu giao dịch ở kỳ trước kỳ mở và kỳ mở đã mở → tự chuyển vào kỳ mở
    openMonth = openAccountingMonth()
    if txMonth < openMonth && isMonthOpened(openMonth):
        return openMonth

    return txMonth
```

## Thứ tự ưu tiên

```
1. commissionDate (nếu đã thu HH)     → kỳ của ngày thu
2. gdtcMonth / actualGdtcDate          → kỳ GDTC thực tế
3. openMonth override                  → kỳ mở hiện tại (nếu kỳ trước đã mở)
4. depositDate (fallback)              → kỳ ngày cọc
```

## Ví dụ

| Tình huống | commissionDate | gdtcMonth | openMonth | displayPeriodMonth |
|---|---|---|---|---|
| Đã thu HH ngày 15/07/2026 | 2026-07-15 | 2026-06 | 2026-07 | **2026-07** (theo commissionDate) |
| GDTC tháng 06, chưa thu | — | 2026-06 | 2026-07 | **2026-06** (theo gdtcMonth) |
| Cọc tháng 05, chưa GDTC, kỳ 06 đã mở | — | — | 2026-06 | **2026-06** (openMonth override) |
| Cọc tháng 05, chưa GDTC, kỳ 05 chưa mở | — | — | 2026-06 | **2026-05** (theo depositDate) |

## Hàm phụ trợ

```
function monthFromDate(dateValue):
    return dateValue ? String(dateValue).slice(0, 7) : ""

function transactionMonth(tx):
    return monthFromDate(tx.actualGdtcDate || tx.depositDate || "")

function isCommissionCollected(tx):
    return isPaidStatus(tx)  // dealType === "Đã Thu HH"
```

## Chuyển kỳ cuối tháng

- Job nền cuối tháng ghi nhận kỳ mở mới.
- Khi kỳ mở mới được tạo, mọi giao dịch ở kỳ trước kỳ mở **tự động chuyển vào kỳ mở** (nếu kỳ trước đã mở).

## Ảnh hưởng

- `displayPeriodMonth` quyết định giao dịch xuất hiện trong **bảng lương tháng nào**.
- Ảnh hưởng đến `kpiRevenue`, `paidNetRevenue`, `incomeBeforeTax` của nhân sự trong kỳ.

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| Logic | Khớp | Khớp |
| Ghi chú | Mô tả bằng ngôn ngữ tự nhiên | Implement bằng code |

## Cross-references

- `metrics.md` — dùng `displayPeriodMonth` để lọc giao dịch theo kỳ
- `payroll.md` — dùng kỳ để tính lương
- `alerts.md` — cảnh báo quá hạn dựa trên kỳ hiện tại
