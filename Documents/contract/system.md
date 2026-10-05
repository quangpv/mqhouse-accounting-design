# System

Các tính năng không thuộc CRUD thông thường: job nền, chuyển kỳ, khóa kỳ lương, tương tác ngoài HTTP, và ghi chú di trú dữ liệu.

See [types.md](./types.md) for data schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## Kỳ dữ liệu (Accounting Month)

- Kỳ dữ liệu là `Month = "YYYY-MM"`; người dùng chọn kỳ (5 năm: năm hiện tại ± 2).
- "Hôm nay" của hệ thống có thể được ghi đè để kiểm thử (`window.__mqhouseToday`); mọi phép tính ngày (quá hạn, sinh nhật hôm nay) dựa trên ngày này.

### Chuyển kỳ và quy gán kỳ hiển thị (`displayPeriodMonth`)

- Kỳ hiển thị của giao dịch:
  - Nếu đã thu hoa hồng (`commissionDate`) → kỳ của `commissionDate`.
  - Ngược lại → `gdtcMonth` (tháng GDTC thực tế) nếu có.
  - Nếu giao dịch ở kỳ trước kỳ mở (`openMonth`) và kỳ mở đã được mở → giao dịch **tự chuyển vào kỳ mở** (tự điều chỉnh số liệu quá khứ).
- Kỳ mở (`openAccountingMonth`) xác định ngày mở kỳ dữ liệu; job cuối/tháng tự động ghi nhận kỳ mở mới.

## Khóa kỳ lương (Payroll Lock)

- Khi `payrollMonthStatus[month]` (hoặc mọi nhân sự trong kỳ) là `Đã chốt lương`/`Đã thanh toán lương` → kỳ bị khóa.
- Tác động: chặn thêm/sửa/xóa/import giao dịch của kỳ, chặn xác nhận gửi phiếu thu (409).
- Mở lại: kế toán reset về `Chưa chốt` (xem [payroll.md](./payroll.md) `POST /payrolls/close`).

## Job nền (Background / Cron)

| Job | Chu kỳ | Nội dung |
|---|---|---|
| Sinh nhật hôm nay | Hằng ngày | Phát thông báo sinh nhật nhân sự cho HR (nguồn `birthDate`). |
| Quá hạn thanh toán | Hằng ngày | Nhắc giao dịch `paymentDueDate` quá hạn > 1 ngày chưa thu hoa hồng. |
| Quá hạn báo GDTC | Hằng ngày | Nhắc giao dịch `expectedGdtcDate` quá hạn > 15 ngày chưa có `actualGdtcDate`. |
| Chuyển kỳ | Cuối tháng | Ghi nhận kỳ mở mới, áp quy tắc quy gán kỳ hiển thị. |
| Cửa sổ đánh giá KPI | Hằng tháng | Tính lại cửa sổ 2 tháng (và 6 tháng cho `0.6 → 0.7`), cập nhật đề xuất tăng/duy trì hệ số. |
| Đồng bộ thành tích | Hằng tháng | Sinh `achievementHistory` từ xếp hạng Top 1–3 công ty / Top team / Top khu vực của tháng. |
| Nhập liệu lô | Theo thao tác | Gắn `importBatchId` để hỗ trợ xóa lô import gần nhất. |

## Cảnh báo (Alerts) — giao diện kế toán

- Ba nhóm cảnh báo được sinh từ dữ liệu giao dịch (không lưu riêng):
  1. **Thiếu thông tin**: giao dịch thiếu ít nhất một trong các trường bắt buộc: Tình trạng, Ngày cọc, Khách hàng, SĐT, Dự án, Quận, Phòng, Giá phòng (> 0), % HH (> 0), Ngày GDTC dự kiến, Mã NV, Nhân sự, Team, Khu vực, Lịch hẹn thanh toán.
  2. **Quá hạn thanh toán > 1 ngày**: `daysLate(paymentDueDate, 1) > 0` và chưa thu hoa hồng.
  3. **Quá hạn báo GDTC 15 ngày**: `daysLate(expectedGdtcDate, 15) > 0` và chưa có `actualGdtcDate`.
- Truy vấn qua `GET /transactions/alerts` (nhóm bởi kế toán/giám đốc).

## Import / Export (File mẫu & Template)

- **Giao dịch**: template `import-giao-dich-mau.xlsx` 26 cột + sheet hướng dẫn (sinh bằng script `tools/build-import-templates.mjs`).
- **Nhân sự**: template `import-nhan-su-mau.xlsx` 16 cột.
- **Lương ngân hàng**: template VietinBank `.xls` 2 sheet (`Danh sach`, `Danh sach CCCD&TNCN`).
- Quy tắc chuẩn hóa:
  - Ngày: chấp nhận `YYYY-MM-DD`, Excel serial (20000–80000 → +25569 ngày), `d/m/y` (phân biệt ngày/tháng), `y < 100 → +2000`.
  - Tháng: `YYYY-MM` hoặc `M/YYYY` → `YYYY-MM`.
  - Phần trăm: có dấu `%` hoặc giá trị > 1 → chia 100.
  - Chuẩn hóa khóa danh mục: bỏ dấu tiếng Việt, `đ→d`, thường hóa, bỏ ký tự không phải chữ/số — dùng để khớp team/khu vực khi import.

## Ghi chú di trú dữ liệu (Prototype → Server)

- Prototype lưu `localStorage` 3 key:
  - `mqhouseLocalDataV2` — dữ liệu nghiệp vụ: `people`, `transactions`, `teamCatalog`, `regionCatalog`, `teamRegionMap`, `teamManagerMap`, `teamManagerKpiPerformanceMap`, `regionOwnerMap`, `kpiSettings`, `managerSalarySettings`, `hrActions`, `payrollStatus`, `payrollMonthStatus`, `payrollDeductions`, `payrollAdvances`, `lastTransactionImportBatchId`, `customerLeads`.
  - `mqhouseUsersV2` — tài khoản (`User[]`).
  - `mqhouseSessionV2` — phiên hiện tại (user id).
- Khi triển khai backend: migrate sang bảng tương ứng, mã hóa mật khẩu (hash), chuyển ghi phiên sang token, và kiểm tra trùng mã/username ở tầng DB.
- Các cấu trúc map phẳng (`payrollStatus[code]`, `payrollDeductions[code]`, ...) nên chuyển thành bảng quan hệ theo (kỳ, mã nhân sự) để phục vụ lịch sử và audit.

## Màn hình kế thừa

- `reconcile` (Đối soát & cảnh báo) là màn hình demo cứng trong prototype, không có điều hướng; chức năng tương đương đang sống tại trang Cảnh báo và banner quá hạn. Khi xây backend, không triển khai như endpoint riêng; dùng `GET /transactions/alerts` + bảng trạng thái kỳ lương.
