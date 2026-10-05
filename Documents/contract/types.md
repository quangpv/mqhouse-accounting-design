# Types

Tất cả kiểu dữ liệu dùng chung cho API contract. Enum → base types → thực thể → request types → response types.

## Enums

### Role
```
Role = [admin, director, accountant, hr, employee, teamManager, regionManager]
```
- Nhãn hiển thị: Admin tổng, Giám đốc, Kế toán, Hành chính nhân sự, Nhân viên Sale, Quản lý Team, Quản lý Khu Vực.
- Quyền tạo tài khoản: `admin` → mọi vai trò; `hr` → chỉ `employee`, `teamManager`, `regionManager`.

### AccountStatus
```
AccountStatus = [active, locked]
```
- Nhãn hiển thị: Đang hoạt động / Khóa.

### DealType
```
DealType = [Giao dịch cọc, GDTC, Đã Thu HH, Hủy giao dịch]
```
- `Hủy giao dịch` zero hóa mọi chỉ tiêu doanh thu của giao dịch.

### CustomerStatus
```
CustomerStatus = [Mới, Đang tư vấn, Đã đi xem, Đang đàm phán, Đã cọc, GDTC, Không còn nhu cầu]
```
- `Đã cọc`, `GDTC`, `Không còn nhu cầu`: dừng chăm sóc (không đưa vào bộ lọc hôm nay/quá hạn/tuần).

### CustomerTemperature
```
CustomerTemperature = [Nóng, Lạnh]
```

### CustomerSource
```
CustomerSource = [Facebook, Zalo, Giới thiệu, Khách cũ, Khách Pass, Nhà Tốt, Bất động sản, Khác]
```
- Chuẩn hóa khi nhập: `Data CTY`, `Data cty`, `Data công ty` → `Khách Pass`.

### EmploymentStatus
```
EmploymentStatus = [Đang hoạt động, Đã Nghỉ, Chưa mã]
```

### PayrollStatus
```
PayrollStatus = [Chưa chốt, Đã chốt lương, Đã thanh toán lương]
```
- `Đã chốt lương`, `Đã thanh toán lương`: trạng thái đóng kỳ — khóa ghi giao dịch.

### HrAction
```
HrAction = [Chờ duyệt]
```
- Reset về `Chờ duyệt` sau mỗi vòng duyệt tăng hệ số.

### SalaryCoef
```
SalaryCoef = [0.45, 0.5, 0.6, 0.65, 0.7]
```
- Các bậc hợp lệ hiện có; chỉ `0.45/0.5/0.6/0.7` có quy tắc tăng/duy trì trong `kpiSettings`.

### BankCode
```
BankCode = [ICB, VCB, TCB, MB, ACB, BIDV]
```
- Dùng cho mã VietQR của phiếu thu HH; ánh xạ từ tên ngân hàng (VietinBank → ICB, Vietcombank → VCB, Techcombank → TCB, MB → MB, ACB → ACB, BIDV → BIDV).

## Base Types

```
Month = "YYYY-MM"                                // kỳ dữ liệu, e.g. "2026-07"
DateKey = "YYYY-MM-DD"                           // ngày dữ liệu
Money = number                                   // số nguyên VND, làm tròn Math.round
Ratio = number                                   // 0..1, hệ số phân bổ / tỷ lệ
Percent = number                                 // 0..100, tỷ lệ phần trăm
IsoDateTime = string                             // ISO 8601 (createdAt/updatedAt)
```

## Entities

