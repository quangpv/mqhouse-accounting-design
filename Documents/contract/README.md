# MQHouse Accounting — API Contract

Hệ thống quản trị doanh thu, giao dịch, lương, KPI sale, team, khu vực và phân quyền theo vai trò của MQHouse. Nguồn tham chiếu hiện tại là prototype `screens/` (chạy hoàn toàn client-side, dữ liệu lưu trong `localStorage`); tài liệu này mô tả dạng API dự kiến cho backend.

Ngôn ngữ tài liệu: tiếng Việt. Các nhãn cấu trúc (`Desc:`, `**Access:**`, `**Rules:**`, `**Request:**`, `**Response:**`) được giữ nguyên để có thể kiểm tra bằng máy.

## Domain Files Index

| Domain | File | Prefix | Mô tả |
|---|---|---|---|
| Auth | [auth.md](./auth.md) | `/auth` | Đăng nhập, đăng xuất, phiên làm việc |
| Người dùng | [users.md](./users.md) | `/users` | Quản lý tài khoản người dùng, khóa/mở khóa, reset mật khẩu |
| Giao dịch | [transactions.md](./transactions.md) | `/transactions`, `/receipts` | CRUD giao dịch, import/export, cảnh báo giao dịch, phiếu thu hoa hồng, xác nhận gửi phiếu thu |
| Nhân sự | [employees.md](./employees.md) | `/employees` | Hồ sơ nhân sự gốc, KPI, tổng quan nhân sự, sinh nhật, theo dõi doanh thu, đề xuất/duyệt tăng hệ số lương |
| Lương Sale | [payroll.md](./payroll.md) | `/payrolls` | Bảng lương KPI, chốt lương, khấu trừ/ứng lương, xuất lương |
| Lương Quản lý | [manager-payroll.md](./manager-payroll.md) | `/manager-payrolls`, `/region-transfers` | Lương Team/QLKV, phân bổ lợi nhuận liên khu vực |
| Khách hàng | [customers.md](./customers.md) | `/customers` | CRM cá nhân của Sale: lead, trạng thái, lịch chăm sóc |
| Doanh thu | [revenue.md](./revenue.md) | `/revenues`, `/sales` | Tổng quan doanh thu, doanh thu theo quận/năm/thu tiền, xếp hạng sale |
| Tôi | [me.md](./me.md) | `/me` | Tổng quan cá nhân, theo dõi doanh thu/lương bản thân, KPI, thành tích, lịch sử hệ số |
| Team | [teams.md](./teams.md) | `/teams` | Danh mục team, gán quản lý/khu vực, theo dõi doanh thu team |
| Khu vực | [regions.md](./regions.md) | `/regions` | Danh mục khu vực, gán chủ sở hữu, theo dõi doanh thu khu vực |
| Cài đặt | [settings.md](./settings.md) | `/settings` | Cấu hình KPI, cấu hình lương quản lý |
| Kiểu dữ liệu | [types.md](./types.md) | — | Enum, thực thể, request/response types |
| Hệ thống | [system.md](./system.md) | — | Job nền, chuyển kỳ, khóa kỳ lương, tương tác ngoài HTTP |

## Global Rules

### Authentication

- Mọi hành động đều yêu cầu phiên đăng nhập còn hiệu lực, trừ endpoint được đánh dấu **Public**.
- Đăng nhập thành công trả về phiên (session); phiên kết thúc khi đăng xuất hoặc tài khoản bị khóa.
- Tài khoản bị khóa (`locked`) không được phép đăng nhập.
- Khi đăng nhập:
  - Vai trò `admin` hoạt động như `director` trên mọi màn hình (quyền dữ liệu toàn công ty), nhưng vẫn giữ quyền quản lý tài khoản.
  - Tài khoản `employee`/`teamManager`/`regionManager` có phạm vi dữ liệu theo mã nhân sự / team / khu vực (xem Authorization).

