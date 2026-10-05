# Payroll

Prefix: `/payrolls` — Bảng lương & KPI Sale. `month` luôn truyền qua query param.

- Path param `{id}` = `Employee.id` (khóa kỹ thuật); `payrollDeductions`/`payrollAdvances` lưu theo `Employee.code` nội bộ.

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /payrolls

Desc: Bảng lương & KPI theo kỳ; mỗi nhân sự một dòng với đầy đủ chỉ tiêu tính lương.

**Access:** Requires sign-in (scoped)

**Rules:**
- Phạm vi:
  - `employee` → chỉ phiếu lương cá nhân của mình.
  - `teamManager` → nhân sự thuộc team phụ trách.
  - `regionManager` → nhân sự thuộc khu vực phụ trách.
  - `admin/director/accountant/hr` → toàn công ty.
- Công thức tính từng nhân sự (`PayrollPerson`):
  - `paidGdtcRevenue` = doanh thu GDTC/Đã Thu HH đã thu trong kỳ.
  - `paidGdtcAfterVat = max(0, paidNetRevenue − revenueDeduction)`.
  - `incomeBeforeAdvance = max(0, round(paidGdtcAfterVat × salaryCoef + kpiBonus))`.
  - `kpiBonus = kpiRevenue ≥ kpiSettings.bonusThreshold ? kpiSettings.bonusAmount : 0`.
  - `incomeBeforeTax = max(0, incomeBeforeAdvance − salaryAdvance)`.
  - `tax = incomeBeforeTax ≥ 5.000.000 ? round(incomeBeforeTax × 0.1) : 0`.
  - `netIncome = incomeBeforeTax − tax`.
- Kỳ được ghi đè: trạng thái cấp tháng (`payrollMonthStatus[month]`) ưu tiên hơn trạng thái cấp nhân sự.
- Nhân sự `employee`/`teamManager` chỉ thấy thẻ tổng rút gọn (doanh thu đã thu, sau VAT).

**Request:** Query: `month`, `query?`, `team?`, `region?`, `status?` + `page`, `pageSize`
**Response:** `PayrollResponse`

## POST /payrolls/close

Desc: Chốt lương / reset trạng thái lương cho bộ lọc nhân sự của kỳ.

**Access:** Accountant or Director

**Rules:**
- Kế toán được đặt `Chưa chốt` (reset) hoặc `Đã chốt lương`; Giám đốc được đặt `Đã thanh toán lương`.
- Hành động theo bộ lọc hiện tại (mã, team, khu vực, trạng thái):
  - Ghi `payrollMonthStatus[month] = status`.
  - Đồng thời ghi `payrollStatus[code] = status` cho từng nhân sự trong bộ lọc.
- `Đã chốt lương`/`Đã thanh toán lương` → khóa kỳ: chặn thêm/sửa/xóa/import giao dịch của kỳ (409).
- Trạng thái có thể quay về `Chưa chốt` bởi kế toán để mở lại kỳ.
- Mọi thay đổi nên được lưu nhật ký audit (ai, khi nào, kỳ nào).

**Request:** `ClosePayrollRequest`
**Response:** `PayrollResponse`

## PUT /payrolls/employees/{id}/deduction

Desc: Nhập "Trừ Doanh thu" cho một nhân sự trong kỳ.

**Access:** Accountant or Director

**Rules:**
- Lưu vào `payrollDeductions[code]`; ảnh hưởng `paidGdtcAfterVat = max(0, paidNetRevenue − deduction)`.
- Giá trị âm bị chặn hoặc quy về 0.

**Request:** Query: `month`; `UpdateDeductionRequest`
**Response:** `PayrollPersonResponse`

## PUT /payrolls/employees/{id}/advances

Desc: Nhập "Ứng lương" cho một nhân sự trong kỳ.

**Access:** Accountant or Director

**Rules:**
- Lưu vào `payrollAdvances[code]`; ảnh hưởng `incomeBeforeTax = max(0, incomeBeforeAdvance − advance)`.
- Giá trị âm bị chặn hoặc quy về 0.

**Request:** Query: `month`; `UpdateAdvancesRequest`
**Response:** `PayrollPersonResponse`

## GET /payrolls/export

Desc: Xuất bảng lương KPI ra file Excel.

**Access:** Accountant, Director, RegionManager (chặn `employee`, `teamManager`)

**Rules:**
- File `.xls` 19 cột gồm STK, Ngân hàng, Trừ Doanh thu, Ứng lương, Thưởng KPI, Thuế TNCN, Trạng thái.
- Tên file `bang-luong-kpi-mqhouse-<month>.xls`.

**Request:** Query: `month`
**Response:** File `.xls`

## GET /payrolls/export/vietinbank

Desc: Xuất file lương ngân hàng theo mẫu VietinBank.

**Access:** Accountant, Director, RegionManager (chặn `employee`, `teamManager`)

**Rules:**
- Dựa template `.xls` 2 sheet: `Danh sach` (STT, mã, CCCD, nội dung, tên, thuế, tiền, STK, ngân hàng) và `Danh sach CCCD&TNCN`.
- Nội dung chi: `Chi luong CTV dot 1 thang M`; đầu file: tên công ty MQHouse, tài khoản chuyển 20064111, ngày chi lương 20/MM/YYYY.
- Tên người hưởng: viết hoa, bỏ dấu tiếng Việt.
- Chỉ đưa nhân sự có `incomeBeforeTax > 0`; tiền = `netIncome`, thuế = thuế TNCN.
- Tên file `file-luong-ngan-hang-vietinbank-<month>.xls`.

**Request:** Query: `month`
**Response:** File `.xls`
