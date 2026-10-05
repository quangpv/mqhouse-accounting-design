# Backend Calculation Rules

> Quy tắc tính toán cho hệ thống MQHouse Accounting. Tài liệu này mô tả **mọi công thức, quy tắc nghiệp vụ và giá trị mặc định** dùng để xây dựng backend.

## Tài liệu theo domain

| File | Domain | Mô tả |
|---|---|---|
| [transaction.md](./transaction.md) | Giao dịch | Công thức tính doanh thu từng giao dịch |
| [metrics.md](./metrics.md) | Tổng hợp | Aggregation: `transactionMetrics`, `kpiRevenue`, `dealCount` |
| [period.md](./period.md) | Kỳ dữ liệu | Quy tắc gán kỳ hiển thị `displayPeriodMonth` |
| [payroll.md](./payroll.md) | Lương Sale | Công thức tính lương nhân sự kinh doanh |
| [team-manager-payroll.md](./team-manager-payroll.md) | Lương QL Team | Công thức tính lương quản lý team |
| [region-manager-payroll.md](./region-manager-payroll.md) | Lương QLKV | Công thức tính lương quản lý khu vực, phân bổ lợi nhuận |
| [kpi.md](./kpi.md) | KPI & Hệ số lương | Quy tắc tăng/giữ/mất bậc hệ số lương |
| [receipt.md](./receipt.md) | Phiếu thu HH | Gộp dòng, tính hoa hồng ròng |
| [alerts.md](./alerts.md) | Cảnh báo | 3 nhóm cảnh báo giao dịch |
| [defaults.md](./defaults.md) | Giá trị mặc định | Tất cả cấu hình mặc định |
| [normalization.md](./normalization.md) | Chuẩn hóa import | Quy tắc parse ngày, phần trăm, khóa danh mục |

## Quy tắc toàn cục

### Làm tròn tiền

- Mọi số tiền đều là **số nguyên VND**, làm tròn bằng `Math.round()` (bán nguyên → lên).
- Không dùng `Math.floor` hoặc `Math.ceil` trừ khi có ghi chú rõ ràng.
- Hiển thị: định dạng `vi-VN`, hậu tố `đ`.

### Kiểu dữ liệu

```
Money    = number   // số nguyên VND, làm tròn Math.round
Ratio    = number   // 0..1, hệ số phân bổ
Percent  = number   // 0..100, tỷ lệ phần trăm
Month    = "YYYY-MM"
DateKey  = "YYYY-MM-DD"
```

### Khóa kỳ lương (Payroll Lock)

- Kỳ có trạng thái `Đã chốt lương` hoặc `Đã thanh toán lương` → **khóa mọi ghi giao dịch** (thêm/sửa/xóa/import/xác nhận phiếu thu).
- Muốn sửa, kế toán phải reset về `Chưa chốt`.

### Hủy giao dịch

- `dealType = "Hủy giao dịch"` → **mọi chỉ tiêu doanh thu bằng 0** (`depositRevenue`, `gdtcRevenue`, `vat`, `netRevenue`).
- Giao dịch bị loại khỏi phiếu thu, KPI, doanh thu.

## Sơ đồ phụ thuộc cross-domain

```
Transaction ──(employeeCode)──────────────────────────> Employee
Transaction ──(GDTC/Đã Thu HH đã thu)─────────────────> Payroll ──(công thức)──> Thu nhập, Thuế, Net
Transaction ──(nhóm KH+DA+phòng)──────────────────────> Receipt ──> QR thanh toán
Employee ──(HSL, kpiHistory)──────────────────────────> KPI Review ──duyệt──> Employee.salaryCoef
Manager Payroll ──(commonProfit KV)────────────────────> Region Transfers ──> LN khu vực nhận
Settings ──(kpiSettings, managerSalarySettings)────────> Ảnh hưởng mọi domain
```

## Tài liệu cho Business / Product Owner

Xem [`plain/`](../plain/) để đọc bản tiếng Anh, ngôn ngữ kinh doanh, không có code.

> ⚠️ Bản `plain/` là **tài liệu lịch sử**, đã lệch với hệ thống đang chạy.
> Xem [`plain/README.md`](../plain/README.md) để biết sai lệch đã biết.

[→ Plain Documentation Index](../plain/README.md)

## Nguồn tham chiếu

- Prototype: `design/screens/app.js` (nguồn hành vi hiện tại)
- API Contract: `design/contract/types.md` (thiết kế dự kiến)
- Khi mâu thuẫn giữa prototype và contract → ghi rõ trong từng file domain
