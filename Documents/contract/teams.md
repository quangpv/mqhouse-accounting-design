# Teams

Prefix: `/teams` — Danh mục team (quản lý, khu vực mặc định) và theo dõi doanh thu theo team.

- Path param `{id}` = id trong danh mục (server cấp); tên team chỉ dùng nội bộ (`teamRegionMap`, `teamManagerMap`).
- Nguồn: tách từ `/settings/catalogs/teams` cũ (xem [settings.md](./settings.md)).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /teams

Desc: Danh sách team trong danh mục (kèm quản lý và khu vực mặc định).

**Access:** HR or Director

**Rules:**
- Trả về từng team với `manager` (`teamManagerMap`) và `region` mặc định (`teamRegionMap`).

**Request:** Không có body
**Response:** `TeamListResponse`

## POST /teams

Desc: Thêm team vào danh mục.

**Access:** HR or Director

**Rules:**
- Tên team chuẩn hóa không dấu khi so trùng (không phân biệt hoa thường); trùng → 409.
- Khởi tạo mapping `teamRegionMap[team]` (khu vực mặc định) và `teamManagerMap[team] = ""`.

**Request:** `CreateCatalogItemRequest`
**Response:** 201 No Content

## DELETE /teams/{id}

Desc: Xóa team khỏi danh mục.

**Access:** HR or Director

**Rules:**
- Nếu team đang được nhân sự hoặc giao dịch sử dụng → 409 kèm cảnh báo "team đang được sử dụng".

**Request:** Không có body
**Response:** 204 No Content

## PUT /teams/{id}/manager

Desc: Gán quản lý cho team.

**Access:** HR or Director

**Rules:**
- Giá trị là mã/tên nhân sự (datalist) hoặc chuỗi rỗng để gỡ quản lý.
- Lưu vào `teamManagerMap`.

**Request:** `UpdateTeamManagerRequest`
**Response:** 204 No Content

## PUT /teams/{id}/region

Desc: Đặt khu vực mặc định cho team.

**Access:** HR or Director

**Rules:**
- Lưu vào `teamRegionMap`.
- **Cascade:** mọi nhân sự trong team chưa có khu vực được gán khu vực mặc định này.

**Request:** `UpdateTeamRegionRequest`
**Response:** 204 No Content

## GET /teams/revenues

Desc: Theo dõi doanh thu của **toàn bộ team** theo năm trong một response (ma trận 12 tháng × từng team). Đây là endpoint màn hình "Theo Dõi Doanh Thu Team - Khu Vực" dùng; `/teams/{id}/revenues` chỉ trả về một team.

**Access:** Director, HR, TeamManager, RegionManager (không phải `accountant`, không phải `employee`)

**Rules:**
- Mỗi phần tử trong `groups` là một team kèm headcount và 12 tháng chỉ số; `metrics` là tổng hợp của toàn bộ `groups`.
- Phạm vi: `teamManager` → chỉ team của mình; `regionManager` → các team thuộc khu vực phụ trách; còn lại → toàn công ty.
- Bộ lọc `region` chỉ áp dụng cho admin/director/HR.

**Request:** Query: `year`, `region?`
**Response:** `GroupRevenueMatrixResponse`

## GET /teams/{id}/revenues

Desc: Theo dõi doanh thu của team theo năm (ma trận 12 tháng).

**Access:** Director, HR, TeamManager, RegionManager (không phải `accountant`, không phải `employee`)

**Rules:**
- Nhóm theo Team kèm số nhân sự; chỉ số theo 12 tháng: Tổng giao dịch, Doanh thu cọc, Doanh thu GDTC, Doanh thu KPI, GDTC đã thu.
- Phạm vi: `teamManager` → chỉ team của mình (không lọc team/khác); `regionManager` → team thuộc khu vực phụ trách; còn lại → toàn công ty.
- `groups` ở response này chỉ là phân rã headcount, không chứa doanh thu theo từng nhóm (xem `GroupRevenueMatrixResponse`).

**Request:** Query: `year`
**Response:** `GroupRevenueTrackingResponse`