### Authorization — phạm vi dữ liệu theo vai trò

| Vai trò | Phạm vi dữ liệu |
|---|---|
| `admin` | Toàn hệ thống (hoạt động như `director` + quản lý tài khoản) |
| `director` | Toàn công ty |
| `accountant` | Toàn công ty |
| `hr` | Toàn công ty (hồ sơ nhân sự, KPI, danh mục) |
| `employee` | Chỉ bản thân theo mã nhân sự (`employeeCode`) |
| `teamManager` | Chỉ team phụ trách |
| `regionManager` | Chỉ khu vực phụ trách |

- Dữ liệu thuộc phạm vi được lọc ở tầng truy vấn (server phải áp dụng scope, không dựa vào client).
- Nhân sự thuộc scope của team/quản lý khu vực xác định qua `employee.team`, `employee.region`, `teamRegionMap[team]`.

### Access labels (bộ nhãn chuẩn của dự án)

| Nhãn | Nghĩa |
|---|---|
| `Public` | Không cần đăng nhập |
| `Requires sign-in` | Mọi tài khoản đã đăng nhập |
| `Admin only` | Chỉ vai trò Admin |
| `Admin or HR` | Chỉ hai vai trò Admin và HR |
| `Accountant or Director` | Chỉ hai vai trò Kế toán và Giám đốc |
| `Accountant or Admin` | Chỉ hai vai trò Kế toán và Admin |
| `HR or Director` | Chỉ hai vai trò HR và Giám đốc |
| `Director only` | Chỉ vai trò Giám đốc |
| `Employee only` | Chỉ vai trò Nhân viên Sale |
| `Owner only` | Chỉ người sở hữu tài nguyên (kèm vai trò nếu cần) |

### Khóa kỳ lương (Payroll lock cascade)

- Khi kỳ dữ liệu (tháng `YYYY-MM`) có trạng thái `Đã chốt lương` hoặc `Đã thanh toán lương`, **mọi thao tác ghi vào giao dịch của kỳ đó bị chặn**: thêm, sửa, xóa, import, xác nhận gửi phiếu thu.
- Muốn sửa giao dịch, kế toán phải reset kỳ về `Chưa chốt` trước (xem [payroll.md](./payroll.md) `POST /payrolls/close`).
- Khóa áp dụng cho giao dịch có kỳ hiển thị = tháng của giao dịch (xem [system.md](./system.md) — chuyển kỳ).

### Quy tắc số học và định dạng

- Mọi số tiền đều là số nguyên VND, làm tròn bằng `Math.round` (bán nguyên → lên).
- Định dạng hiển thị: `vi-VN`, hậu tố `đ`; số hệ số hiển thị không định dạng thập phân phức tạp.
- Công thức doanh thu (đầy đủ tại [types.md](./types.md) `Transaction`):
  - `projectCommission = round(roomPrice × commissionRate)`
  - `depositRevenue = round(projectCommission × ratio)` (bằng 0 nếu hủy giao dịch)
  - `gdtcRevenue = depositRevenue` (chỉ khi `dealType` là `GDTC` hoặc `Đã Thu HH`; ngược lại 0)
  - `vat = round(gdtcRevenue × 0.1)`
  - `netRevenue = round(gdtcRevenue − vat)`
- Hủy giao dịch (`dealType = Hủy giao dịch`) buộc `depositRevenue`, `gdtcRevenue`, `vat`, `netRevenue` bằng 0.

### Error Responses

| Tình huống | Kết quả |
|---|---|
| Không đăng nhập / phiên hết hạn | 401 — Authentication required |
| Không đủ quyền truy cập | 403 — Forbidden |
| Tài nguyên không tồn tại | 404 — The requested item does not exist |
| Kỳ lương đã chốt, không cho ghi giao dịch | 409 — Payroll period is locked |
| Dữ liệu đầu vào không hợp lệ / thiếu trường bắt buộc | 422 — Unprocessable Entity (kèm danh sách lỗi theo field) |
| Trùng dữ liệu duy nhất (mã nhân sự, username) | 409 — Conflict |
| Lỗi máy chủ | 500 — Internal Server Error |

