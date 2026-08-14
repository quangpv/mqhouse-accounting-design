# Reports

Prefix: `/dashboard`, `/reports`, `/tracking`, `/rankings`, `/notifications` — Các màn hình tổng quan, xếp hạng và theo dõi (chỉ đọc).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /dashboard/overview

Desc: Tổng quan điều hành theo vai trò (KPI cards, bảng kết hợp Team–Khu vực, thu tiền, biểu đồ năm, xếp hạng).

**Access:** Requires sign-in (scoped)

**Rules:**
- Phạm vi theo vai trò: `employee` → cá nhân; `teamManager` → team; `regionManager` → khu vực; còn lại → toàn công ty.
- Chỉ tiêu chính: Tổng doanh thu cọc, Tổng doanh thu GDTC, GDTC đã thu, KPI, Tổng thu nhập Sale.
- `employee` nhận biến thể cá nhân (xem `GET /dashboard/employee`).
- `director` nhận thêm "Bảng Doanh Thu Theo Quận" (xem `GET /reports/district-revenue`).
- Kèm "Theo dõi thu tiền theo ngày / theo nguồn thu" (xem `GET /reports/collection-tracking`).

**Request:** Query: `month`, `team?`, `region?`, `ranking?` (`all|company|region|team`)
**Response:** `OverviewResponse`

## GET /dashboard/hr

Desc: Tổng quan nhân sự: phân bổ hệ số lương theo khu vực, biến động nhân sự tháng, doanh thu đã thu theo hệ số lương.

**Access:** Admin, Director, HR

**Rules:**
- "Biến động nhân sự trong tháng": Tổng, Đang hoạt động, Mới, Nghỉ, Tăng/Giảm HSL, Được cấp mã, Chưa mã.
- Phân bổ HSL theo khu vực (đếm và %), doanh thu đã thu theo khu vực × hệ số lương.
- HR đạt cùng nội dung qua `dashboard` khi vai trò `hr`.

**Request:** Query: `month`, `region?`
**Response:** `HrOverviewResponse`

## GET /dashboard/employee

Desc: Tổng quan cá nhân của Nhân viên Sale.

**Access:** Employee only

**Rules:**
- Thẻ hồ sơ + thông báo thưởng KPI (đạt/đang tiến tới ngưỡng `bonusThreshold`).
- "Sơ đồ Thống Kê Theo Năm" 12 tháng; "Quá trình hệ số lương" (timeline từ `salaryHistory`); "Lịch sử thành tích" (từ `achievementHistory`).
- "Bảng KPI để tăng Hệ Số Lương": ngưỡng tăng theo `raiseRules` và ngưỡng duy trì theo `maintainRules`.

**Request:** Query: `month`
**Response:** `EmployeeOverviewResponse`

## GET /rankings

Desc: Bảng xếp hạng nhân sự theo doanh thu KPI.

**Access:** Requires sign-in (không phải `employee`)

**Rules:**
- Phạm vi theo vai trò: Top Công ty (`company`), Top Khu vực (`region`), Top Team (`team`).
- Xếp hạng theo `kpiRevenue` giảm dần; chỉ nhân sự có dữ liệu trong kỳ.
- `employee` không truy cập (403 hoặc rỗng).

**Request:** Query: `month`, `scope` (`company|region|team`), `team?`, `region?`
**Response:** `RankingListResponse`

## GET /reports/district-revenue

Desc: Bảng doanh thu theo quận.

**Access:** Director only

**Rules:**
- Gộp doanh thu KPI theo `district` trong kỳ; kèm số giao dịch nếu cần.

**Request:** Query: `month`
**Response:** `DistrictRevenueResponse`

## GET /reports/revenue-by-year

Desc: Sơ đồ doanh thu theo năm (12 tháng).

**Access:** Requires sign-in (scoped)

**Rules:**
- `director/accountant/hr` → toàn công ty ("Sơ đồ Doanh Thu Theo Năm").
- `teamManager`/`regionManager` → biến thể phạm vi ("Sơ đồ Thống Kê Theo Năm").
- `employee` → biểu đồ cá nhân (nằm trong `GET /dashboard/employee`).

**Request:** Query: `year`
**Response:** `RevenueByYearResponse`

## GET /reports/collection-tracking

Desc: Theo dõi thu tiền theo ngày và theo nguồn thu.

**Access:** Requires sign-in (không phải `employee`)

**Rules:**
- Theo ngày: dòng tiền thu hoa hồng (`commissionDate`) trong kỳ.
- Theo nguồn thu: nhóm theo `paymentRoute` (TKDN / Tiền mặt / khu vực).

**Request:** Query: `month`, `team?`, `region?`
**Response:** `CollectionTrackingResponse`

## GET /tracking/person/{year}

Desc: Theo dõi doanh thu Sale – Lương theo năm (ma trận 12 tháng theo nhân sự).

**Access:** Director, HR, TeamManager, RegionManager, Employee (không phải `accountant`)

**Rules:**
- Chỉ số mỗi nhân sự theo 12 tháng: Doanh thu KPI, GDTC đã thu, Lương trước thuế, Thuế TNCN, Thu nhập sau thuế.
- Phạm vi: `employee` → bản thân; `teamManager` → team; `regionManager` → khu vực; còn lại → toàn công ty.
- Lọc: tìm kiếm (mã NV/tên); `team` (director/regionManager); `region` (director).
- Số liệu lương theo công thức `PayrollPerson` từng tháng.

**Request:** Path: `year`; Query: `query?`, `team?`, `region?`
**Response:** `TrackingPersonResponse`

## GET /tracking/team-region/{year}

Desc: Theo dõi doanh thu Team – Khu vực theo năm (ma trận 12 tháng).

**Access:** Director, HR, TeamManager, RegionManager (không phải `accountant`, không phải `employee`)

**Rules:**
- Nhóm theo Khu vực + Team kèm số nhân sự; chỉ số theo 12 tháng: Tổng giao dịch, Doanh thu cọc, Doanh thu GDTC, Doanh thu KPI, GDTC đã thu.
- Phạm vi: `teamManager` → team (ẩn lọc team/khu vực); `regionManager` → khu vực (ẩn lọc khu vực); còn lại → toàn công ty.
- Lọc: tìm kiếm, năm, team, khu vực.

**Request:** Path: `year`; Query: `query?`, `team?`, `region?`
**Response:** `TrackingTeamRegionResponse`

## GET /alerts/transactions

Desc: Cảnh báo giao dịch cho kế toán: thiếu thông tin, quá hạn thanh toán, quá hạn báo GDTC.

**Access:** Accountant or Admin

**Rules:**
- Nhóm 1 — Thiếu thông tin: giao dịch thiếu ít nhất một trường bắt buộc (Tình trạng, Ngày cọc, Khách hàng, SĐT, Dự án, Quận, Phòng, Giá phòng > 0, % HH > 0, Ngày GDTC dự kiến, Mã NV, Nhân sự, Team, Khu vực, Lịch hẹn thanh toán).
- Nhóm 2 — Quá hạn thanh toán > 1 ngày: `daysLate(paymentDueDate, 1) > 0` và chưa thu hoa hồng.
- Nhóm 3 — Quá hạn báo GDTC 15 ngày: `daysLate(expectedGdtcDate, 15) > 0` và chưa có `actualGdtcDate`.
- Trả về từng nhóm kèm số lượng và danh sách giao dịch vi phạm.

**Request:** Query: `month`
**Response:** `AlertsResponse`

## GET /notifications/birthdays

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