### Transaction
```
{
  id: string                                     // "TX" + số tăng dần, e.g. "TX123"
  date: string                                   // ngày hiển thị, mặc định = depositDate (vi-VN)
  depositDate: DateKey | null
  dealType: DealType
  customer: string | null
  phone: string | null
  ownerInfo: string | null                       // thông tin chủ nhà (tên, SĐT, ghi chú)
  project: string | null                         // e.g. "32ĐS13.QBT"
  district: string | null                        // lấy từ danh mục quận HCM
  room: string | null                            // e.g. "204"
  deposit: Money                                  // tiền cọc
  roomPrice: Money                                // giá phòng/tháng
  term: number                                   // thời hạn thuê (tháng), mặc định 12
  commissionRate: number                         // 0.5 = 50%
  projectCommission: Money                       // computed: round(roomPrice × commissionRate)
  expectedGdtcDate: DateKey | null               // ngày GDTC dự kiến
  actualGdtcDate: DateKey | null                 // ngày GDTC thực tế
  gdtcMonth: Month | null                        // derived: monthFromDate(actualGdtcDate)
  commissionDate: DateKey | null                 // ngày thu hoa hồng
  saleStructure: string | null                   // mã sale / cơ cấu, e.g. "M(A001) + S(B002)"
  employeeCode: string | null                    // mã nhân sự sale
  employee: string | null                        // tên nhân sự (auto từ employeeCode)
  team: string | null                            // auto từ employeeCode
  region: string | null                          // auto từ employeeCode
  ratio: Ratio                                   // hệ số phân bổ, mặc định 1
  depositRevenue: Money                          // computed: round(projectCommission × ratio); 0 nếu hủy
  gdtcRevenue: Money                             // computed: = depositRevenue khi dealType ∈ {GDTC, Đã Thu HH}; ngược lại 0
  vat: Money                                     // computed: round(gdtcRevenue × 0.1)
  netRevenue: Money                              // computed: round(gdtcRevenue − vat)
  revenue: Money                                 // derived: gdtcRevenue || depositRevenue
  batch: string                                  // trạng thái lô, mặc định "Chưa chốt"
  status: string                                 // mặc định = dealType
  paymentRoute: string | null                    // tuyến thu: "TKDN" | "Tiền mặt" | tên khu vực
  receiptSentDate: DateKey | null                // ngày gửi phiếu thu
  paymentDueDate: DateKey | null                 // lịch hẹn thanh toán
  importBatchId: string | null                   // "IMPORT-" + timestamp, gắn khi import
  note: string | null                            // ghi chú kế toán
}
```
- Công thức:
  - `projectCommission = round(roomPrice × commissionRate)`
  - `depositRevenue = Hủy ? 0 : round(projectCommission × ratio)`
  - `gdtcRevenue = (không hủy && dealType ∈ {GDTC, Đã Thu HH}) ? depositRevenue : 0`
  - `vat = round(gdtcRevenue × 0.1)`
  - `netRevenue = round(gdtcRevenue − vat)`
- Khi nhập liệu (modal), mỗi dòng phân bổ nhân sự tạo **một giao dịch độc lập** (một giao dịch mẹ nhiều dòng → N giao dịch).
- Nhập từ Excel: nếu cột HH dự án rỗng → tự tính lại `projectCommission`; `gdtcRevenue/vat/netRevenue` cũng tự tính.

### Employee
```
{
  id: string                                     // khóa kỹ thuật, server cấp (e.g. "EMP-1"); dùng trong path param {id}
  code: string                                   // mã nhân sự, viết hoa, duy nhất; đổi mã sẽ cascade
  name: string | null
  phone: string | null
  startDate: DateKey | null                      // ngày vào làm
  birthDate: DateKey | null                      // ngày sinh
  citizenId: string | null                       // CCCD/CMND
  cccdBack: string | null                        // tên file ảnh CCCD
  portrait: string | null                        // tên file ảnh nhân sự
  bankAccount: string | null                     // số tài khoản
  bank: string | null                            // tên ngân hàng
  team: string | null
  region: string | null
  salaryCoef: SalaryCoef                         // hệ số lương hiện tại
  salaryCoefSince: Month | null                  // tháng áp dụng hệ số hiện tại
  employmentStatus: EmploymentStatus             // mặc định "Đang hoạt động"
  kpiTarget: Money                               // computed: coefPlan(salaryCoef).threshold
  salaryHistory: SalaryHistoryEntry[]            // [{month, coef, note}]
  achievementHistory: AchievementEntry[]         // [{key, month, scope, rank, title, kpi, note}]
  statusHistory: StatusHistoryEntry[]            // [{date, month, from, to}]
  kpiHistory: { [Month]: Money }                 // doanh thu KPI theo tháng
  codeAssignedDate: DateKey | null               // ngày cấp mã (đầu tháng)
  resignedDate: DateKey | null                   // ngày nghỉ việc
  revenue: Money                                 // runtime counter
  deals: number                                  // runtime counter
  income: Money                                  // runtime counter
  status: string                                 // "Hồ sơ mới" khi tạo/import
}
```
- Đổi `code` cascade: đổi khóa trong `defaultPeople`, `payrollStatus`, `payrollDeductions`, `payrollAdvances`, `hrActions` và ghi đè `employeeCode` trên mọi giao dịch.
- Tra cứu nhanh `defaultPeople[code] = {name, team, region, bankAccount, bank, salaryCoef}` dùng để tự điền giao dịch.

