# Team Manager Payroll — Lương Quản lý Team

> Công thức tính lương cho **Quản lý Team (Team Manager)**. Mỗi team có 1 dòng lương.

## Quy tắc

- Team trực thuộc QLKV và team "CÔNG TY" bị loại khỏi danh sách lương quản lý team thông thường.
- Hiệu suất KPI mặc định 100%; giám đốc có thể ghi đè.

## Công thức

```
function teamManagerPayrollForTeam(team):
    staff     = teamPeople(team)                    // nhân sự thuộc team
    paidGdtc  = transactionsForStaff(staff)
                    .sum(tx => tx.netRevenue)       // DT đã thu của team

    // 1. Xác định bậc lương theo doanh thu
    { revenueStep, rule } = managerSalaryRuleForRevenue(paidGdtc)

    // 2. Lương cơ bản (theo bậc)
    baseSalary = rule.baseSalary

    // 3. Lương KPI
    kpiSalary = max(0, round(revenueStep × rule.kpiRate − baseSalary))

    // 4. Tổng lương
    totalSalary = baseSalary + kpiSalary

    // 5. Thuế TNCN
    tax = totalSalary >= 5,000,000 ? round(totalSalary × 0.10) : 0

    // 6. Thu nhập
    netIncome = totalSalary − tax

    return { team, staffCount, paidGdtc, revenueStep, baseSalary, kpiSalary, totalSalary, tax, netIncome, rule }
```

## Chi tiết từng bước

### Bước 1: Xác định bậc lương (`managerSalaryRuleForRevenue`)

```
function managerSalaryRuleForRevenue(paidGdtc):
    rules = managerSalarySettings.rules  // sắp xếp theo from tăng dần
    // Mặc định:
    //   { from: 50M,   baseSalary: 3.5M,  kpiRate: 0.07 }
    //   { from: 91M,   baseSalary: 6M,    kpiRate: 0.08 }
    //   { from: 151M,  baseSalary: 9M,    kpiRate: 0.09 }
    //   { from: 251M,  baseSalary: 15M,   kpiRate: 0.10 }

    for i = rules.length − 1 downto 0:
        if paidGdtc >= rules[i].from:
            return { revenueStep: floor(paidGdtc / 1,000,000) × 1,000,000, rule: rules[i] }

    // Nếu dưới bậc thấp nhất → dùng bậc thấp nhất
    return { revenueStep: floor(paidGdtc / 1,000,000) × 1,000,000, rule: rules[0] }
```

- `revenueStep`: làm tròn xuống hàng triệu (`floor(paidGdtc / 1,000,000) × 1,000,000`)

**Ví dụ**:
```
paidGdtc = 120,000,000
revenueStep = floor(120,000,000 / 1,000,000) × 1,000,000 = 120,000,000
rule = { from: 91M, baseSalary: 6M, kpiRate: 0.08 }
```

### Bước 2: Lương KPI

```
kpiSalary = max(0, round(revenueStep × kpiRate − baseSalary))
```

**Ví dụ**:
```
revenueStep = 120,000,000
kpiRate = 0.08
baseSalary = 6,000,000
kpiSalary = max(0, round(120,000,000 × 0.08 − 6,000,000))
          = max(0, round(9,600,000 − 6,000,000))
          = 3,600,000
```

### Bước 3: Tổng lương & Thuế

```
totalSalary = baseSalary + kpiSalary = 6,000,000 + 3,600,000 = 9,600,000
tax         = round(9,600,000 × 0.1) = 960,000
netIncome   = 9,600,000 − 960,000 = 8,640,000
```

## Hiệu suất KPI (Director override)

Khi giám đốc ghi đè hiệu suất KPI:

```
kpiSalary = round(baseKpiSalary × performance / 100)
totalSalary = baseSalary + kpiSalary
```

- `performance`: phần trăm (mặc định 100)
- `baseKpiSalary`: lương KPI tính theo công thức ở trên (trước khi scale)

**Ví dụ**:
```
baseKpiSalary = 3,600,000
performance = 80
kpiSalary = round(3,600,000 × 80 / 100) = 2,880,000
totalSalary = 6,000,000 + 2,880,000 = 8,880,000
```

## Bảng thang lương mặc định

| Doanh thu từ | Lương cơ bản | Tỷ lệ KPI |
|---|---|---|
| 50,000,000 | 3,500,000 | 7% |
| 91,000,000 | 6,000,000 | 8% |
| 151,000,000 | 9,000,000 | 9% |
| 251,000,000 | 15,000,000 | 10% |

## Ví dụ tổng hợp

```
Team: Alpha
Nhân sự: 5 người
paidGdtc (team) = 180,000,000

revenueStep = 180,000,000
rule = { from: 151M, baseSalary: 9M, kpiRate: 0.09 }
baseSalary = 9,000,000
kpiSalary = max(0, round(180,000,000 × 0.09 − 9,000,000))
          = max(0, 16,200,000 − 9,000,000) = 7,200,000
totalSalary = 9,000,000 + 7,200,000 = 16,200,000
tax = round(16,200,000 × 0.1) = 1,620,000
netIncome = 16,200,000 − 1,620,000 = 14,580,000
```

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| `revenueStep` | `floor(paidGdtc / 1e6) × 1e6` | Khớp |
| `kpiSalary` | `max(0, round(revenueStep × kpiRate − baseSalary))` | Khớp |
| `tax` | `≥ 5tr ? round(×0.1) : 0` | Khớp |

## Cross-references

- `payroll.md` — `incomeBeforeTax` của từng nhân sự → tổng `saleSalary`
- `region-manager-payroll.md` — dùng `totalSalary` làm `managerSalary`
- `defaults.md` — `managerSalarySettings.rules`
