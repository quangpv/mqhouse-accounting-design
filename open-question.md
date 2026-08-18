# Open question
Tài khoản/Mật khẩu/Vai trò
admin/admin123/Admin tổng
hr/hr123/Hành chính nhân sự
giamdoc/gd123/Giám đốc
ketoan/kt123/Kế toán
sale/sale123/Nhân viên Sale
qlteam/team123/Quản lý Team
qlkv/kv123/Quản lý Khu Vực


## Nhân sự
- có thay đổi Khu vực từ dạng list sang dạng multiple list hay ko?
- Tạo hồ sơ nhân sự ban đầu có cần mở ra dialog riêng hay để như cũ
- Tình trạng hoạt động: chưa mã là gì
- Nhân viên có cần đăng nhập để xem không?
- Duyệt tất cả theo bộ lọc là duyệt gì
- HSL nên để chip hay không (do admin thay đổi HSL nhiều giá trị) - (Hệ số lương 0.65: chỉ do HR đặt tay? Không nằm trong quy tắc tăng/duy trì (chỉ .45/.5/.6/.7)?)

## Cảnh báo
- Có nên chia tabs ra cho từng loại hay không??

## Tài khoản:
- Khác với nhân sự ra sao (hiện tại chỉ có 7 tài khoản)
- Sửa tên tài khoản ???

## Giao dịch
- Nhập chưa đủ thông tin???
- Xóa lô import gần nhất???

## Quản lý khu vực
Gán nhân viên vào quản lý khu vực hay account

## API Contract (phân quyền & thiết kế backend)
1. HR và Nhân viên Sale có cần `GET /revenues/summary` không? (trong prototype HR → `hrOverviewPage` dùng `GET /employees/summary`, employee → `employeeOverviewPage` dùng `GET /me/overview`; chỉ accountant/director/teamManager/regionManager dùng `companyOverview`) — matrix hiện đang ghi HR=Y, employee=Y*
2. HR có cần đọc/xuất `/transactions` không? (nav của HR không có màn hình Giao dịch)
3. Màn hình "Đối soát & cảnh báo" (`reconcilePage`) có trong code nhưng không có nav cho vai trò nào — có đưa vào phạm vi API (pre-check trước khi khóa lương) hay bỏ?
5. VietQR: giữ `img.vietqr.io` (không cần key) hay tích hợp nhà cung cấp/PSP thật?
6. Mẫu VietinBank (2 sheet) nhúng base64 trong prototype — backend giữ nguyên mẫu ngân hàng?
9. Cửa sổ xét KPI 2/6 tháng: loại trừ các tháng trước `salaryCoefSince` — xác nhận đúng quy tắc?

