# Settings

Prefix: `/settings` — Cấu hình lương/KPI.

- Danh mục team/khu vực chuyển thành tài nguyên riêng: xem [teams.md](./teams.md) (`/teams`) và [regions.md](./regions.md) (`/regions`).
- Phân bổ lợi nhuận liên khu vực: xem [manager-payroll.md](./manager-payroll.md) (`/region-transfers`).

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
- Cũng cập nhật `companyCost` (chi phí tổng công ty) nếu gửi kèm — áp cho mọi khu vực theo tỷ trọng doanh thu (cấu hình QLKV cấp công ty).

**Request:** `UpdateManagerSalaryRequest`
**Response:** `SettingsResponse`
