# Manager Payroll

Prefix: `/manager-payrolls` — Bảng lương Quản lý Team & Quản lý Khu Vực (QLKV). Phụ trợ: `/region-transfers` — Phân bổ lợi nhuận liên khu vực.

- `month`/`year` luôn truyền qua query param.
- Path param `{id}` (team/khu vực) = id trong danh mục catalog; tên team/khu vực chỉ dùng nội bộ (`teamManagerKpiPerformanceMap`, `regionRules`).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /manager-payrolls

Desc: Bảng lương quản lý team theo kỳ.

**Access:** Director, TeamManager, RegionManager

**Rules:**
- `teamManager` → chỉ phiếu lương của chính mình:
  - PHIẾU LƯƠNG SALE PHÒNG (thu nhập sale của bản thân theo công thức bảng lương KPI).
  - PHIẾU LƯƠNG QUẢN LÝ TEAM: `Lương cơ bản + Lương KPI − Thuế TNCN`.
- `regionManager` → chuyển sang dữ liệu lương QLKV (xem `GET /manager-payrolls/regions`).
- `director` → bảng lương quản lý team cho **mọi team**; lọc theo team/khu vực; dòng gồm Mã NV, Tên, Doanh Thu, Lương cơ bản, Lương KPI, Tổng lương, Hiệu suất KPI % (mặc định 100), Thuế, Net.
- Công thức (bậc `ManagerSalaryRule`):
  - `revenueStep = floor(paidGdtc / 1.000.000) × 1.000.000`
  - `kpiSalary = max(0, round(revenueStep × kpiRate − baseSalary))`
  - `tax = totalSalary ≥ 5.000.000 ? round(totalSalary × 0.1) : 0`
  - `netIncome = totalSalary − tax`
- Với `director`: `kpiSalary = round(baseKpi × performance / 100)` khi có ghi đè hiệu suất KPI.
- Team trực thuộc QLKV và team "CÔNG TY" bị loại khỏi danh sách lương quản lý team thông thường.

**Request:** Query: `month`, `team?`, `region?`
**Response:** `ManagerPayrollResponse`

## PUT /manager-payrolls/teams/{id}/kpi-performance

Desc: Ghi đè hiệu suất KPI % cho một team.

**Access:** Director only

**Rules:**
- Mặc định `100`; giá trị áp dụng scale `kpiSalary` của quản lý team trong kỳ.
- Lưu vào `teamManagerKpiPerformanceMap`.

**Request:** `UpdateKpiPerformanceRequest`
**Response:** 204 No Content

## GET /manager-payrolls/regions

Desc: Phiếu lương & bảng tích lũy lợi nhuận của Quản lý Khu Vực.

**Access:** Director, RegionManager

**Rules:**
- `regionManager` → chỉ khu vực phụ trách của mình; `director` → tất cả khu vực.
- Cấu trúc phiếu: Doanh thu CTY/KV, Team QLKV, Lương Sale, Lương Team QLKV, Lương Leader, % QLKV, % CEO, Chi phí KV, Dự án mang về, Chi phí CTY, Lợi nhuận chung, LN KV, LN tháng/quý/năm, LN CTY, Thu nhập.
- Công thức (`RegionManagerPayroll`):
  - `qlkvSalary = override ?? round(paidGdtc × qlkvRate)` (mặc định 5%).
  - `ceoShare = override ?? round(paidGdtc × ceoRate)` (mặc định 2%).
  - `companyCost = companyRevenue ? round(companyCostSetting × paidGdtc / companyRevenue) : 0`.
  - `commonProfit = max(0, paidGdtc − saleSalary − managerSalary − qlkvSalary − ceoShare − regionCost − projectBringCost − companyCost)`.
  - `regionProfit = round(commonProfit × regionProfitRate)`; `companyProfit = round(commonProfit × companyProfitRate)`.
  - Lương team trực thuộc QLKV: `round(directTeamRevenue × 0.08)`; lương leader còn lại = `max(0, managerSalary − lương trực thuộc cũ)`.
