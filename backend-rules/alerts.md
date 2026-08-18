# Alerts — Cảnh báo giao dịch

> 3 nhóm cảnh báo cho kế toán: thiếu thông tin, quá hạn thanh toán, quá hạn GDTC.

## Hàm `daysLate`

```
function daysLate(dateValue, graceDays):
    if !dateValue: return 0
    due = new Date(dateValue)
    if isNaN(due.getTime()): return 0
    now = currentAccountingDate()     // có thể ghi đè để test
    return floor((now − due) / 86400000) − graceDays
```

- Kết quả > 0 → quá hạn.
- Kết quả ≤ 0 → chưa quá hạn (hoặc trong thời gian ân hạn).

## Hàm `overdueNotes`

```
function overdueNotes(tx):
    notes = []
    gdtcLate = daysLate(tx.expectedGdtcDate, 15)
    payLate  = daysLate(tx.paymentDueDate, 1)

    if gdtcLate > 0 && !tx.actualGdtcDate:
        notes.push(`Quá hạn GDTC ${gdtcLate} ngày`)
    if payLate > 0 && !isCommissionCollected(tx):
        notes.push(`Quá hạn thanh toán ${payLate} ngày`)

    return notes
```

## Nhóm 1: Thiếu thông tin

```
function missingTransactionFields(tx):
    required = [
        ["dealType",      "Tình trạng"],
        ["depositDate",   "Ngày cọc"],
        ["customer",      "Khách hàng"],
        ["phone",         "SĐT"],
        ["project",       "Dự án"],
        ["district",      "Quận"],
        ["room",          "Phòng"],
        ["roomPrice",     "Giá phòng"],        // phải > 0
        ["commissionRate", "% HH"],             // phải > 0
        ["expectedGdtcDate", "Ngày GDTC dự kiến"],
        ["employeeCode",  "Mã NV"],
        ["employee",      "Nhân sự"],
        ["team",          "Team"],
        ["region",        "Khu vực"],
        ["paymentDueDate", "Lịch hẹn thanh toán"],
    ]

    return required
        .filter(([field, label]) => {
            value = tx[field]
            if field === "roomPrice" || field === "commissionRate":
                return !value || toNumber(value) <= 0
            return !value || String(value).trim() === ""
        })
        .map(([field, label]) => label)
```

- Giao dịch thiếu **ít nhất một** trường bắt buộc → vào nhóm này.

## Nhóm 2: Quá hạn thanh toán (> 1 ngày)

```
condition:
    daysLate(tx.paymentDueDate, 1) > 0
    AND !isCommissionCollected(tx)    // chưa có commissionDate
```

- Grace period: 1 ngày.
- Giao dịch đã thu hoa hồng (`Đã Thu HH`) → không cảnh báo.

## Nhóm 3: Quá hạn báo GDTC (> 15 ngày)

```
condition:
    daysLate(tx.expectedGdtcDate, 15) > 0
    AND !tx.actualGdtcDate            // chưa có ngày GDTC thực tế
```

- Grace period: 15 ngày.
- Giao dịch đã có `actualGdtcDate` → không cảnh báo.

## API `GET /transactions/alerts`

```
Response:
{
    missing:        Transaction[],     // nhóm 1
    overduePayment: Transaction[],     // nhóm 2
    overdueGdtc:    Transaction[],     // nhóm 3
}
```

- Mỗi nhóm kèm số lượng và danh sách giao dịch vi phạm.

## Ví dụ

```
Giao dịch TX001:
  expectedGdtcDate = "2026-06-01"
  actualGdtcDate = null
  paymentDueDate = "2026-07-10"
  commissionDate = null
  today = "2026-07-15"

  daysLate(expectedGdtcDate, 15) = floor((Jul 15 − Jun 1) / 1 day) − 15 = 44 − 15 = 29 > 0
  → Cảnh báo: "Quá hạn GDTC 29 ngày"

  daysLate(paymentDueDate, 1) = floor((Jul 15 − Jul 10) / 1 day) − 1 = 5 − 1 = 4 > 0
  → Cảnh báo: "Quá hạn thanh toán 4 ngày"
```

## Cross-references

- `period.md` — `currentAccountingDate()` dùng cho phép tính ngày
- `transaction.md` — các trường bắt buộc
- `receipt.md` — `isCommissionCollected` = đã thu hoa hồng
