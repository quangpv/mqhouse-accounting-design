# Users

Prefix: `/users`

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /users

Desc: Danh sách tài khoản người dùng.

**Access:** Admin or HR

**Rules:**
- Trả về toàn bộ tài khoản hệ thống; mật khẩu không bao giờ trả về giá trị thật.
- Lọc: `query` (username/tên), `team`, `region`.
- Tài khoản `system` (seed) có thể bị ẩn nếu không cần quản trị; dữ liệu hiện tại giữ seed để khôi phục scope.

**Request:** Query: `page`, `pageSize`, `query?`, `team?`, `region?`
**Response:** `UserListResponse`

## POST /users

Desc: Tạo tài khoản mới.

**Access:** Admin or HR

**Rules:**
- `username` phải duy nhất (không phân biệt hoa thường); trùng → 409.
- Vai trò tạo được giới hạn theo quyền người tạo:

| Người tạo | Vai trò được phép tạo |
|---|---|
| admin | admin, director, accountant, hr, employee, teamManager, regionManager |
| hr | employee, teamManager, regionManager |

- Scope bắt buộc theo vai trò (thiếu → 422):
  - `employee` cần `employeeCode` — "Tài khoản Sale cần gắn mã nhân sự".
  - `teamManager` cần `team` (hoặc `employeeCode` có team) — "Tài khoản Quản lý Team cần chọn Team quản lý hoặc gắn mã nhân sự có Team".
  - `regionManager` cần `region` (hoặc `employeeCode` có region / team có region) — "Tài khoản Quản lý Khu Vực cần chọn Khu vực quản lý hoặc gắn mã nhân sự có Khu vực".
- Nếu gắn `employeeCode`, tự điền `name`, `team`, `region` từ hồ sơ nhân sự khi còn trống.
- Mật khẩu lưu dạng hash phía server; không trả giá trị qua API.

**Request:** `CreateUserRequest`
**Response:** `UserResponse` (201)

## PATCH /users/{id}

Desc: Cập nhật thông tin tài khoản.

**Access:** Admin or HR

**Rules:**
- Không được sửa tài khoản của chính mình (username/role/status) — trả 403.
- Đổi `role` phải nằm trong `roleCreateRules` của người sửa; ngoài quyền → 403.
- Đổi scope áp dụng lại các ràng buộc bắt buộc theo vai trò như `POST /users`.
- `employeeCode` trỏ về hồ sơ nhân sự sẽ tự đồng bộ `name/team/region` nếu các trường này đang trống.

**Request:** `UpdateUserRequest`
**Response:** `UserResponse`

## PUT /users/{id}/password

Desc: Reset mật khẩu tài khoản.

**Access:** Admin or HR

**Rules:**
- Không được reset mật khẩu tài khoản của chính mình — trả 403.
- Mặc định mật khẩu mới là `123456`; có thể truyền `newPassword`.
- Sau khi reset, phiên đang mở của tài khoản đó bị hủy (nếu cần).

**Request:** `ResetPasswordRequest`
**Response:** 204 No Content

## PUT /users/{id}/status

Desc: Khóa hoặc mở khóa tài khoản.

**Access:** Admin or HR

**Rules:**
- Không được khóa/mở khóa tài khoản của chính mình — trả 403.
- Tài khoản `locked` không đăng nhập được và bị loại khỏi phiên hiện hành (`currentUser()` trả null).

**Request:** `UpdateUserStatusRequest`
**Response:** `UserResponse`

## DELETE /users/{id}

Desc: Xóa tài khoản.

**Access:** Admin or HR

**Rules:**
- Không được xóa tài khoản của chính mình — trả 403.
- Xóa không ảnh hưởng dữ liệu nghiệp vụ (giao dịch, nhân sự) vốn chỉ tham chiếu qua mã nhân sự.

**Request:** Không có body
**Response:** 204 No Content