### SalaryHistoryEntry
```
{
  month: Month
  coef: SalaryCoef
  note: string                                   // e.g. "Hệ số ban đầu", "Duyệt tăng hệ số từ 0.45 lên 0.5"
}
```

### StatusHistoryEntry
```
{
  date: DateKey
  month: Month
  from: EmploymentStatus
  to: EmploymentStatus
}
```

### AchievementEntry
```
{
  key: string                                    // `${month}|${scope}|${rank}`
  month: Month
  scope: string                                  // "company" | "team" | "region"
  rank: number                                   // 1..3 (Top)
  title: string | null
  kpi: Money
  note: string | null
}
```

### Customer
```
{
  id: string                                     // "KH" + số tăng dần
  ownerCode: string                              // mã nhân sự sale sở hữu
  ownerName: string | null
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
  customerName: string
  phone: string
  need: string | null                            // nhu cầu
  budget: Money                                   // ngân sách
  districts: string[]                            // danh sách quận/khu vực
  district: string                               // derived: districts.join(", ")
  project: string | null
  moveInDate: DateKey | null                     // ngày dự kiến ở
  source: CustomerSource
  status: CustomerStatus
  temperature: CustomerTemperature
  nextFollowDate: DateKey | null                 // ngày chăm tiếp theo
  lastContactDate: DateKey | null                // mặc định = createdAt
  note: string | null
}
```
- Bắt buộc: `customerName`, `phone`, `ownerCode`.
- Chỉ nhân viên Sale sở hữu lead được đọc/sửa/xóa (`ownerCode = employee.employeeCode`).
- Tài nguyên API dùng `/customers`; `Customer` là khách hàng tiềm năng (lead) trong CRM.

### User (Account)
```
{
  id: string                                     // "U-ADMIN", "U-HR", ... hoặc "U-" + timestamp
  username: string                               // duy nhất, không phân biệt hoa thường khi so
  password: string                               // lưu hash phía server; chỉ trả meta, không trả giá trị
  name: string
  role: Role
  employeeCode: string | null                    // bắt buộc với employee
  team: string | null                            // bắt buộc với teamManager
  region: string | null                          // bắt buộc với regionManager
  status: AccountStatus
  createdBy: string                              // "system" | username người tạo
}
```

### KpiSettings
```
{
  bonusThreshold: Money                          // mặc định 27.000.000 — ngưỡng doanh thu để thưởng KPI
  bonusAmount: Money                             // mặc định 1.000.000 — số tiền thưởng
  raiseRules: { [coef]: { next: SalaryCoef | "", threshold: Money, months: number } }
  maintainRules: { [coef]: { threshold: Money, months: number } }
  basicFailThreshold: Money                      // mặc định 10.000.000 — KPI cơ bản
  basicFailMonths: number                        // mặc định 2
}
```
- `raiseRules` mặc định:
  - `.45 → .5`, ngưỡng 20.000.000, 2 tháng
  - `.5 → .6`, ngưỡng 30.000.000, 2 tháng
  - `.6 → .7`, ngưỡng 150.000.000, 6 tháng
  - `.7 → ""` (cao nhất), ngưỡng 0, 0 tháng
