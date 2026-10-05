# Employees

Prefix: `/employees` — Hồ sơ nhân sự gốc (Nhân sự).

- Path param `{id}` dùng khóa kỹ thuật `Employee.id` (server cấp). `Employee.code` (mã NV) là khóa nghiệp vụ, được giao dịch tham chiếu qua `employeeCode`.

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /employees

Desc: Danh sách hồ sơ nhân sự với các chỉ tiêu KPI/đánh giá.

**Access:** Admin, Director, HR

**Rules:**
- Bộ lọc: tìm kiếm (mã NV/tên/CCCD/SĐT), team, khu vực, tình trạng hoạt động (`EmploymentStatus`), đánh giá (đề xuất tăng/không đạt/...), bậc HSL (0.45/0.5/0.6/0.65–0.7).
- Với mỗi nhân sự, server trả thêm kết quả tự động đánh giá KPI (`review`):
  - Đề xuất tăng hệ số `0.45 → 0.5`, `0.5 → 0.6`, `0.6 → 0.7` khi đủ điều kiện.
  - `Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc` khi bậc 0.45 dưới ngưỡng cơ bản 2 tháng.
  - `Không đạt KPI duy trì, đề xuất về HSL 0.45/0.5` khi dưới ngưỡng duy trì (quy tắc tại `kpiSettings`).
  - `Theo dõi tiếp` khi đạt.
- Phạm vi: toàn công ty cho Admin/Director/HR.

**Request:** Query: `query?`, `team?`, `region?`, `status?`, `coef?`, `employmentStatus?` + `page`, `pageSize`
**Response:** `EmployeeListResponse`

## GET /employees/summary

Desc: Tổng quan nhân sự: phân bổ hệ số lương theo khu vực, biến động nhân sự tháng, doanh thu đã thu theo hệ số lương.

**Access:** Admin, Director, HR

**Rules:**
- "Biến động nhân sự trong tháng": Tổng, Đang hoạt động, Mới, Nghỉ, Tăng/Giảm HSL, Được cấp mã, Chưa mã.
- Phân bổ HSL theo khu vực (đếm và %), doanh thu đã thu theo khu vực × hệ số lương.
- HR đạt cùng nội dung qua màn hình `dashboard` khi vai trò `hr`.

**Request:** Query: `month`, `region?`
**Response:** `EmployeeSummaryResponse`

## GET /employees/birthdays

Desc: Thông báo sinh nhật nhân sự trong kỳ.

**Access:** Admin or HR

**Rules:**
- Lọc nhân sự có `birthDate` trùng tháng kỳ dữ liệu; sắp theo ngày sinh.
- Các thẻ: Sinh nhật trong tháng / Đang hoạt động / Hôm nay.
- Nhãn: `Sinh nhật hôm nay` khi trùng ngày hôm nay; ngược lại `Sắp sinh nhật`.
- Kèm tuổi và tình trạng hoạt động.
- Dữ liệu nguồn: cột ngày sinh trong hồ sơ nhân sự.

**Request:** Query: `month`
**Response:** `BirthdayListResponse`

## GET /employees/revenues

Desc: Theo dõi doanh thu Sale – Lương theo năm cho **nhiều nhân sự cùng lúc** (ma trận 12 tháng × từng người). Đây là endpoint màn hình "Theo Dõi Doanh Thu Sale - Lương" dùng; `/employees/{id}/revenues` chỉ trả về một người.

**Access:** Director, HR, TeamManager, RegionManager, Employee (không phải `accountant`)

**Rules:**
- Mỗi phần t�� trong `people` là một nhân sự kèm 12 tháng chỉ số; `metrics` là tổng hợp của toàn bộ `people`.
- Phạm vi: `employee` → chỉ bản thân; `teamManager` → nhân sự thuộc team; `regionManager` → nhân sự thuộc khu vực; còn lại → toàn công ty.
- Bộ lọc `team` / `region` chỉ áp dụng cho admin/director/HR. Quản lý đã bị giới hạn theo phạm vi nên bộ lọc không thể mở rộng kết quả ra ngoài phạm vi của họ.
- Số liệu lương theo công thức `PayrollPerson` từng tháng.

