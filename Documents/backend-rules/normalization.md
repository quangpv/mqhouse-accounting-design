# Normalization — Chuẩn hóa dữ liệu import

> Quy tắc chuẩn hóa dữ liệu khi import từ file Excel/CSV. Ảnh hưởng trực tiếp đến chất lượng dữ liệu và công thức downstream.

## Ngày (Date)

```
function normalizeImportDate(value):
    if !value: return ""

    // 1. Format YYYY-MM-DD
    if value matches /^\d{4}-\d{2}-\d{2}$/:
        return value

    // 2. Excel serial number (20000–80000)
    if typeof value === "number" && value >= 20000 && value <= 80000:
        date = new Date((value - 25569) * 86400000)   // serial 25569 = 1970-01-01
        return formatDate(date)   // YYYY-MM-DD

    // 3. D/M/Y hoặc M/D/Y (phân biệt ngày/tháng theo context)
    if value matches /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/:
        parts = value.split(/[\/\-]/)
        // Nếu parts[0] > 12 → D/M/Y
        // Nếu parts[1] > 12 → M/D/Y
        // Ngược lại → giả định D/M/Y (Vietnam convention)
        if parts[2] < 100: parts[2] += 2000
        return `${parts[2]}-${pad(parts[1])}-${pad(parts[0])}`

    // 4. Không hợp lệ → trả về rỗng
    return ""
```

**Ví dụ**:
```
"2026-07-15"     → "2026-07-15"
45123             → "2023-07-16" (Excel serial)
"15/7/2026"      → "2026-07-15"
"7/15/2026"      → "2026-07-15" (M/D/Y)
"26/12/2025"     → "2025-12-26" (D/M/Y, parts[0]=26 > 12)
```

> **Ghi chú**: hệ số chuyển đổi là `serial − 25569` (serial `25569` = `1970-01-01`), tương
> đương hệ quân 1900 của Excel: `1899-12-30 + serial` ngày. Chỉ nhận serial trong khoảng
> `20000–80000` (xem khoảng năm 1954–2119) để tránh biến số trần như năm `2026` thành ngày.
> Backend hiện thực đúng công thức này tại `backend/src/shared/utils/excel.py`.

## Tháng (Month)

```
function normalizeMonth(value):
    // 1. Format YYYY-MM
    if value matches /^\d{4}-\d{2}$/:
        return value

    // 2. Format M/YYYY hoặc MM/YYYY
    if value matches /^\d{1,2}[\/\-]\d{4}$/:
        parts = value.split(/[\/\-]/)
        return `${parts[1]}-${pad(parts[0])}`

    return ""
```

**Ví dụ**:
```
"2026-07"    → "2026-07"
"7/2026"     → "2026-07"
"07/2026"    → "2026-07"
```

## Phần trăm (Percent)

```
function normalizeImportPercent(value, defaultValue = 0):
    if !value && value !== 0: return defaultValue

    str = String(value).trim()

    // 1. Có dấu %
    if str.includes("%"):
        num = parseFloat(str.replace("%", ""))
        return isNaN(num) ? defaultValue : num / 100

    // 2. Giá trị > 1 → chia 100 (e.g. 50 → 0.5)
    num = parseFloat(str)
    if isNaN(num): return defaultValue
    if num > 1: return num / 100
    return num
```

**Ví dụ**:
```
"50%"   → 0.5
"70%"   → 0.7
0.5     → 0.5
50      → 0.5    ( vì 50 > 1 )
7       → 0.07   ( vì 7 > 1, có thể là 7% )
1       → 1      ( vì 1 ≤ 1, có thể là 100% )
""      → defaultValue
```

> **Cảnh báo**: Giá trị `7` sẽ bị hiểu là `0.07` (7%). Cần xác nhận người dùng nhập đúng format.

## Chuẩn hóa khóa danh mục (Catalog Key)

```
function normalizeCatalogKey(value):
    return String(value || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")   // bỏ dấu tiếng Việt
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .replace(/[^a-z0-9]/g, "")          // bỏ ký tự không phải chữ/số
```

**Ví dụ**:
```
"Bình Thạnh"     → "binhthanh"
"TP. Thủ Đức"    → "tpthuduc"
"Quận 7"         → "quan7"
"CÔNG TY"        → "congty"
```

Dùng để khớp team/khu vực khi import (không phân biệt hoa/thường, dấu, ký tự đặc biệt).

## Chuẩn hóa tên nguồn khách hàng

```
function normalizeCustomerSource(source):
    value = String(source || "").trim()
    if ["Data CTY", "Data cty", "Data công ty"].includes(value):
        return "Khách Pass"
    return value
```

## Chuẩn hóaAlias cột Excel

- Tên cột được chuẩn hóa: bỏ dấu, không phân biệt hoa/thường.
- Cho phép alias (ví dụ: cột "% HH" nhận `70%` hoặc `0.7`).
- Alias `revenue` → `roomPrice` (trong import giao dịch).

## Mã nhân sự

- Được viết hoa khi import: `"a001"` → `"A001"`.
- Dòng rỗng bị bỏ qua.

## Team/Khu vực mới

- Team/khu vực mới trong file được **tự động thêm** vào danh mục (nếu không trùng sau chuẩn hóa).

## Số tiền

```
function toNumber(value):
    return Number(String(value ?? 0).replace(/[^\d.-]/g, "")) || 0
```

- Bỏ mọi ký tự không phải số (dấu `.` ngăn cách hàng nghìn, ký hiệu `đ`, v.v.).
- Kết quả `NaN` → `0`.

**Ví dụ**:
```
"15.000.000 đ"  → 15000000
"15,000,000"    → 15000000  (sai vì `.` bị bỏ, `,` bị bỏ → 15000000)
"15000000"      → 15000000
```

> **Lưu ý**: `toNumber` của prototype bỏ dấu `.` — nên số "15.000.000" thành "15000000". Backend nên parse chính xác hơn.

## Cross-references

- `transaction.md` — công thức dùng dữ liệu đã chuẩn hóa
- `period.md` — `displayPeriodMonth` dùng `gdtcMonth` đã chuẩn hóa
- `defaults.md` — `IMPORT_DEFAULTS`