- `maintainRules` mặc định (2 tháng mỗi bậc): `.45 → 10tr`, `.5 → 15tr`, `.6 → 20tr`, `.7 → 25tr`.
- Thay đổi `kpiSettings` → tính lại `kpiTarget` cho mọi nhân sự.

### ManagerSalarySettings
```
{
  rules: ManagerSalaryRule[]                     // thang lương quản lý team
  regionRules: { [regionKey]: RegionManagerSettings }   // cấu hình lương QLKV theo khu vực
  regionProfitTransfers: ProfitTransfer[]
  companyCost: Money                             // chi phí tổng công ty
  regionManagerTeams: { [key]: string }          // gán team trực thuộc QLKV
}
```

### ManagerSalaryRule
```
{
  from: Money                                    // doanh thu từ (bậc)
  baseSalary: Money                              // lương cơ bản
  kpiRate: number                                // tỷ lệ KPI (0.07 = 7%)
}
```
- Mặc định: `50tr → 3,5tr / 7%`; `91tr → 6tr / 8%`; `151tr → 9tr / 9%`; `251tr → 15tr / 10%`.
- Lương KPI = `doanh thu đã thu × kpiRate − baseSalary`, với `revenueStep = floor(paidGdtc / 1.000.000) × 1.000.000`.

### RegionManagerSettings
```
{
  regionName: string
  regionCost: Money                              // chi phí khu vực
  projectBringCost: Money                        // chi phí dự án mang về
  companyCost: Money                             // chi phí công ty
  regionProfitRate: number                       // mặc định 1 (100%)
  companyProfitRate: number                      // mặc định 0
  qlkvRate: number                               // mặc định 0.05 — lương QLKV = paidGdtc × 5%
  ceoRate: number                                // mặc định 0.02 — lương CEO = paidGdtc × 2%
  qlkvSalaryOverride: Money | ""                 // ghi đè lương QLKV
  ceoShareOverride: Money | ""                   // ghi đè lương CEO
}
```

### ProfitTransfer
```
{
  id: string                                     // "RPT-" + timestamp
  fromRegion: string
  toRegion: string
  rate: Percent                                  // % phân bổ
}
```
- Phân bổ = `round(commonProfit(fromRegion) × rate / 100)`; `fromRegion !== toRegion`.

### Receipt
```
{
  receiptNo: string                              // mặc định "PT-HH-YYYYMM"
  receiptDate: DateKey | null
  recipient: string                              // mặc định "Chủ đầu tư (CĐT) và BQL tòa nhà"
  cdtSigner: string | null                       // người ký CĐT
  companySigner: string                          // mặc định "NGUYỄN VĂN TƯƠI"
  note: string | null
  supportAmount: Money                           // hỗ trợ khách; = min(totalCommission, nhập)
  accountName: string                            // mặc định "CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP"
  accountNumber: string                          // mặc định "2006411"
  bank: string                                   // mặc định VietinBank CN4
  lines: ReceiptLine[]                           // dòng giao dịch gộp
  totalCommission: Money                          // sum(projectCommission của dòng gộp)
  netCommission: Money                           // max(0, totalCommission − supportAmount)
  qrUrl: string | null                           // VietQR URL khi có bank code
}
```

### ReceiptLine
```
{
  seq: number
  depositDate: DateKey | null
  customer: string
  phone: string | null
  project: string
  room: string
  roomPrice: Money
  term: number
  commissionRate: number
  projectCommission: Money
  dealType: DealType
  actualGdtcDate: DateKey | null
}
```
- Gộp theo `customer + project + room`, lấy `projectCommission` cao nhất.

### TeamManagerPayrollRow
```
{
  team: string
  staffCount: number
  paidGdtc: Money
  revenueStep: Money                            // floor(paidGdtc/1e6)*1e6
  baseSalary: Money
  kpiSalary: Money                              // max(0, round(revenueStep × kpiRate − baseSalary))
  totalSalary: Money
  tax: Money                                    // totalSalary ≥ 5tr ? 10% : 0
  netIncome: Money
  rule: ManagerSalaryRule | null
}
```

