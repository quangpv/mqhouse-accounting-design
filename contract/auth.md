# Auth

Prefix: `/auth`

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## POST /auth/login

Desc: Đăng nhập hệ thống bằng tài khoản, trả về phiên làm việc.

**Access:** Public

**Rules:**
- Tài khoản phải tồn tại, đúng mật khẩu và không ở trạng thái `locked`.
- Thất bại trả lỗi 401 — "Sai tài khoản, mật khẩu hoặc tài khoản đã khóa".
- Thành công tạo phiên, gắn với tài khoản; token/phiên đóng vai trò xác thực cho mọi request khác.
- Khi đăng nhập, scope được áp dụng theo tài khoản:
  - `admin` → hoạt động như `director` (toàn công ty) cộng thêm quyền quản lý tài khoản.
  - `employee` → scope theo `employeeCode`.
  - `teamManager` → scope theo `team` phụ trách.
  - `regionManager` → scope theo `region` phụ trách.
  - `hr` → mở thẳng màn hình Nhân sự.
- Mọi tài khoản khác (director, accountant, hr) → scope toàn công ty.

**Request:** `LoginRequest`
**Response:** `AuthResponse`

## POST /auth/logout

Desc: Đăng xuất, hủy phiên hiện tại.

**Access:** Requires sign-in

**Rules:**
- Hủy phiên làm việc của yêu cầu hiện tại; các phiên khác của cùng tài khoản không bị ảnh hưởng.
- Sau khi hủy, mọi request dùng phiên cũ bị từ chối (401).
- Idempotent: gọi lại khi đã đăng xuất vẫn trả về thành công.

**Request:** Không có body
**Response:** 204 No Content
