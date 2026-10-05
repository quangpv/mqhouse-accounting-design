# Frontend Rules — Sidebar Menu & RBAC

Tài liệu quy định màn hình (sidebar menu) của prototype `screens/` và quyền truy cập từng mục theo vai trò. Nguồn tham chiếu: `screens/index.html` (menu tĩnh), `screens/app.js` — `ensureAccountNav()` (menu động) và `navVisibility()` (phân quyền hiển thị menu).

Quy ước: `Y` = hiển thị; `-` = ẩn. Đây là quyền **hiển thị menu** (UI), không thay thế quyền truy cập dữ liệu ở endpoint — mọi endpoint vẫn phải enforce theo RBAC matrix trong `contract/README.md`.

## Sidebar Menu RBAC

| # | Menu item | Page | ADMIN | DIRECTOR | ACCOUNTANT | HR | EMPLOYEE | TEAM_MANAGER | REGION_MANAGER |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Tổng quan | dashboard | Y | Y | Y | Y | Y | Y | Y |
| 2 | Tổng quan nhân sự | hrDashboard | Y | Y | - | - | - | - | - |
| 3 | Giao dịch | transactions | Y | Y | Y | - | Y | Y | Y |
| 4 | Cảnh báo | alerts | Y | - | Y | - | - | - | - |
| 5 | Theo dõi khách hàng | customers | Y | - | - | - | Y | - | - |
| 6 | Nhân sự | people | Y | Y | - | Y | - | - | - |
| 7 | Thông Báo | notifications | Y | - | - | Y | - | - | - |
| 8 | Phiếu thu HH | commissionReceipts | Y | - | Y | - | - | - | - |
| 9 | Bảng lương - KPI Sale | payroll | Y | Y | Y | - | Y | Y | Y |
| 10 | Bảng Lương QLKV | regionManagerPayrolls | Y | Y | - | - | - | - | - |
| 11 | Bảng Lương Quản Lý Team | managerPayroll | Y | Y | - | - | - | Y | Y |
| 12 | Theo Dõi Doanh Thu Sale - Lương | tracking | Y | Y | - | Y | Y | Y | Y |
| 13 | Theo Dõi Doanh Thu Team - Khu Vực | teamTracking | Y | Y | - | Y | - | Y | Y |
| 14 | Cài đặt | settings | Y | Y | - | Y | - | - | - |
| 15 | Tài khoản | accounts | Y | - | - | Y | - | - | - |
| 16 | Đối soát & cảnh báo | reconcile | - | - | - | - | - | - | - |

Menu tĩnh từ `index.html` (#1, #2, #3, #5, #6, #7, #9, #11, #12, #13, #14); menu động từ `ensureAccountNav()` (#4, #8, #10, #15).

## Menu → Endpoint Mapping

| Menu item | Backing endpoints (xem [contract/README.md](../contract/README.md)) |
|---|---|
| Tổng quan | `GET /revenues/summary` (+ `GET /sales/rankings`, `GET /revenues/districts`, `GET /revenues`, `GET /revenues/collections`), `GET /employees/summary` (hr), `GET /me/overview` (employee) |
| Tổng quan nhân sự | `GET /employees/summary` |
| Giao dịch | `GET /transactions`, `POST /transactions`, `PATCH /transactions/{id}`, `DELETE /transactions`, `PUT /transactions/import`, `GET /transactions/export`, `GET /transactions/alerts` |
| Cảnh báo | `GET /transactions/alerts` |
| Theo dõi khách hàng | `GET /customers`, `POST /customers`, `PATCH /customers/{id}`, `PUT /customers/{id}/districts`, `DELETE /customers/{id}` |
| Nhân sự | `GET /employees`, `POST /employees`, `PATCH /employees/{id}`, `PATCH /employees/{id}/coefficient`, `PUT /employees/import`, `GET /employees/export-accounting`, `POST /employees/{id}/approve-raise`, `POST /employees/approve-raise`, `GET /employees/{id}/history`, `GET /employees/{id}/revenues`, `DELETE /employees/{id}`, `DELETE /employees` |
| Thông Báo | `GET /employees/birthdays` |
| Phiếu thu HH | `GET /receipts`, `POST /receipts/{id}/send` |
| Bảng lương - KPI Sale | `GET /payrolls`, `POST /payrolls/close`, `PUT /payrolls/employees/{id}/deduction`, `PUT /payrolls/employees/{id}/advances`, `GET /payrolls/export`, `GET /payrolls/export/vietinbank` |
| Bảng Lương QLKV | `GET /manager-payrolls/regions`, `PUT /manager-payrolls/regions/{id}/settings`, `GET /manager-payrolls/regions/profit-tracking`, `POST /region-transfers`, `PUT /region-transfers/{id}`, `DELETE /region-transfers/{id}` |
| Bảng Lương Quản Lý Team | `GET /manager-payrolls`, `PUT /manager-payrolls/teams/{id}/kpi-performance` |
| Theo Dõi Doanh Thu Sale - Lương | `GET /me/revenues` (employee), `GET /employees/{id}/revenues` (quản lý/director/hr) |
| Theo Dõi Doanh Thu Team - Khu Vực | `GET /teams/{id}/revenues`, `GET /regions/{id}/revenues` |
| Cài đặt | `GET /settings`, `PUT /settings/kpi`, `PUT /settings/manager-salary`, `GET/POST /teams`, `DELETE /teams/{id}`, `PUT /teams/{id}/manager`, `PUT /teams/{id}/region`, `GET/POST /regions`, `DELETE /regions/{id}`, `PUT /regions/{id}/owner` |
| Tài khoản | `GET /users`, `POST /users`, `PATCH /users/{id}`, `PUT /users/{id}/password`, `PUT /users/{id}/status`, `DELETE /users/{id}` |
| Đối soát & cảnh báo | Chưa có endpoint — xem open question (đang mở) |

## Ghi chú

- **Nhãn động `managerPayroll`**: `app.js:1535` đổi nhãn "Bảng Lương Quản Lý Team" → "Bảng Lương QLKV" khi vai trò là `regionManager` — với QLKV, mục #11 thực chất là phiếu lương QLKV (cùng dữ liệu mục #10, scope khu vực của họ).
- **Admin thấy "Theo dõi khách hàng" (#5)** nhưng `/customers` chỉ dành cho `employee` và scope theo `ownerCode = user.employeeCode`; admin không có mã nhân sự nên danh sách rỗng (hành vi hiện tại của prototype, giữ nguyên).
- **`reconcile` (#16)**: màn hình "Đối soát & cảnh báo" có tồn tại trong code (`app.js:2855`, đối soát 6 bước trước khi khóa kỳ lương) nhưng **không có nav item** cho vai trò nào và chưa có endpoint — đang là open question.
- **Hiển thị menu ≠ quyền dữ liệu**: danh sách nav chỉ là UI (`navVisibility`); quyền thao tác dữ liệu phụ thuộc RBAC matrix và scope từng endpoint (`contract/README.md`).