### RegionManagerPayroll
```
{
  region: string
  settings: RegionManagerSettings
  companyRevenue: Money
  paidGdtc: Money
  saleSalary: Money
  managerTeams: string[]
  managerSalary: Money
  qlkvSalary: Money                             // override ?? round(paidGdtc × qlkvRate)
  ceoShare: Money                               // override ?? round(paidGdtc × ceoRate)
  regionCost: Money
  projectBringCost: Money
  companyCost: Money                            // companyRevenue ? round(companyCostSetting × paidGdtc / companyRevenue) : 0
  commonProfit: Money                           // max(0, paidGdtc − saleSalary − managerSalary − qlkvSalary − ceoShare − regionCost − projectBringCost − companyCost)
  regionProfit: Money                           // round(commonProfit × regionProfitRate)
  companyProfit: Money                          // round(commonProfit × companyProfitRate)
  income: Money
  tax: Money
  netIncome: Money
}
```
- Chia lợi nhuận QLKV: tháng 50%, quý 30% (cộng dồn), năm 20% (cộng dồn).
- Lương team trực thuộc QLKV: `round(directTeamRevenue × 0.08)`.

### PayrollPerson
```
{
  code: string
  name: string
  team: string | null
  region: string | null
  bankAccount: string | null
  bank: string | null
  salaryCoef: SalaryCoef
  depositRevenue: Money
  gdtcRevenue: Money
  paidGdtcRevenue: Money                        // Σ gdtcRevenue của DT `Đã Thu HH` (TRƯỚC VAT)
  paidNetRevenue: Money                         // Σ netRevenue của DT `Đã Thu HH` (SAU VAT)
  gdtcAfterVat: Money
  paidGdtcAfterVat: Money                       // max(0, paidNetRevenue − deduction)
  revenueDeduction: Money                       // payrollDeductions[code]
  salaryAdvance: Money                          // payrollAdvances[code]
  incomeBeforeAdvance: Money                    // max(0, round(paidGdtcAfterVat × salaryCoef + kpiBonus))
  kpiRevenue: Money
  kpiBonus: Money                               // kpiRevenue ≥ bonusThreshold ? bonusAmount : 0
  incomeBeforeTax: Money                        // max(0, incomeBeforeAdvance − salaryAdvance)
  tax: Money                                    // incomeBeforeTax ≥ 5tr ? round(×0.1) : 0
  netIncome: Money                              // incomeBeforeTax − tax
  deals: number
  status: PayrollStatus
}
```

## Request Types

### Auth
```
LoginRequest { username: string, password: string }
```

### Users
```
CreateUserRequest { username, password, name, role: Role, employeeCode?: string, team?: string, region?: string }
UpdateUserRequest { name?, role?, employeeCode?, team?, region? }   // role đổi theo roleCreateRules
ResetPasswordRequest { newPassword?: string }                          // mặc định "123456"
UpdateUserStatusRequest { status: AccountStatus }
```

### Transactions
```
CreateTransactionsRequest { dealType, depositDate?, customer, phone?, ownerInfo?, project, district?, room,
  deposit?, roomPrice?, term?, commissionRate?, expectedGdtcDate?, ownerInfo?, note?,
  allocations: [ { employeeCode, ratio?, depositRevenue?, gdtcRevenue?, vat?, netRevenue? } ] }
  // mỗi allocation tạo một Transaction độc lập
UpdateTransactionRequest { field: string, value: any }
  // field ∈ dealType, depositDate, customer, phone, ownerInfo, project, district, room, deposit,
  // roomPrice, term, commissionRate, projectCommission, expectedGdtcDate, actualGdtcDate, commissionDate,
  // employeeCode, employee, team, region, ratio, paymentRoute, paymentDueDate, receiptSentDate, note, ...
  // recalc phụ thuộc khi đổi roomPrice/commissionRate/ratio/dealType/actualGdtcDate/projectCommission
DeleteTransactionsRequest { batchId?: string, filter?: TransactionFilter }   // bắt buộc có một trong hai
ImportTransactionsRequest { file: File }            // xlsx/xls/csv/tsv, 26 cột chuẩn hóa
ConfirmReceiptSentRequest { receiptDate: DateKey, groupKeys: string[] }      // keys = customer+project+room
```

