# Me

Prefix: `/me` — Dữ liệu cá nhân của người dùng hiện tại (luôn scope về chính mình, server tự xác định `user.employeeCode`).

- Thay thế `GET /dashboard/employee` và biến thể cá nhân của theo dõi doanh thu.
- Dữ liệu của nhân sự khác (dành cho Director/HR/Quản lý): xem `GET /employees/{id}/revenues`.

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /me/overview

Desc: Tổng quan cá nhân của Nhân viên Sale.

**Access:** Employee only

**Rules:**
- Thẻ hồ sơ + thông báo thưởng KPI (đạt/đang tiến tới ngưỡng `bonusThreshold`).
- "Sơ đồ Thống Kê Theo Năm" 12 tháng; "Quá trình hệ số lương" (timeline từ `salaryHistory`); "Lịch sử thành tích" (từ `achievementHistory`).
- "Bảng KPI để tăng Hệ Số Lương": ngưỡng tăng theo `raiseRules` và ngưỡng duy trì theo `maintainRules`.

**Request:** Query: `month`
**Response:** `MeOverviewResponse`

## GET /me/revenues

Desc: Theo dõi doanh thu Sale – Lương của bản thân theo năm (ma trận 12 tháng).

**Access:** Requires sign-in (không phải `accountant`, scope tự động = bản thân)

**Rules:**
- Chỉ số theo 12 tháng: Doanh thu KPI, GDTC đã thu, Lương trước thuế, Thuế TNCN, Thu nhập sau thuế.
- Số liệu lương theo công thức `PayrollPerson` từng tháng.

**Request:** Query: `year`
**Response:** `EmployeeRevenueTrackingResponse`

## GET /me/kpi

Desc: Thông tin KPI thưởng lương của bản thân và ngưỡng tăng/duy trì hệ số.

**Access:** Employee only

**Rules:**
- Trả về `kpiBonusInfo` (doanh thu KPI đạt, trạng thái thưởng) và `kpiRules` (`raiseRules`, `maintainRules`).
- Cấu hình lấy từ `kpiSettings` (xem [settings.md](./settings.md)).

**Request:** Không có body
**Response:** `MeKpiResponse`

## GET /me/achievements

Desc: Lịch sử thành tích của bản thân.

**Access:** Employee only

**Rules:**
- Dữ liệu từ `achievementHistory` (kỳ đạt, nội dung, hệ số tại kỳ).

**Request:** Không có body
**Response:** `MeAchievementsResponse`

## GET /me/salary-history

Desc: Quá trình hệ số lương của bản thân (timeline).

**Access:** Employee only

**Rules:**
- Dữ liệu từ `salaryHistory` (tháng, hệ số, ghi chú).

**Request:** Không có body
**Response:** `MeSalaryHistoryResponse`