### Pagination

- Danh sách dùng chung một dạng phân trang: `?page=1&pageSize=50` (mặc định `page=1`, `pageSize=50`, tối đa `pageSize=500`).
- Response phân trang trả về `{ items, page, pageSize, total }`.
- Các endpoint báo cáo/tổng quan trả toàn bộ trong phạm vi đã lọc (không phân trang).

## RBAC Matrix

Quy ước: `Y` = cho phép; `-` = không; `Y*` = chỉ phạm vi của mình (xem chú thích dưới bảng).

| Endpoint | ADMIN | DIRECTOR | ACCOUNTANT | HR | EMPLOYEE | TEAM_MANAGER | REGION_MANAGER | Public |
|---|---|---|---|---|---|---|---|---|
| `POST /auth/login` | - | - | - | - | - | - | - | Y |
| `POST /auth/logout` | Y | Y | Y | Y | Y | Y | Y | - |
| `GET /users` | Y | - | - | Y | - | - | - | - |
| `POST /users` | Y | - | - | Y | - | - | - | - |
| `PATCH /users/{id}` | Y | - | - | Y | - | - | - | - |
| `PUT /users/{id}/password` | Y | - | - | Y | - | - | - | - |
| `PUT /users/{id}/status` | Y | - | - | Y | - | - | - | - |
| `DELETE /users/{id}` | Y | - | - | Y | - | - | - | - |
| `GET /transactions` | Y | Y | Y | Y | Y* | Y* | Y* | - |
| `POST /transactions` | Y | Y | Y | - | - | - | - | - |
| `PATCH /transactions/{id}` | Y | Y | Y | - | - | - | - | - |
| `DELETE /transactions` | Y | Y | Y | - | - | - | - | - |
| `PUT /transactions/import` | Y | Y | Y | - | - | - | - | - |
| `GET /transactions/export` | Y | Y | Y | Y | - | - | Y | - |
| `GET /receipts` | Y | - | Y | - | - | - | - | - |
| `POST /receipts/{id}/send` | Y | - | Y | - | - | - | - | - |
| `GET /transactions/alerts` | Y | - | Y | - | - | - | - | - |
| `GET /employees` | Y | Y | - | Y | - | - | - | - |
| `POST /employees` | Y | Y | - | Y | - | - | - | - |
| `PATCH /employees/{id}` | Y | Y | - | Y | - | - | - | - |
| `PATCH /employees/{id}/coefficient` | Y | Y | - | Y | - | - | - | - |
| `PUT /employees/import` | Y | Y | - | Y | - | - | - | - |
| `GET /employees/export-accounting` | Y | Y | - | Y | - | - | - | - |
| `POST /employees/{id}/approve-raise` | Y | Y | - | Y | - | - | - | - |
| `POST /employees/approve-raise` | Y | Y | - | Y | - | - | - | - |
| `GET /employees/{id}/history` | Y | Y | - | Y | - | - | - | - |
| `DELETE /employees/{id}` | Y | Y | - | Y | - | - | - | - |
| `DELETE /employees` | Y | Y | - | Y | - | - | - | - |
| `GET /employees/summary` | Y | Y | - | Y | - | - | - | - |
| `GET /employees/birthdays` | Y | - | - | Y | - | - | - | - |
| `GET /employees/{id}/revenues` | Y | Y | - | Y | Y* | Y* | Y* | - |
| `GET /employees/revenues` | Y | Y | - | Y | Y* | Y* | Y* | - |
| `GET /payrolls` | Y | Y | Y | Y | Y* | Y* | Y* | - |
| `POST /payrolls/close` | Y | Y | Y | - | - | - | - | - |
| `PUT /payrolls/employees/{id}/deduction` | Y | Y | Y | - | - | - | - | - |
| `PUT /payrolls/employees/{id}/advances` | Y | Y | Y | - | - | - | - | - |
| `GET /payrolls/export` | Y | Y | Y | - | - | - | Y | - |
| `GET /payrolls/export/vietinbank` | Y | Y | Y | - | - | - | Y | - |
| `GET /manager-payrolls` | Y | Y | - | - | - | Y | Y | - |
| `PUT /manager-payrolls/teams/{id}/kpi-performance` | Y | Y | - | - | - | - | - | - |
| `GET /manager-payrolls/regions` | Y | Y | - | - | - | - | Y | - |
| `PUT /manager-payrolls/regions/{id}/settings` | Y | Y | - | - | - | - | - | - |
| `GET /manager-payrolls/regions/profit-tracking` | Y | Y | - | - | - | - | - | - |
| `POST /region-transfers` | Y | Y | - | - | - | - | - | - |
| `PUT /region-transfers/{id}` | Y | Y | - | - | - | - | - | - |
| `DELETE /region-transfers/{id}` | Y | Y | - | - | - | - | - | - |
| `GET /manager-payrolls/export` | Y | Y | - | - | - | - | - | - |
| `GET /customers` | - | - | - | - | Y | - | - | - |
| `POST /customers` | - | - | - | - | Y | - | - | - |
| `PATCH /customers/{id}` | - | - | - | - | Y** | - | - | - |
| `PUT /customers/{id}/districts` | - | - | - | - | Y** | - | - | - |
| `DELETE /customers/{id}` | - | - | - | - | Y** | - | - | - |
| `GET /revenues/summary` | Y | Y | Y | Y | Y* | Y* | Y* | - |
| `GET /revenues/districts` | Y | Y | - | - | - | - | - | - |
| `GET /revenues` | Y | Y | Y | Y | Y* | Y* | Y* | - |
| `GET /revenues/collections` | Y | Y | Y | Y | - | Y | Y | - |
| `GET /sales/rankings` | Y | Y | Y | Y | - | Y | Y | - |
| `GET /me/overview` | - | - | - | - | Y | - | - | - |
| `GET /me/revenues` | Y | Y | - | Y | Y | Y | Y | - |
| `GET /me/kpi` | - | - | - | - | Y | - | - | - |
| `GET /me/achievements` | - | - | - | - | Y | - | - | - |
| `GET /me/salary-history` | - | - | - | - | Y | - | - | - |
| `GET /teams` | Y | Y | - | Y | - | - | - | - |
| `POST /teams` | Y | Y | - | Y | - | - | - | - |
| `DELETE /teams/{id}` | Y | Y | - | Y | - | - | - | - |
| `PUT /teams/{id}/manager` | Y | Y | - | Y | - | - | - | - |
| `PUT /teams/{id}/region` | Y | Y | - | Y | - | - | - | - |
| `GET /teams/{id}/revenues` | Y | Y | - | Y | - | Y | Y | - |
| `GET /teams/revenues` | Y | Y | - | Y | - | Y | Y | - |
| `GET /regions` | Y | Y | - | Y | - | - | - | - |
| `POST /regions` | Y | Y | - | Y | - | - | - | - |
| `DELETE /regions/{id}` | Y | Y | - | Y | - | - | - | - |
| `PUT /regions/{id}/owner` | Y | Y | - | Y | - | - | - | - |
| `GET /regions/{id}/revenues` | Y | Y | - | Y | - | Y | Y | - |
| `GET /regions/revenues` | Y | Y | - | Y | - | Y | Y | - |
| `GET /settings` | Y | Y | - | Y | - | - | - | - |
| `PUT /settings/kpi` | Y | Y | - | Y | - | - | - | - |
| `PUT /settings/manager-salary` | Y | Y | - | Y | - | - | - | - |