### TransactionFilter (dùng chung query)
```
TransactionFilter {
  query?, ownerInfo?, team?, region?, status? (DealType), paymentRoute?, commissionDate? (DateKey),
  gdtcMonth? (Month), overdue? ("gdtc" | "payment")
}
```

### Employees
```
CreateEmployeeRequest { startDate?, code, name, phone?, birthDate?, citizenId?, bankAccount?, bank?,
  team?, region?, salaryCoef? (=0.45), cccdBack?, portrait? }
UpdateEmployeeRequest { field: string, value: any }
  // field: code (cascade), name, phone, birthDate, citizenId, bankAccount, bank, team, region,
  // employmentStatus (ghi statusHistory), ...
UpdateCoefRequest { coef: SalaryCoef, note?: string }    // ghi salaryHistory "HR sửa hệ số thủ công"
ImportEmployeesRequest { file: File }                    // 16 cột, upsert theo code
ApproveRaiseRequest { ids?: string[] }                 // batch: duyệt tăng hệ số theo danh sách Employee.id
```

### Payroll
```
ClosePayrollRequest { month: Month, status: PayrollStatus }   // kế toán: "Chưa chốt"/"Đã chốt lương"; giám đốc: "Đã thanh toán lương"
UpdateDeductionRequest { amount: Money }
UpdateAdvancesRequest { amount: Money }
```

### ManagerPayroll
```
UpdateKpiPerformanceRequest { performance: Percent }     // mặc định 100; scale lương KPI
UpdateRegionManagerSettingsRequest {
  regionCost?, projectBringCost?, regionProfitRate?, companyProfitRate?,
  qlkvRate?, ceoRate?, qlkvSalaryOverride?, ceoShareOverride?, teamManagerTeams?: string[]
}
CreateProfitTransferRequest { fromRegion, toRegion, rate: Percent }
UpdateProfitTransferRequest { fromRegion?, toRegion?, rate? }
```

### Customers
```
CreateCustomerRequest { customerName, phone, need?, budget?, districts?, project?, moveInDate?,
  source?, temperature?, nextFollowDate?, note? }
UpdateCustomerRequest { field: string, value: any }
UpdateCustomerDistrictsRequest { districts: string[] }
```

### Settings
```
UpdateKpiSettingsRequest { path: string, value: any }     // dotted path trong KpiSettings; recalc kpiTarget toàn bộ
UpdateManagerSalaryRequest { rule?: ManagerSalaryRule, rules?: ManagerSalaryRule[], companyCost?: Money }  // rules sort theo from; companyCost = chi phí tổng công ty
CreateCatalogItemRequest { name: string, parentName?: string }   // server cấp id cho catalog item
UpdateTeamManagerRequest { manager: string }              // mã/ten nhân sự hoặc ""
UpdateTeamRegionRequest { region: string }                // cascade region cho mọi nhân sự trong team
UpdateRegionOwnerRequest { owner: string }                // tên/code nhân sự hoặc "CEO"
```

## Response Types

### Auth
```
AuthResponse { token: string, user: UserSummary }
UserSummary { id, username, name, role, employeeCode?, team?, region? }
```

### Users
```
UserListResponse { items: User[], total }
UserResponse { user: User }
```

### Transactions
```
TransactionListResponse { items: Transaction[], total }
TransactionResponse { transaction: Transaction }
ImportResultResponse { inserted: number, batchId: string, errors: string[] }
ReceiptResponse { receipt: Receipt }
```

### Employees
```
EmployeeListResponse { items: Employee[], total }
EmployeeResponse { employee: Employee }
EmployeeHistoryResponse { salaryHistory: SalaryHistoryEntry[], statusHistory: StatusHistoryEntry[], resignedDate: DateKey | null }
ApproveRaiseBatchResponse { approved: number, rejected: number }
```

### Payroll
```
PayrollResponse { month: Month, monthStatus: PayrollStatus, people: PayrollPerson[], totals: PayrollTotals }
PayrollTotals { gdtcRevenue, paidGdtcRevenue, paidNetRevenue, netRevenue, incomeBeforeTax, tax, netIncome, kpiBonus }
PayrollPersonResponse { person: PayrollPerson }
```

