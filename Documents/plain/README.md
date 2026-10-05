# Quy tắc tính toán (LƯU TRÌNH)

> ⚠️ **TÀI LIỆU LỊCH SỬ — KHÔNG DÙNG LÀM NGUỒN CHÂN LÝ.**
>
> Thư mục này mô tả phiên bản quy tắc cũ và **đã lệch** với hệ thống đang chạy.
> Nguồn chân lý hiện tại là [`../backend-rules/`](../backend-rules/) và
> [`../contract/`](../contract/), cùng với `design/screens/app.js` và mã nguồn `backend/`.
>
> **Ví dụ về sai lệch đã biết** ([`payroll.md`](./payroll.md)): thang hệ số lương `0.45 / 0.50 / 0.55 /
> 0.60 / 0.65 / 0.70` với mức giảm về `0.30 / 0.35` — thang này không tồn tại trong hệ thống.
> Thang đang chạy là `[0.45, 0.5, 0.6, 0.65, 0.7]`.
>
> Giữ thư mục này chỉ để đối chiếu lịch sử quyết định.

> Chỉ dẫn cho product owner và stakeholder kinh doanh. Mô tả mọi công thức và quy tắc bằng ngôn ngữ thông thường.

## Tài liệu theo domain

| File | Domain | Nội dung |
|---|---|---|
| [transaction.md](./transaction.md) | Giao dịch | Cách tính doanh thu và hoa hồng cho từng giao dịch |
| [metrics.md](./metrics.md) | Tổng hợp | Cách gộp giao dịch thành tổng doanh thu theo kỳ |
| [period.md](./period.md) | Kỳ dữ liệu | Giao dịch thuộc tháng nào trong báo cáo |
| [payroll.md](./payroll.md) | Lương Sale | Cách tính lương nhân sự kinh doanh hàng tháng |
| [team-manager-payroll.md](./team-manager-payroll.md) | Lương QL Team | Cách tính lương quản lý team dựa trên doanh thu |
| [region-manager-payroll.md](./region-manager-payroll.md) | Lương QLKV | Cách tính lương quản lý khu vực, bao gồm chia lợi nhuận |
| [kpi.md](./kpi.md) | KPI & Hệ số lương | Quy tắc tăng/giữ/mất bậc hệ số lương |
| [receipt.md](./receipt.md) | Phiếu thu HH | Cách tạo phiếu thu từ nhóm giao dịch |
| [alerts.md](./alerts.md) | Cảnh báo | Các cảnh báo giao dịch cho kế toán |
| [defaults.md](./defaults.md) | Giá trị mặc định | Tất cả giá trị hệ thống khi chưa cấu hình |
| [normalization.md](./normalization.md) | Chuẩn hóa dữ liệu | Cách xử lý ngày tháng, phần trăm, tên khi import Excel |

## Hướng dẫn đọc

- Mỗi quy tắc theo format: **Khi** [điều kiện] **Thì** [điều gì xảy ra].
- Ví dụ dùng số tiền thực tế bằng VND.
- Các trường hợp đặc biệt (giá trị bằng 0, dữ liệu thiếu, giao dịch bị hủy) được ghi chú rõ ràng.
- Mục **Lưu ý:** giải thích ngữ cảnh kinh doanh có thể không hiển nhiên.