- Chia lợi nhuận: tháng 50%, quý 30% (cộng dồn), năm 20% (cộng dồn); thu nhập = lương trực thuộc + lương QLKV + phần chia lợi nhuận tháng.
- Thuế TNCN: `income ≥ 5.000.000 ? 10% : 0`.
- Kèm "Bảng tích lũy lợi nhuận năm" (LN khu vực theo tháng/quý/năm).

**Request:** Query: `month`, `region?`, `manager?`
**Response:** `RegionManagerPayrollResponse`

## PUT /manager-payrolls/regions/{id}/settings

Desc: Cập nhật cấu hình lương QLKV cho một khu vực.

**Access:** Director only

**Rules:**
- Path param `{id}` = id khu vực trong danh mục (server resolve sang tên khu vực nội bộ).
- Chỉnh được: chi phí khu vực, dự án mang về, tỷ lệ lợi nhuận khu vực/công ty, % QLKV, % CEO, ghi đè lương QLKV, ghi đè lương CEO, danh sách team trực thuộc QLKV.
- Gán team trực thuộc QLKV lưu vào `regionManagerTeams`.
- Chi phí tổng công ty (`companyCost`) cập nhật qua `PUT /settings/manager-salary` (xem [settings.md](./settings.md)).
- Mọi thay đổi ảnh hưởng lại toàn bộ phiếu lương QLKV của kỳ.

**Request:** `UpdateRegionManagerSettingsRequest`
**Response:** 204 No Content

## GET /manager-payrolls/regions/profit-tracking

Desc: Theo dõi lợi nhuận Khu Vực - Công Ty theo năm (12 tháng).

**Access:** Director only

**Rules:**
- Mỗi QLKV một dòng: LN Khu Vực, LN Tháng, LN tích lũy quý/năm theo từng tháng; cộng dòng tổng công ty.
- Dữ liệu từ chuỗi tính toán lợi nhuận theo tháng/quý/năm (xem `GET /manager-payrolls/regions`).

**Request:** Query: `year`
**Response:** `RegionProfitTrackResponse`

## POST /region-transfers

Desc: Tạo quy tắc phân bổ lợi nhuận liên khu vực.

**Access:** Director only

**Rules:**
- `fromRegion` và `toRegion` phải khác nhau — trùng → 422.
- `rate` là phần trăm; số tiền chuyển = `round(commonProfit(fromRegion) × rate / 100)`.
- Số tiền chuyển được cộng vào lợi nhuận khu vực nhận và trừ khỏi khu vực nguồn.

**Request:** `CreateProfitTransferRequest`
**Response:** `ProfitTransferResponse` (201)

## PUT /region-transfers/{id}

Desc: Sửa quy tắc phân bổ lợi nhuận liên khu vực.

**Access:** Director only

**Rules:**
- Áp dụng lại ràng buộc `fromRegion !== toRegion`.
- Thay đổi ảnh hưởng lại lợi nhuận kỳ hiện tại và các kỳ sau.

**Request:** `UpdateProfitTransferRequest`
**Response:** `ProfitTransferResponse`

## DELETE /region-transfers/{id}

Desc: Xóa quy tắc phân bổ lợi nhuận liên khu vực.

**Access:** Director only

**Rules:**
- Xóa quy tắc; dữ liệu lợi nhuận đã phân bổ các kỳ trước không tự hoàn trả (ghi nhận audit nếu cần).

**Request:** Không có body
**Response:** 204 No Content

## GET /manager-payrolls/export

Desc: Xuất bảng lương QLKV ra file Excel.

**Access:** Director only

**Rules:**
- File `.xls` 18 cột theo bảng lương QLKV của director (QLKV, Khu vực, Team QLKV, DT khu vực, Lương Sale, Lương Team QLKV, Lương Leader, Lương QLKV, Lương CEO, Chi phí KV, Dự án mang về, Chi phí CTY, Lợi nhuận chung, LN KV, LN CTY, Thu nhập, % LN KV, % LN CTY) kèm hàng tổng.
- Tên file `bang-luong-qlkv-mqhouse-<month>.xls`.

**Request:** Query: `month`
**Response:** File `.xls`