### ManagerPayroll
```
ManagerPayrollResponse { month: Month, rows: TeamManagerPayrollRow[], totals }
RegionManagerPayrollResponse { month: Month, items: RegionManagerPayroll[], totals }
RegionProfitTrackResponse { year: number, managers: [...], companyProfitByMonth: [...] }
ProfitTransferResponse { transfer: ProfitTransfer }
```

### Customers
```
CustomerListResponse { items: Customer[], total }
CustomerResponse { customer: Customer }
```

### Settings
```
SettingsResponse {
  teams: { id, name, manager, region }[],
  regions: { id, name, owner }[],
  kpi: KpiSettings,
  managerSalary: ManagerSalarySettings
}
```

### Revenue
```
RevenueSummaryResponse { totals: { depositRevenue, gdtcRevenue, paidGdtcRevenue, paidNetRevenue, kpiRevenue, totalIncome }, scope }
SalesRankingListResponse { scope: "company"|"region"|"team", items: [{ name, kpiRevenue, rank }] }
DistrictRevenueResponse { month: Month, districts: [{ district, kpiRevenue, dealCount }] }
RevenueByYearResponse { year: number, byMonth: Money[12], scope: "company"|"team"|"region"|"self" }
CollectionTrackingResponse { month: Month, byDate: [{ date: DateKey, amount: Money }], byRoute: [{ route: string, amount: Money }] }
```

### Me / Nhân sự theo dõi
```
MeOverviewResponse { person, kpiBonusInfo, revenueByYear, coefTimeline, achievements, kpiRules }
MeKpiResponse { kpiBonusInfo, kpiRules }
MeAchievementsResponse { achievements: [{ month, content, coef }] }
MeSalaryHistoryResponse { salaryHistory: [{ month, coef, note }] }
EmployeeSummaryResponse { hslDistribution, headcountChanges, revenueByRegion, ... }

// Ma trận 12 tháng của MỘT nhân sự — `/me/revenues`, `/employees/{id}/revenues`.
EmployeeRevenueMetrics { month, kpiRevenue, paidGdtcRevenue, paidNetRevenue, incomeBeforeTax, tax, netIncome }
EmployeeRevenueTrackingResponse { year, metrics: EmployeeRevenueMetrics[month 1..12] }

// Ma trận 12 tháng của NHIỀU nhân sự — `/employees/revenues`.
EmployeeRevenueRow { code, name, team, region, metrics: EmployeeRevenueMetrics[month 1..12] }
EmployeeRevenueMatrixResponse { year, metrics: EmployeeRevenueMetrics[month 1..12], people: EmployeeRevenueRow[] }

// Ma trận 12 tháng của MỘT nhóm — `/teams/{id}/revenues`, `/regions/{id}/revenues`.
// `groups` chỉ là phân rã headcount; doanh thu theo nhóm nằm ở GroupRevenueMatrixResponse.
GroupRevenueMetric { month, dealCount, depositRevenue, gdtcRevenue, kpiRevenue, paidGdtcRevenue, paidNetRevenue }
GroupRow { team, region, headcount, metrics: GroupRevenueMetric[month 1..12] }
GroupRevenueTrackingResponse { year, scope, metrics: GroupRevenueMetric[month 1..12], groups: GroupRow[] }

// Ma trận 12 tháng của NHIỀU nhóm — `/teams/revenues`, `/regions/revenues`.
GroupRevenueMatrixResponse { year, scope, metrics: GroupRevenueMetric[month 1..12], groups: GroupRow[] }
BirthdayListResponse { month: Month, items: [{ code, name, team, region, birthDate, day, age, isToday, employmentStatus }] }
```

### Teams & Regions
```
TeamListResponse { items: [{ id, name, manager, region }] }
RegionListResponse { items: [{ id, name, owner }] }
```

### Alerts
```
AlertsResponse { missing: Transaction[], overduePayment: Transaction[], overdueGdtc: Transaction[] }
```
