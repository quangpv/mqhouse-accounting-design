# Region Manager Payroll — Lương Quản lý Khu Vực (QLKV)

> Công thức tính lương QLKV, phân bổ lợi nhuận liên khu vực, tích lũy tháng/quý/năm.

## Quy tắc

- Mỗi khu vực có 1 phiếu lương.
- Lương team trực thuộc QLKV: `round(directTeamRevenue × 0.08)`.
- Phân bổ lợi nhuận: tháng 50%, quý 30% (cộng dồn), năm 20% (cộng dồn).

## Công thức chính (`regionManagerPayrollForRegion`)

```
function regionManagerPayrollForRegion(region, month):
    settings        = regionManagerSettingsFor(region)
    companyRevenue  = companyPaidGdtcRevenue(month)    // DT đã thu toàn CTY
    staff           = regionPeople(region)              // nhân sự khu vực

    // 1. Doanh thu khu vực
    paidGdtc = transactionsForStaff(staff)
        .union(directRegionTx)                          // giao dịch trực tiếp KV
        .sum(tx => tx.netRevenue)

    // 2. Lương sale khu vực
    saleSalary = staff.sum(p => payrollForPersonAtMonth(p, month).incomeBeforeTax)

    // 3. Lương quản lý team
    managerTeams  = teamsForRegion(region).map(team => teamManagerPayrollForTeamAtMonth(team, month))
    managerSalary = managerTeams.sum(x => x.totalSalary)

    // 4. Lương QLKV (% trên doanh thu)
    qlkvSalary = settings.qlkvSalaryOverride !== ""
        ? settings.qlkvSalaryOverride
        : round(paidGdtc × settings.qlkvRate)          // mặc định 5%

    // 5. Lương CEO (% trên doanh thu)
    ceoShare = settings.ceoShareOverride !== ""
        ? settings.ceoShareOverride
        : round(paidGdtc × settings.ceoRate)            // mặc định 2%

    // 6. Chi phí
    regionCost      = settings.regionCost
    projectBringCost = settings.projectBringCost
    companyCost     = companyRevenue
        ? round(companyCostSetting × paidGdtc / companyRevenue)
        : 0

    // 7. Lợi nhuận chung
    commonProfit = max(0,
        paidGdtc − saleSalary − managerSalary − qlkvSalary − ceoShare
        − regionCost − projectBringCost − companyCost
    )

    // 8. Lợi nhuận phân bổ
    regionProfit  = round(commonProfit × settings.regionProfitRate)
    companyProfit = round(commonProfit × settings.companyProfitRate)

    // 9. Thuế QLKV
    tax = qlkvSalary >= 5,000,000 ? round(qlkvSalary × 0.10) : 0

    return {
        region, settings, companyRevenue, paidGdtc,
        saleSalary, managerTeams, managerSalary,
        qlkvSalary, ceoShare,
        regionCost, projectBringCost, companyCost,
        commonProfit, regionProfit, companyProfit,
        income: qlkvSalary, tax, netIncome: qlkvSalary − tax
    }
```

## Chi tiết từng bước

### Bước 1: Lương QLKV

```
qlkvSalary = override ?? round(paidGdtc × qlkvRate)
```

- `qlkvRate` mặc định: 5% (0.05)
- `qlkvSalaryOverride`: ghi直营 từ settings

**Ví dụ**:
```
paidGdtc = 500,000,000
qlkvRate = 0.05
qlkvSalary = round(500,000,000 × 0.05) = 25,000,000
```

### Bước 2: Lương CEO

```
ceoShare = override ?? round(paidGdtc × ceoRate)
```

- `ceoRate` mặc định: 2% (0.02)

**Ví dụ**:
```
ceoShare = round(500,000,000 × 0.02) = 10,000,000
```

### Bước 3: Chi phí công ty (phân bổ theo tỷ trọng)

```
companyCost = companyRevenue
    ? round(companyCostSetting × paidGdtc / companyRevenue)
    : 0
```

- `companyCostSetting`: chi phí tổng công ty (cấu hình chung)
- `companyRevenue`: tổng DT đã thu toàn công ty
- Logic: chi phí phân bổ theo tỷ trọng doanh thu khu vực

