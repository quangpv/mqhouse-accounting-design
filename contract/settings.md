# Settings

Prefix: `/settings` — Danh mục team/khu vực và cấu hình lương/KPI.

- Path param `{id}` (team/khu vực) = id trong danh mục catalog (server cấp); tên team/khu vực chỉ dùng nội bộ (`teamRegionMap`, `teamManagerMap`, `regionOwnerMap`).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /settings

Desc: Lấy toàn bộ danh mục và cấu hình: team, khu vực, KPI, lương quản lý.

**Access:** HR or Director

**Rules:**
- Trả về: danh sách team (kèm quản lý và khu vực mặc định), danh sách khu vực (kèm chủ sở hữu), `KpiSettings`, `ManagerSalarySettings`.
- Không chứa dữ liệu nhạy cảm ngoài phạm vi cấu hình.

**Request:** Không có body
**Response:** `SettingsResponse`

## PUT /settings/kpi

Desc: Cập nhật cấu hình KPI thưởng lương và quy tắc tăng/duy trì hệ số.

**Access:** HR or Director

**Rules:**
- Chỉnh được: `bonusThreshold`, `bonusAmount`, `raiseRules.<coef>.threshold`, `maintainRules.<coef>.threshold` (đường dẫn dotted).
- Sau khi thay đổi, **tính lại `kpiTarget` cho mọi nhân sự** theo bậc HSL hiện tại.
- Giá trị phải dương; `raiseRules` bậc `.7` không có `next` (bậc cao nhất).

**Request:** `UpdateKpiSettingsRequest`
**Response:** `SettingsResponse`

## PUT /settings/manager-salary

Desc: Cập nhật thang lương quản lý team.

**Access:** HR or Director

**Rules:**
- Mỗi bậc gồm `from`, `baseSalary`, `kpiRate`; danh sách tự sắp xếp theo `from` tăng dần.
- Công thức giữ nguyên: `kpiSalary = max(0, round(revenueStep × kpiRate − baseSalary))`.

**Request:** `UpdateManagerSalaryRequest`
**Response:** `SettingsResponse`

## POST /settings/catalogs/teams

Desc: Thêm team vào danh mục.

**Access:** HR or Director

**Rules:**
- Tên team chuẩn hóa không dấu khi so trùng (không phân biệt hoa thường); trùng → 409.
- Khởi tạo mapping `teamRegionMap[team]` (khu vực mặc định) và `teamManagerMap[team] = ""`.

**Request:** `CreateCatalogItemRequest`
**Response:** 201 No Content

## DELETE /settings/catalogs/teams/{id}

Desc: Xóa team khỏi danh mục.

**Access:** HR or Director

**Rules:**
- Nếu team đang được nhân sự hoặc giao dịch sử dụng → 409 kèm cảnh báo "team đang được sử dụng".

**Request:** Không có body
**Response:** 204 No Content

## PUT /settings/teams/{id}/manager

Desc: Gán quản lý cho team.

**Access:** HR or Director

**Rules:**
- Giá trị là mã/tên nhân sự (datalist) hoặc chuỗi rỗng để gỡ quản lý.
- Lưu vào `teamManagerMap`.

**Request:** `UpdateTeamManagerRequest`
**Response:** 204 No Content

## PUT /settings/teams/{id}/region

Desc: Đặt khu vực mặc định cho team.

**Access:** HR or Director

**Rules:**
- Lưu vào `teamRegionMap`.
- **Cascade:** mọi nhân sự trong team chưa có khu vực được gán khu vực mặc định này.

**Request:** `UpdateTeamRegionRequest`
**Response:** 204 No Content

## POST /settings/catalogs/regions

Desc: Thêm khu vực vào danh mục.

**Access:** HR or Director

**Rules:**
- Tên khu vực chuẩn hóa khi so trùng; trùng → 409.
- Khởi tạo `regionOwnerMap[region] = ""` (có thể gán `"CEO"`).

**Request:** `CreateCatalogItemRequest`
**Response:** 201 No Content

## DELETE /settings/catalogs/regions/{id}

Desc: Xóa khu vực khỏi danh mục.

**Access:** HR or Director

**Rules:**
- Nếu khu vực đang được nhân sự/team/giao dịch sử dụng → 409 kèm cảnh báo.
- Khu vực `"CÔNG TY"` là đặc biệt (không nằm trong bảng lương QLKV) — không xóa.

**Request:** Không có body
**Response:** 204 No Content

## PUT /settings/regions/{id}/owner

Desc: Gán chủ sở hữu (Quản lý Khu Vực) cho khu vực.

**Access:** HR or Director

**Rules:**
- Giá trị là tên/code nhân sự hoặc `"CEO"`.
- Lưu vào `regionOwnerMap`.

**Request:** `UpdateRegionOwnerRequest`
**Response:** 204 No Content
