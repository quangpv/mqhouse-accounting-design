# Regions

Prefix: `/regions` — Danh mục khu vực (chủ sở hữu) và theo dõi doanh thu theo khu vực.

- Path param `{id}` = id trong danh mục (server cấp); tên khu vực chỉ dùng nội bộ (`regionOwnerMap`).
- Nguồn: tách từ `/settings/catalogs/regions` cũ (xem [settings.md](./settings.md)).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /regions

Desc: Danh sách khu vực trong danh mục (kèm chủ sở hữu).

**Access:** HR or Director

**Rules:**
- Trả về từng khu vực với `owner` (`regionOwnerMap`; có thể là `"CEO"`).

**Request:** Không có body
**Response:** `RegionListResponse`

## POST /regions

Desc: Thêm khu vực vào danh mục.

**Access:** HR or Director

**Rules:**
- Tên khu vực chuẩn hóa khi so trùng; trùng → 409.
- Khởi tạo `regionOwnerMap[region] = ""` (có thể gán `"CEO"`).

**Request:** `CreateCatalogItemRequest`
**Response:** 201 No Content

## DELETE /regions/{id}

Desc: Xóa khu vực khỏi danh mục.

**Access:** HR or Director

**Rules:**
- Nếu khu vực đang được nhân sự/team/giao dịch sử dụng → 409 kèm cảnh báo.
- Khu vực `"CÔNG TY"` là đặc biệt (không nằm trong bảng lương QLKV) — không xóa.

**Request:** Không có body
**Response:** 204 No Content

## PUT /regions/{id}/owner

Desc: Gán chủ sở hữu (Quản lý Khu Vực) cho khu vực.

**Access:** HR or Director

**Rules:**
- Giá trị là tên/code nhân sự hoặc `"CEO"`.
- Lưu vào `regionOwnerMap`.

**Request:** `UpdateRegionOwnerRequest`
**Response:** 204 No Content

## GET /regions/revenues

Desc: Theo dõi doanh thu của **toàn bộ khu vực** theo năm trong một response (ma trận 12 tháng × từng khu vực).

**Access:** Director, HR, TeamManager, RegionManager (không phải `accountant`, không phải `employee`)

**Rules:**
- Mỗi phần tử trong `groups` là một khu vực kèm headcount và 12 tháng chỉ số; `metrics` là tổng hợp của toàn bộ `groups`.
- Phạm vi: `regionManager` → chỉ khu vực của mình; `teamManager` → khu vực phụ trách của team mình; còn lại → toàn công ty.
- Bộ lọc `team` chỉ áp dụng cho admin/director/HR, và nó thu hẹp **cả doanh thu tính trong dòng** chứ không chỉ headcount.

**Request:** Query: `year`, `team?`
**Response:** `GroupRevenueMatrixResponse`

## GET /regions/{id}/revenues

Desc: Theo dõi doanh thu của khu vực theo năm (ma trận 12 tháng).

**Access:** Director, HR, TeamManager, RegionManager (không phải `accountant`, không phải `employee`)

**Rules:**
- Nhóm theo Khu vực + Team kèm số nhân sự; chỉ số theo 12 tháng: Tổng giao dịch, Doanh thu cọc, Doanh thu GDTC, Doanh thu KPI, GDTC đã thu.
- Phạm vi: `regionManager` → chỉ khu vực của mình; `teamManager` → team thuộc khu vực phụ trách của mình; còn lại → toàn công ty.
- `groups` ở response này chỉ là phân rã headcount, không chứa doanh thu theo từng nhóm (xem `GroupRevenueMatrixResponse`).

**Request:** Query: `year`
**Response:** `GroupRevenueTrackingResponse`