**Chú thích:**
- `Y*` = chỉ dữ liệu trong phạm vi của vai trò: `employee` → bản thân (`employeeCode`); `teamManager` → team phụ trách; `regionManager` → khu vực phụ trách.
- `Y**` = `Owner only`: chỉ nhân viên Sale sở hữu lead (`customer.ownerCode = user.employeeCode`).
- Cột `ADMIN` phản ánh quyền thực tế của Admin sau khi hoạt động như `director` cộng thêm quyền tài khoản; không có cột riêng cho `admin` vì Admin tự chuyển đổi.
- `POST /payrolls/close`: Kế toán và Giám đốc cùng có thể chốt, nhưng ngữ nghĩa khác nhau (xem [payroll.md](./payroll.md)).

## State Machines

### Transaction

```
Giao dịch cọc ──(cập nhật dealType = GDTC)──> GDTC ──(cập nhật dealType = Đã Thu HH)──> Đã Thu HH
     │                                         │                                         │
     └─────────────(Hủy giao dịch)─────────────┴─────────────────────────────────────────┘
                                                     │
                                                     v
                                            Hủy giao dịch  (trạng thái cuối — mọi doanh thu = 0)
```

- `dealType` do kế toán cập nhật; trạng thái giao dịch (`status`) khởi tạo bằng `dealType`.
- `Hủy giao dịch` là trạng thái cuối: loại khỏi mọi chỉ tiêu doanh thu, phiếu thu, KPI.
- Giao dịch `GDTC`/`Đã Thu HH` có dòng thu hoa hồng: `chưa thu` → (có `commissionDate`) `đã thu`; và `receiptSentDate` (đã gửi phiếu thu) cập nhật riêng.
- Hạn thanh toán (`paymentDueDate`) quá 1 ngày chưa thu → cảnh báo quá hạn thanh toán; `expectedGdtcDate` quá 15 ngày chưa có `actualGdtcDate` → cảnh báo quá hạn GDTC.

