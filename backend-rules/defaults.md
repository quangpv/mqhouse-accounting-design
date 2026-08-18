# Defaults — Giá trị mặc định

> Tất cả giá trị mặc định dùng cho hệ thống. Backend phải khởi tạo với các giá trị này.

## `kpiSettings`

```javascript
kpiSettings = {
    bonusThreshold:   27_000_000,    // 27 triệu — ngưỡng thưởng KPI
    bonusAmount:      1_000_000,     // 1 triệu — số tiền thưởng

    raiseRules: {
        ".45": { next: 0.5,  threshold: 20_000_000,   months: 2 },
        ".5":  { next: 0.6,  threshold: 30_000_000,   months: 2 },
        ".6":  { next: 0.7,  threshold: 150_000_000,  months: 6 },
        ".7":  { next: "",   threshold: 0,             months: 0 },
    },

    maintainRules: {
        ".45": { threshold: 10_000_000,  months: 2 },
        ".5":  { threshold: 15_000_000,  months: 2 },
        ".6":  { threshold: 20_000_000,  months: 2 },
        ".7":  { threshold: 25_000_000,  months: 2 },
    },

    basicFailThreshold: 10_000_000,   // 10 triệu — KPI cơ bản
    basicFailMonths:    2,            // 2 tháng liên tiếp
}
```

## `managerSalarySettings`

```javascript
managerSalarySettings = {
    rules: [
        { from: 50_000_000,   baseSalary: 3_500_000,   kpiRate: 0.07 },
        { from: 91_000_000,   baseSalary: 6_000_000,   kpiRate: 0.08 },
        { from: 151_000_000,  baseSalary: 9_000_000,   kpiRate: 0.09 },
        { from: 251_000_000,  baseSalary: 15_000_000,  kpiRate: 0.10 },
    ],

    regionRules: {},                // key = normalizeCatalogKey(region)
    regionProfitTransfers: [],      // ProfitTransfer[]
    companyCost: 0,                 // chi phí tổng công ty
    regionManagerTeams: {},         // key = normalizeCatalogKey(region) → team name
}
```

## `regionRules` (mặc định cho mỗi khu vực)

```javascript
regionRules[key] = {
    regionName:         region,
    regionCost:         0,
    projectBringCost:   0,
    companyCost:        0,
    regionProfitRate:   1,          // 100% lợi nhuận về khu vực
    companyProfitRate:  0,          // 0% lợi nhuận về công ty
    qlkvRate:           0.05,       // 5% — lương QLKV
    ceoRate:            0.02,       // 2% — lương CEO
    qlkvSalaryOverride: "",         // ghi直营 (rỗng = dùng %)
    ceoShareOverride:   "",         // ghi直营 (rỗng = dùng %)
}
```

## Constants

```javascript
KPI_REVIEW_MONTHS            = 2     // cửa sổ xét KPI mặc định
HSL_06_TO_07_REVIEW_MONTHS   = 6     // cửa sổ xét 0.6 → 0.7
TAX_THRESHOLD                = 5_000_000   // ngưỡng thuế TNCN
TAX_RATE                     = 0.10        // tỷ lệ thuế TNCN
VAT_RATE                     = 0.10        // tỷ lệ VAT
DIRECT_TEAM_SALARY_RATE      = 0.08        // lương team trực thuộc QLKV
```

## Profit Sharing Rates

```javascript
MONTHLY_PROFIT_SHARE   = 0.50    // 50% lợi nhuận khu vực — tháng
QUARTERLY_PROFIT_SHARE = 0.30    // 30% lợi nhuận khu vực — quý (cộng dồn)
YEARLY_PROFIT_SHARE    = 0.20    // 20% lợi nhuận khu vực — năm (cộng dồn)
```

## Receipt Defaults

```javascript
RECEIPT_NO_PREFIX       = "PT-HH-"
RECIPIENT_DEFAULT       = "Chủ đầu tư (CĐT) và BQL tòa nhà"
COMPANY_SIGNER_DEFAULT  = "NGUYỄN VĂN TƯƠI"
ACCOUNT_NAME            = "CÔNG TY TNHH THƯƠNG MẠI DICH VỤ MQHOUSE GROUP"
ACCOUNT_NUMBER          = "2006411"
BANK_DEFAULT            = "VietinBank CN4"
```

## Bank Code Mapping (VietQR)

```javascript
BANK_CODE_MAP = {
    "VietinBank":  "ICB",
    "Vietcombank": "VCB",
    "Techcombank": "TCB",
    "MB":          "MB",
    "ACB":         "ACB",
    "BIDV":        "BIDV",
}
```

## Import Defaults

```javascript
IMPORT_DEFAULTS = {
    dealType:        "GDTC",
    term:            12,
    commissionRate:  0.5,
    ratio:           1,
}
```

## Employee Defaults

```javascript
EMPLOYEE_DEFAULTS = {
    salaryCoef:       0.45,
    employmentStatus: "Đang hoạt động",
    payrollStatus:    "Chưa chốt",
    hrActions:        "Chờ duyệt",
}
```

## Customer Statuses

```javascript
CUSTOMER_STATUSES = [
    "Mới", "Đang tư vấn", "Đã đi xem", "Đang đàm phán",
    "Đã cọc", "GDTC", "Không còn nhu cầu"
]

CUSTOMER_TEMPERATURES = ["Nóng", "Lạnh"]

CUSTOMER_SOURCES = [
    "Facebook", "Zalo", "Giới thiệu", "Khách cũ",
    "Khách Pass", "Nhà Tốt", "Bất động sản", "Khác"
]
```

## Transaction Deal Types

```javascript
DEAL_TYPES = ["Giao dịch cọc", "GDTC", "Đã Thu HH", "Hủy giao dịch"]
```

## Salary Coefficients

```javascript
SALARY_COEFS = [0.45, 0.5, 0.6, 0.65, 0.7]
```

## Employment Statuses

```javascript
EMPLOYMENT_STATUSES = ["Đang hoạt động", "Đã Nghỉ", "Chưa mã"]
```

## Payroll Statuses

```javascript
PAYROLL_STATUSES = ["Chưa chốt", "Đã chốt lương", "Đã thanh toán lương"]
```

## Cross-references

- `kpi.md` — dùng `kpiSettings` cho raise/maintain rules
- `payroll.md` — dùng `TAX_THRESHOLD`, `TAX_RATE`, `VAT_RATE`
- `team-manager-payroll.md` — dùng `managerSalarySettings.rules`
- `region-manager-payroll.md` — dùng `regionRules`, profit sharing rates
- `receipt.md` — dùng receipt defaults
