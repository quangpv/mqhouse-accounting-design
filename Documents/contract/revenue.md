# Revenue

Prefix: `/revenues` — Doanh thu & xếp hạng (chỉ đọc). Phụ trợ: `/sales/rankings` — Xếp hạng nhân sự theo doanh thu KPI.

- `month`/`year` luôn truyền qua query param.
- Thay thế các endpoint cũ `/dashboard/*`, `/reports/*`, `/rankings` (chỉ đọc, không đổi ngữ nghĩa).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /revenues/summary

Desc: Tổng quan điều hành theo vai trò (các thẻ KPI chính theo kỳ).

**Access:** Requires sign-in (scoped)

**Rules:**
- Phạm vi theo vai trò: `employee` → cá nhân; `teamManager` → team; `regionManager` → khu vực; còn lại → toàn công ty.
- Chỉ tiêu chính: Tổng doanh thu cọc, Tổng doanh thu GDTC, GDTC đã thu, KPI, Tổng thu nhập Sale.
- Các phần đi kèm khác của màn hình tổng quan tách thành các tài nguyên riêng: xem `GET /sales/rankings`, `GET /revenues/districts`, `GET /revenues`, `GET /revenues/collections`.

**Request:** Query: `month`, `team?`, `region?`
**Response:** `RevenueSummaryResponse`

## GET /revenues/districts

Desc: Bảng doanh thu theo quận.

**Access:** Director only

**Rules:**
- Gộp doanh thu KPI theo `district` trong kỳ; kèm số giao dịch nếu cần.

**Request:** Query: `month`
**Response:** `DistrictRevenueResponse`

## GET /revenues

Desc: Sơ đồ doanh thu theo năm (12 tháng).

**Access:** Requires sign-in (scoped)

**Rules:**
- `year` mặc định = năm hiện tại nếu bỏ trống.
- `director/accountant/hr` → toàn công ty ("Sơ đồ Doanh Thu Theo Năm").
- `teamManager`/`regionManager` → biến thể phạm vi ("Sơ đồ Thống Kê Theo Năm").
- `employee` → biểu đồ cá nhân (nằm trong `GET /me/overview`).

**Request:** Query: `year?`
**Response:** `RevenueByYearResponse`

## GET /revenues/collections

Desc: Theo dõi thu tiền theo ngày và theo nguồn thu.

**Access:** Requires sign-in (không phải `employee`)

**Rules:**
- Theo ngày: dòng tiền thu hoa hồng (`commissionDate`) trong kỳ.
- Theo nguồn thu: nhóm theo `paymentRoute` (TKDN / Tiền mặt / khu vực).

**Request:** Query: `month`, `team?`, `region?`
**Response:** `CollectionTrackingResponse`

## GET /sales/rankings

Desc: Bảng xếp hạng nhân sự theo doanh thu KPI.

**Access:** Requires sign-in (không phải `employee`)

**Rules:**
- Phạm vi theo vai trò: Top Công ty (`company`), Top Khu vực (`region`), Top Team (`team`).
- Xếp hạng theo `kpiRevenue` giảm dần; chỉ nhân sự có dữ liệu trong kỳ.
- `employee` không truy cập (403 hoặc rỗng).

**Request:** Query: `month`, `scope` (`company|region|team`), `team?`, `region?`
**Response:** `SalesRankingListResponse`