### Kỳ lương (Payroll)

```
Chưa chốt ──(kế toán: chốt)──> Đã chốt lương ──(giám đốc: thanh toán)──> Đã thanh toán lương
     ^            │                   │                                        │
     └────────────┴───────────────────┴────────(kế toán: reset)────────────────┘
```

- `Đã chốt lương` và `Đã thanh toán lương` là trạng thái đóng (lock) — chặn mọi ghi giao dịch của kỳ.
- `Chưa chốt` là trạng thái chờ (có thể mở lại).
- Trạng thái có thể đặt ở cấp tháng (`payrollMonthStatus[month]`) và cấp nhân sự (`payrollStatus[code]`); tháng ghi đè nhân sự.

### Tình trạng nhân sự (Employment)

```
Chưa mã ──(cấp mã)──> Đang hoạt động ──(nghỉ việc)──> Đã Nghỉ
   ^                       │                            │
   └───────────────────────┴────────(tái hoạt động)─────┘
```

- Mọi thay đổi ghi vào `statusHistory`; nghỉ việc ghi `resignedDate`; cấp mã ghi `codeAssignedDate`.
- Đang hoạt động / Đã Nghỉ là trạng thái cuối của chuỗi hàng tháng; `Chưa mã` chỉ nhân sự chưa được cấp mã.

### Hệ số lương (HSL / Salary Coefficient)

```
0.45 ──(2 tháng KPI ≥ 20.000.000)──> 0.5 ──(2 tháng KPI ≥ 30.000.000)──> 0.6 ──(6 tháng KPI ≥ 150.000.000)──> 0.7
```