**Request:** Query: `year`, `team?`, `region?`
**Response:** `EmployeeRevenueMatrixResponse`

## GET /employees/{id}/revenues

Desc: Theo dõi doanh thu Sale – Lương theo năm (ma trận 12 tháng theo một nhân sự).

**Access:** Director, HR, TeamManager, RegionManager, Employee (không phải `accountant`)

**Rules:**
- Chỉ số theo 12 tháng: Doanh thu KPI, GDTC đã thu, Lương trước thuế, Thuế TNCN, Thu nhập sau thuế.
- Phạm vi: `employee` → chỉ truy cập bản thân (hoặc dùng `/me/revenues`); `teamManager` → nhân sự thuộc team; `regionManager` → nhân sự thuộc khu vực; còn lại → toàn công ty.
- Số liệu lương theo công thức `PayrollPerson` từng tháng.

**Request:** Query: `year`
**Response:** `EmployeeRevenueTrackingResponse`

## POST /employees

Desc: Tạo hồ sơ nhân sự ban đầu.

**Access:** HR or Director

**Rules:**
- Bắt buộc: `code` (viết hoa, duy nhất), `name`, `citizenId`. Trùng `code` → 409.
- `salaryCoef` mặc định `0.45`; `kpiTarget = coefPlan(salaryCoef).threshold`.
- Khởi tạo theo mặc định: `employmentStatus = "Đang hoạt động"`, `payrollStatus = "Chưa chốt"`, khấu trừ/ứng lương = 0, `hrActions = "Chờ duyệt"`, `salaryHistory = [{month: salaryCoefSince, coef, note: "Hệ số ban đầu"}]`, `codeAssignedDate = đầu tháng hiện tại`.
- `cccdBack`/`portrait` nhận tên file ảnh đã upload.

**Request:** `CreateEmployeeRequest`
**Response:** `EmployeeResponse` (201)

## PATCH /employees/{id}

Desc: Sửa một trường hồ sơ nhân sự.

**Access:** HR or Director

**Rules:**
- Đổi `code`: cascade — đổi khóa trong `defaultPeople`, `payrollStatus`, `payrollDeductions`, `payrollAdvances`, `hrActions` và ghi đè `employeeCode` trên mọi giao dịch.
- Đổi `employmentStatus` (ghi `statusHistory`):
  - `Chưa mã` → `Đang hoạt động`: ghi `codeAssignedDate` (đầu tháng).
  - → `Đã Nghỉ`: ghi `resignedDate`.
  - Mọi chuyển trạng thái nối thêm bản ghi `statusHistory {date, month, from, to}`.
- Thay đổi `salaryCoef` thủ công: ghi `salaryHistory` với note `HR sửa hệ số thủ công` và cập nhật `kpiTarget`.

**Request:** `UpdateEmployeeRequest`
**Response:** `EmployeeResponse`

## PATCH /employees/{id}/coefficient

Desc: Đổi hệ số lương thủ công cho một nhân sự.

**Access:** HR or Director

**Rules:**
- Ghi `salaryHistory` note `HR sửa hệ số thủ công`.
- Cập nhật `salaryCoefSince` và `kpiTarget` theo bậc mới.

**Request:** `UpdateCoefRequest`
**Response:** `EmployeeResponse`

## PUT /employees/import

Desc: Import hồ sơ nhân sự từ file Excel/CSV theo mẫu 16 cột.

**Access:** HR or Director

