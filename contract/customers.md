# Customers

Prefix: `/customers` — Theo dõi khách hàng (CRM cá nhân của Sale). Tài nguyên `/customers`; entity `Customer` (lead) trong [types.md](./types.md).

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /customers

Desc: Danh sách khách hàng tiềm năng của nhân viên Sale hiện tại.

**Access:** Employee only

**Rules:**
- Chỉ trả về lead có `ownerCode = user.employeeCode` — mọi vai trò khác không truy cập (403 hoặc danh sách rỗng).
- Bộ lọc: tìm kiếm (tên/SĐT/nhu cầu/quận/dự án/ghi chú), ngân sách từ/đến, quận, trạng thái (`CustomerStatus`), mức độ (`Nóng/Lạnh`), lịch chăm (`today` / `overdue` / `week`).
- Lịch chăm:
  - `overdue`: `nextFollowDate < hôm nay` và trạng thái không thuộc {Đã cọc, GDTC, Không còn nhu cầu}.
  - `today`: `nextFollowDate = hôm nay`, cùng điều kiện trạng thái.
  - `week`: `hôm nay ≤ nextFollowDate ≤ hôm nay + 7 ngày`.
- Sắp xếp mặc định: quá hạn trước, hôm nay kế, rồi theo `nextFollowDate`, rồi `updatedAt` mới nhất.

**Request:** Query: `query?`, `budgetMin?`, `budgetMax?`, `district?`, `status?`, `temperature?`, `follow?` (`today|overdue|week`) + `page`, `pageSize`
**Response:** `CustomerListResponse`

## POST /customers

Desc: Thêm khách hàng tiềm năng mới.

**Access:** Employee only

**Rules:**
- Bắt buộc: `customerName`, `phone`, `ownerCode` (= mã nhân sự của Sale hiện tại). Thiếu → 422.
- Mặc định: `status = "Mới"`, `temperature = "Nóng"`, `lastContactDate = hôm nay`.
- `budget` chuyển sang số; `districts` lưu danh sách, `district` là chuỗi nối dấu phẩy.

**Request:** `CreateCustomerRequest`
**Response:** `CustomerResponse` (201)

## PATCH /customers/{id}

Desc: Sửa một trường của lead.

**Access:** Employee only (Owner only)

**Rules:**
- Chỉ sở hữu lead (`ownerCode = user.employeeCode`) được sửa — khác → 403/404.
- Cập nhật `updatedAt = now`.
- Các field: `customerName`, `phone`, `need`, `budget`, `project`, `moveInDate`, `source`, `status`, `temperature`, `nextFollowDate`, `lastContactDate`, `note`.
- Ngày qua import được chuẩn hóa về `DateKey`.

**Request:** `UpdateCustomerRequest`
**Response:** `CustomerResponse`

## PUT /customers/{id}/districts

Desc: Cập nhật danh sách quận/khu vực của lead.

**Access:** Employee only (Owner only)

**Rules:**
- Ghi `districts` (danh sách), tính lại `district` (chuỗi nối).
- Cập nhật `updatedAt = now`.

**Request:** `UpdateCustomerDistrictsRequest`
**Response:** `CustomerResponse`

## DELETE /customers/{id}

Desc: Xóa lead.

**Access:** Employee only (Owner only)

**Rules:**
- Yêu cầu xác nhận từ người dùng.
- Chỉ sở hữu lead được xóa.

**Request:** Không có body
**Response:** 204 No Content
