# Transaction — Công thức doanh thu

> Tính toán doanh thu cho **mỗi giao dịch độc lập**. Mỗi dòng phân bổ nhân sự tạo ra 1 giao dịch.

## Quy tắc

- `Hủy giao dịch` zero hóa mọi chỉ tiêu doanh thu.
- Khi nhập liệu, mỗi dòng phân bổ tạo **một giao dịch độc lập** (giao dịch mẹ có N dòng → N giao dịch).
- Nhập từ Excel: nếu cột HH dự án rỗng → tự tính `projectCommission`.

## Công thức

### 1. Hoa hồng dự án (`projectCommission`)

```
projectCommission = round(roomPrice × commissionRate)
```

- **Input**: `roomPrice` (giá phòng/tháng), `commissionRate` (tỷ lệ hoa hồng, e.g. 0.5 = 50%)
- **Output**: `projectCommission` (Money)
- **Edge cases**:
  - `roomPrice = 0` → `projectCommission = 0`
  - `commissionRate = 0` → `projectCommission = 0`
  - Import Excel có sẵn `projectCommission` khác 0 → giữ nguyên giá trị import

**Ví dụ**:
```
roomPrice = 15,000,000
commissionRate = 0.5
projectCommission = round(15,000,000 × 0.5) = 7,500,000
```

### 2. Doanh thu cọc (`depositRevenue`)

```
depositRevenue = isCancel ? 0 : round(projectCommission × ratio)
```

- **Input**: `projectCommission`, `ratio` (hệ số phân bổ, mặc định 1), `dealType`
- **Output**: `depositRevenue` (Money)
- **Logic**:
  - Nếu `dealType = "Hủy giao dịch"` → `depositRevenue = 0`
  - Ngược lại → `round(projectCommission × ratio)`
- **Edge cases**:
  - `ratio = 0` → `depositRevenue = 0`
  - `ratio = 0.5` (chia 2 sale) → `depositRevenue = round(projectCommission × 0.5)`

**Ví dụ**:
```
projectCommission = 7,500,000
ratio = 1
depositRevenue = round(7,500,000 × 1) = 7,500,000

ratio = 0.5
depositRevenue = round(7,500,000 × 0.5) = 3,750,000
```

### 3. Doanh thu GDTC (`gdtcRevenue`)

```
gdtcRevenue = (!isCancel && dealType ∈ {"GDTC", "Đã Thu HH"}) ? depositRevenue : 0
```

- **Input**: `depositRevenue`, `dealType`
- **Output**: `gdtcRevenue` (Money)
- **Logic**:
  - Chỉ có giá trị khi giao dịch ở trạng thái `GDTC` hoặc `Đã Thu HH`
  - `Giao dịch cọc` → `gdtcRevenue = 0` (chưa chuyển GDTC)
  - `Hủy giao dịch` → `gdtcRevenue = 0`

**Ví dụ**:
```
dealType = "Giao dịch cọc" → gdtcRevenue = 0
dealType = "GDTC"          → gdtcRevenue = depositRevenue = 7,500,000
dealType = "Đã Thu HH"     → gdtcRevenue = depositRevenue = 7,500,000
dealType = "Hủy giao dịch" → gdtcRevenue = 0
```

### 4. VAT (`vat`)

```
vat = round(gdtcRevenue × 0.10)
```

- **Input**: `gdtcRevenue`
- **Output**: `vat` (Money)
- **Tỷ lệ VAT cố định**: 10%
- **Edge cases**:
  - `gdtcRevenue = 0` → `vat = 0`

**Ví dụ**:
```
gdtcRevenue = 7,500,000
vat = round(7,500,000 × 0.10) = 750,000
```

### 5. Doanh thu thuần (`netRevenue`)

```
netRevenue = round(gdtcRevenue − vat)
```

- **Input**: `gdtcRevenue`, `vat`
- **Output**: `netRevenue` (Money)
- **Edge cases**:
  - `gdtcRevenue = 0` → `netRevenue = 0`

**Ví dụ**:
```
gdtcRevenue = 7,500,000
vat = 750,000
netRevenue = round(7,500,000 − 750,000) = 6,750,000
```

### 6. Doanh thu hiển thị (`revenue`)

```
revenue = gdtcRevenue || depositRevenue
```

- **Input**: `gdtcRevenue`, `depositRevenue`
- **Output**: `revenue` (Money) — dùng cho hiển thị tổng quan
- **Logic**: Ưu tiên `gdtcRevenue`, nếu 0 thì lấy `depositRevenue`

## Hàm recalc

Khi thay đổi `roomPrice`, `commissionRate`, `ratio`, `dealType` hoặc `projectCommission`, gọi lại toàn bộ chuỗi:

```
function recalcTransaction(tx, updateProjectCommission = true):
    if updateProjectCommission:
        tx.projectCommission = round(tx.roomPrice × tx.commissionRate)
    tx.depositRevenue  = isCancel ? 0 : round(tx.projectCommission × tx.ratio)
    tx.gdtcRevenue     = (!isCancel && dealType ∈ {GDTC, Đã Thu HH}) ? tx.depositRevenue : 0
    tx.vat             = round(tx.gdtcRevenue × 0.10)
    tx.netRevenue      = round(tx.gdtcRevenue − tx.vat)
    tx.revenue         = tx.gdtcRevenue || tx.depositRevenue
```

## Ghi chú

- **So với contract `types.md`**: Khớp hoàn toàn.
- **So với prototype `app.js`**: Khớp (`calcProjectCommission`, `calcDepositRevenue`, `calcGdtcRevenue`, `calcVat`, `calcNetRevenue`).

## Cross-references

- `metrics.md` — cách tổng hợp doanh thu từ nhiều giao dịch
- `payroll.md` — dùng `netRevenue` để tính lương sale
- `receipt.md` — dùng `projectCommission` để lập phiếu thu
- `period.md` — quy tắc gán kỳ hiển thị