- Ngưỡng và số tháng lấy từ `kpiSettings.raiseRules` (chỉnh được trong Cài đặt).
- Duy trì (2 tháng): 0.45 ≥ 10tr, 0.5 ≥ 15tr, 0.6 ≥ 20tr, 0.7 ≥ 25tr (`kpiSettings.maintainRules`); không đạt → đề xuất giảm bậc (xem [employees.md](./employees.md)).
- `0.6 → 0.7` xét cửa sổ 6 tháng (`HSL_06_TO_07_REVIEW_MONTHS`); các bậc khác 2 tháng (`KPI_REVIEW_MONTHS`).
- `0.7` là bậc cao nhất (không có bậc tiếp theo).

### Khách hàng tiềm năng (Customer Lead)

```
Mới → Đang tư vấn → Đã đi xem → Đang đàm phán → Đã cọc → GDTC
                                                      │
                                      Không còn nhu cầu (trạng thái cuối)
```

- `Đã cọc`, `GDTC`, `Không còn nhu cầu` là trạng thái dừng chăm sóc (không còn cảnh báo hẹn chăm tiếp theo).
- Lịch chăm: `nextFollowDate` quá hạn (nhỏ hơn hôm nay) → quá hạn; bằng hôm nay → hôm nay; trong 7 ngày tới → tuần này.

## Cross-Domain Interaction Map

```
Transactions ──(gắn employeeCode)──────────────────────────> Employees
Transactions ──(GDTC/Đã Thu HH đã thu)─────────────────────> Payroll ──(công thức)──> Thu nhập, Thuế TNCN, Net
Transactions ──(nhóm KH + dự án + phòng)──────────────────> Receipts (phiếu thu HH) ──> QR thanh toán
Receipts ──xác nhận gửi──> Transactions.receiptSentDate
Employees ──(HSL, kpiHistory)──> KPI Review ──duyệt──> Employees.salaryCoef/salaryHistory
Employees ──(birthDate)──> Birthdays (`GET /employees/birthdays`) ──> HR
Transactions ──(thiếu thông tin / quá hạn)──> Alerts (`GET /transactions/alerts`) ──> Accountant
Manager Payroll ──(commonProfit theo khu vực)──> Region Transfers (`POST /region-transfers`) ──điều chỉnh──> Lợi nhuận khu vực nhận
Region Manager Payroll ──(LN khu vực)──> Profit Tracking tháng/quý/năm (`GET /manager-payrolls/regions/profit-tracking`) ──> Thu nhập QLKV
Customers ──(nextFollowDate)──> Follow-up (hôm nay / quá hạn / tuần) ──> Sale
Settings + Teams/Regions (teamRegionMap, teamManagerMap, regionOwnerMap, kpiSettings, managerSalarySettings) ──> ảnh hưởng──> mọi domain
```

## QA Checklist (trạng thái tài liệu)

- [x] Mọi endpoint có method + path đầy đủ.
- [x] Mọi endpoint có `Desc`, `**Access:**`, `**Rules:**`, `**Request:**`/`**Response:**` (hoặc `204 No Content`).
- [x] RBAC matrix đầy đủ và khớp với các file domain.
- [x] Nhãn access dùng đúng bộ nhãn chuẩn ở trên.
- [x] Mọi role, enum, trạng thái, thực thể định nghĩa trong `types.md`.
- [x] State machine bao phủ mọi trạng thái; nêu rõ trạng thái chờ và trạng thái cuối.
- [x] Tính năng ngoài HTTP nằm trong `system.md`.
- [x] Quy tắc toàn cục tập trung tại `README.md`, không lặp trong từng domain.
- [x] Mọi link và tham chiếu type đều trỏ đúng.
- [x] Luật viết thành câu xác định hoàn chỉnh; không mơ hồ.
- [x] Pagination, error mapping, auth defaults nêu trong `README.md`.

## Nguồn tham chiếu

Prototype: `screens/index.html`, `screens/app.js`, `screens/styles.css`, `screens/tools/build-import-templates.mjs`, `screens/templates/`. Khi nguồn mâu thuẫn, ưu tiên `screens/app.js` (code) và ghi nhận mâu thuẫn trong tài liệu.