**Ví dụ**:
```
companyCostSetting = 50,000,000
paidGdtc = 500,000,000
companyRevenue = 2,000,000,000
companyCost = round(50,000,000 × 500,000,000 / 2,000,000,000) = 12,500,000
```

### Bước 4: Lợi nhuận chung

```
commonProfit = max(0,
    paidGdtc − saleSalary − managerSalary − qlkvSalary − ceoShare
    − regionCost − projectBringCost − companyCost
)
```

- Nếu kết quả âm → `commonProfit = 0` (không lỗ)

**Ví dụ**:
```
paidGdtc        = 500,000,000
saleSalary      = 200,000,000
managerSalary   = 50,000,000
qlkvSalary      = 25,000,000
ceoShare        = 10,000,000
regionCost      = 30,000,000
projectBringCost = 15,000,000
companyCost     = 12,500,000

commonProfit = max(0, 500M − 200M − 50M − 25M − 10M − 30M − 15M − 12.5M)
             = max(0, 157,500,000) = 157,500,000
```

### Bước 5: Lợi nhuận phân bổ

```
regionProfit  = round(commonProfit × regionProfitRate)
companyProfit = round(commonProfit × companyProfitRate)
```

- Mặc định: `regionProfitRate = 1` (100%), `companyProfitRate = 0` (0%)

## Lương team trực thuộc QLKV

```
directTeamSalary = round(directTeamRevenue × 0.08)
```

- `directTeamRevenue`: DT đã thu của team trực thuộc QLKV
- Lương leader còn lại: `max(0, managerSalary − oldDirectSalary)`

## Phân bổ lợi nhuận liên khu vực

```
function regionProfitTransferAmount(transfer, month):
    if transfer.fromRegion === transfer.toRegion: return 0
    rate = transfer.rate / 100
    sourceItem = findRegionAccount(transfer.fromRegion)
    sourceSplit = regionManagerTeamSalarySplit(sourceItem, month)
    return round(sourceSplit.commonProfit × rate)
```

- Số tiền chuyển được **cộng** vào lợi nhuận khu vực nhận và **trừ** khỏi khu vực nguồn.

## Lợi nhuận tích lũy

### Tháng

```
monthlyProfitShare = round(adjustedRegionProfit × 0.50)
```

### Quý (cộng dồn)

```
quarterProfitCumulative = monthsThroughQuarter(throughMonth)
    .sum(month => round(regionProfit(month) × 0.30))
```

### Năm (cộng dồn)

```
yearProfitCumulative = monthsThroughYear(throughMonth)
    .filter(month => month.year === year)
    .sum(month => round(regionProfit(month) × 0.20))
```

## Thu nhập QLKV

```
income = directTeamSalary + qlkvSalary + monthlyProfitShare
```

## Ví dụ tổng hợp

```
Khu vực: Miền Nam
paidGdtc = 500,000,000
saleSalary = 200,000,000
managerSalary = 50,000,000
qlkvSalary = 25,000,000
ceoShare = 10,000,000
regionCost = 30,000,000
projectBringCost = 15,000,000
companyCost = 12,500,000
regionProfitRate = 1

commonProfit = 157,500,000
regionProfit = 157,500,000
monthlyProfitShare = round(157,500,000 × 0.5) = 78,750,000

directTeamSalary = round(200,000,000 × 0.08) = 16,000,000
income = 16,000,000 + 25,000,000 + 78,750,000 = 119,750,000
tax = round(25,000,000 × 0.1) = 2,500,000
netIncome = 25,000,000 − 2,500,000 = 22,500,000 (chỉ tính thuế trên qlkvSalary)
```

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| `qlkvSalary` | `override ?? round(paidGdtc × qlkvRate)` | Khớp |
| `companyCost` | `companyRevenue ? round(setting × paidGdtc / companyRevenue) : 0` | Khớp |
| `commonProfit` | `max(0, paidGdtc − ...)` | Khớp |
| Thuế | `income ≥ 5tr ? 10% : 0` | Khớp (chỉ trên qlkvSalary) |

## Cross-references

- `payroll.md` — `saleSalary` = tổng `incomeBeforeTax` của nhân sự khu vực
- `team-manager-payroll.md` — `managerSalary` = tổng `totalSalary` của team trong khu vực
- `metrics.md` — `paidNetRevenue` đầu vào
- `defaults.md` — `regionRules`, `regionProfitTransfers`