**Rules:**
- Mẫu cột: Mã NV, Nhân sự, SĐT, Ngày vào làm, Ngày sinh, CCCD, STK, Ngân hàng, Team, Khu vực, HSL Hiện Tại, HSL từ tháng, Doanh Thu KPI, Tình trạng hoạt động, Hình CCCD, Hình nhân sự.
- Upsert theo `code`: thêm mới / cập nhật / bỏ qua — trả về số lượng từng loại.
- Team/khu vực mới tự thêm vào danh mục.
- Cột "Doanh Thu KPI" ghi vào `kpiHistory[tháng hiện tại]` nếu có.
- `salaryHistory` khởi tạo note `Import ban đầu`; nhân sự mới nhận `status = "Hồ sơ mới"`.

**Request:** `ImportEmployeesRequest` (multipart)
**Response:** `ImportResultResponse` (201)

## GET /employees/export-accounting

Desc: Xuất dữ liệu nhân sự đẩy qua kế toán (file Excel).

**Access:** HR or Director

**Rules:**
- File 19 cột gồm HSL Phấn Đấu, KPI phấn đấu, Đánh giá, Duyệt — dữ liệu kế toán dùng để chốt lương.
- File đặt tên `du-lieu-nhan-su-ke-toan-<month>.xls`.

**Request:** Query: `month`
**Response:** File `.xls`

## POST /employees/{id}/approve-raise

Desc: Duyệt tăng hệ số lương cho một nhân sự (sau đề xuất tự động).

**Access:** HR or Director

**Rules:**
- Chỉ duyệt được khi `review.canIncrease = true` (đã đủ cửa sổ tháng và đạt ngưỡng KPI theo `kpiSettings.raiseRules`).
- Duyệt → áp hệ số mới, `salaryCoefSince = tháng hiện tại`, cập nhật `kpiTarget`, ghi `salaryHistory` note `Duyệt tăng hệ số từ X lên Y`, reset `hrActions = "Chờ duyệt"` (vòng đánh giá lại).

**Request:** Không có body
**Response:** `EmployeeResponse`

## POST /employees/approve-raise

Desc: Duyệt tăng hệ số hàng loạt theo danh sách id nhân sự.

**Access:** HR or Director

**Rules:**
- Chỉ duyệt các nhân sự có `review.canIncrease = true`; nhân sự không đủ điều kiện bị bỏ qua (đếm vào `rejected`).
- Mỗi nhân sự được duyệt ghi `salaryHistory` note `Duyệt hàng loạt...` và reset `hrActions = "Chờ duyệt"`.

**Request:** `ApproveRaiseRequest`
**Response:** `ApproveRaiseBatchResponse`

## GET /employees/{id}/history

Desc: Lịch sử hệ số lương và tình trạng làm việc của nhân sự.

**Access:** HR or Director

**Rules:**
- Trả về `salaryHistory`, `statusHistory`, `resignedDate` (nếu có).

**Request:** Không có body
**Response:** `EmployeeHistoryResponse`

## DELETE /employees/{id}

Desc: Xóa một hồ sơ nhân sự.

**Access:** HR or Director

**Rules:**
- Yêu cầu xác nhận; xóa khỏi `people`, `defaultPeople`, `payrollStatus`, `payrollDeductions`, `payrollAdvances`, `hrActions`.
- Giao dịch tham chiếu mã nhân sự này **không bị xóa** (giữ nguyên lịch sử doanh thu).

**Request:** Không có body
**Response:** 204 No Content

## DELETE /employees

Desc: Xóa nhân sự hàng loạt theo bộ lọc.

**Access:** HR or Director

**Rules:**
- Bắt buộc có bộ lọc đang áp dụng (không cho xóa toàn bộ).
- Yêu cầu chuỗi xác nhận `XOA <số lượng>` từ người dùng trước khi thực thi.
- Hành vi xóa giống `DELETE /employees/{id}` cho từng mã.

**Request:** Query: `query?`, `team?`, `region?`, `status?`, `coef?`, `employmentStatus?`
**Response:** 204 No Content
