# Transactions

Prefix: `/transactions` — Giao dịch. Phụ trợ: `/receipts` — Phiếu thu hoa hồng.

See [types.md](./types.md) for request/response schemas. See [README.md](./README.md) for RBAC matrix and state machine diagram.

---

## GET /transactions

Desc: Danh sách giao dịch theo phạm vi vai trò và bộ lọc.

**Access:** Requires sign-in (scoped)

**Rules:**
- Phạm vi dữ liệu theo vai trò:
  - `employee` → chỉ giao dịch có `employeeCode` của chính mình.
  - `teamManager` → giao dịch của nhân sự thuộc team phụ trách.
  - `regionManager` → giao dịch của nhân sự/team thuộc khu vực phụ trách.
  - `admin/director/accountant/hr` → toàn công ty.
- Bộ lọc (`TransactionFilter`): tìm kiếm (khách hàng/dự án/mã NV/nhân sự), chủ nhà, team, khu vực, trạng thái (`DealType`), tuyến thu, ngày thu, tháng GDTC, quá hạn (`gdtc` hoặc `payment`).
- Nhân sự `employee` và `teamManager` chỉ nhận bộ lọc rút gọn (ẩn tuyến thu/ngày thu); `regionManager` nhận thêm lọc Team nhưng không lọc Khu vực.
- Kỳ hiển thị của giao dịch tính theo quy tắc chuyển kỳ (xem [system.md](./system.md)).
- Giao dịch thuộc kỳ lương đã chốt: trường sửa được gửi về dạng text (chỉ đọc đối với người xem).

**Request:** Query: `TransactionFilter` + `page`, `pageSize`
**Response:** `TransactionListResponse`

## POST /transactions

Desc: Thêm giao dịch mới (một giao dịch có thể tạo nhiều dòng giao dịch độc lập theo từng nhân sự phân bổ).

**Access:** Accountant or Director

**Rules:**
- Bị chặn nếu kỳ dữ liệu đang chọn đã khóa lương (`Đã chốt lương`/`Đã thanh toán lương`) — 409.
- Mỗi phần tử trong `allocations` tạo **một** `Transaction` riêng; giao dịch mẹ với N dòng phân bổ → N giao dịch.
- Dữ liệu phân bổ tự điền từ mã nhân sự: nhập `employeeCode` → tự điền `employee`, `team`, `region` từ hồ sơ nhân sự.
- Công thức tính tự động (`recalc`):
  - `projectCommission = round(roomPrice × commissionRate)`
  - `depositRevenue = round(projectCommission × ratio)`
  - `gdtcRevenue = depositRevenue` (chỉ khi `dealType ∈ {GDTC, Đã Thu HH}`; ngược lại 0)
  - `vat = round(gdtcRevenue × 0.1)`
  - `netRevenue = round(gdtcRevenue − vat)`
- `dealType` cho phép trong form thêm: `Giao dịch cọc`, `GDTC`, `Đã Thu HH` (hủy giao dịch thực hiện qua `PATCH`).

**Request:** `CreateTransactionsRequest`
**Response:** `TransactionListResponse` (201)

## PATCH /transactions/{id}

Desc: Sửa một trường của giao dịch (sửa ô trực tiếp trên bảng).

**Access:** Accountant or Director

**Rules:**
- Bị chặn nếu kỳ của giao dịch đã khóa lương — 409 "Giao dịch đã khóa vì kỳ lương đã chốt".
- Các field có thể sửa: `dealType`, `depositDate`, `customer`, `phone`, `ownerInfo`, `project`, `district`, `room`, `deposit`, `roomPrice`, `term`, `commissionRate`, `projectCommission`, `expectedGdtcDate`, `actualGdtcDate`, `commissionDate`, `employeeCode`, `employee`, `team`, `region`, `ratio`, `paymentRoute`, `paymentDueDate`, `receiptSentDate`, `note`.
- Thay đổi kéo theo tính toán:
  - Đổi `employeeCode` → tự điền lại `employee/team/region`.
  - Đổi `actualGdtcDate` → tính lại `gdtcMonth`.
  - Đổi `roomPrice`/`commissionRate`/`ratio`/`dealType` → `recalcTransaction`: tính lại `projectCommission`, `depositRevenue`, `gdtcRevenue`, `vat`, `netRevenue`.
  - Đổi `projectCommission` → tính lại các chỉ tiêu nhưng giữ nguyên `commissionRate`.
  - Đổi `gdtcRevenue` → tính lại `vat` và `netRevenue`.
- Hủy giao dịch = đặt `dealType = "Hủy giao dịch"` → mọi chỉ tiêu doanh thu bằng 0; giao dịch bị loại khỏi phiếu thu, KPI, doanh thu.
- Không sửa được giao dịch của người khác khi không đủ quyền (403).

**Request:** `UpdateTransactionRequest`
**Response:** `TransactionResponse`

## DELETE /transactions

Desc: Xóa giao dịch hàng loạt theo bộ lọc hoặc theo lô import gần nhất.

**Access:** Accountant or Director

**Rules:**
- Bị chặn nếu kỳ lương đã chốt — 409.
- Chỉ gửi một trong hai: `batchId` (xóa lô import) hoặc `filter` (xóa giao dịch đang lọc).
- Xóa theo lô import phải đúng `lastTransactionImportBatchId`; sau khi xóa, batch hiện hành trở thành rỗng.
- Xóa theo bộ lọc yêu cầu có bộ lọc đang áp dụng (tránh xóa toàn bộ nhầm).

**Request:** `DeleteTransactionsRequest`
**Response:** 204 No Content

## PUT /transactions/import

Desc: Import giao dịch từ file Excel/CSV theo mẫu chuẩn.

**Access:** Accountant or Director

**Rules:**
- Bị chặn nếu kỳ lương đã chốt — 409.
- File hợp lệ: `.xlsx`, `.xls`, `.csv`, `.tsv`; mẫu có 26 cột (kèm sheet hướng dẫn).
- Tên cột được chuẩn hóa không dấu, không phân biệt chữ hoa/thường; cho phép alias (ví dụ "% HH" nhận `70%` hoặc `0.7`).
- Mỗi dòng hợp lệ tạo một `Transaction`; mọi dòng cùng lô gắn `importBatchId` (`IMPORT-<timestamp>`) để xóa lô sau này.
- Giá trị mặc định: `dealType = "GDTC"`, `term = 12`, `commissionRate = 0.5`, `ratio = 1`.
- Nếu cột "HH dự án" rỗng → tự tính `projectCommission`; `gdtcRevenue/vat/netRevenue` tự tính theo công thức.
- Team/khu vực mới trong file được tự động thêm vào danh mục (nếu không trùng chuẩn hóa).
- Mã nhân sự được viết hoa; dòng rỗng bị bỏ qua.
- Kết quả trả về số dòng đã thêm và danh sách lỗi từng dòng (nếu có).

**Request:** `ImportTransactionsRequest` (multipart)
**Response:** `ImportResultResponse` (201)

## GET /transactions/export

Desc: Xuất danh sách giao dịch đang lọc ra file Excel.

**Access:** Accountant, Director, HR, RegionManager (chặn `employee`, `teamManager`)

**Rules:**
- Áp dụng bộ lọc hiện tại và phạm vi vai trò.
- File `.xls` 31 cột gồm cột "Nhắc hạn" (ghép các cảnh báo quá hạn của giao dịch).
- Vai trò `employee`/`teamManager` bị từ chối — 403 "Vai trò hiện tại không được xuất file Excel".

**Request:** Query: `TransactionFilter` + `month`
**Response:** File `bang-giao-dich-mqhouse-<month>.xls`

## GET /transactions/alerts

Desc: Cảnh báo giao dịch cho kế toán: thiếu thông tin, quá hạn thanh toán, quá hạn báo GDTC.

**Access:** Accountant or Admin

**Rules:**
- Nhóm 1 — Thiếu thông tin: giao dịch thiếu ít nhất một trường bắt buộc (Tình trạng, Ngày cọc, Khách hàng, SĐT, Dự án, Quận, Phòng, Giá phòng > 0, % HH > 0, Ngày GDTC dự kiến, Mã NV, Nhân sự, Team, Khu vực, Lịch hẹn thanh toán).
- Nhóm 2 — Quá hạn thanh toán > 1 ngày: `daysLate(paymentDueDate, 1) > 0` và chưa thu hoa hồng.
- Nhóm 3 — Quá hạn báo GDTC 15 ngày: `daysLate(expectedGdtcDate, 15) > 0` và chưa có `actualGdtcDate`.
- Trả về từng nhóm kèm số lượng và danh sách giao dịch vi phạm.

**Request:** Query: `month`
**Response:** `AlertsResponse`

## GET /receipts

Desc: Lập phiếu thu hoa hồng (phiếu thu HH) từ các giao dịch GDTC/đã thu phù hợp bộ lọc.

**Access:** Accountant or Admin

**Rules:**
- Chỉ xét giao dịch chưa hủy, `dealType ∈ {GDTC, Đã Thu HH}`; lọc thêm: tìm khách/dự án/phòng, chủ nhà, team, khu vực, trạng thái, tháng.
- Gộp dòng theo `customer + project + room`, lấy `projectCommission` cao nhất của nhóm.
- Số phiếu mặc định `PT-HH-YYYYMM`; các trường phiếu (người nhận, người ký CĐT, người ký MQHouse, ghi chú, hỗ trợ khách, tài khoản/ngân hàng) có thể chỉnh.
- `supportAmount = min(totalCommission, giá trị nhập)`; `netCommission = max(0, totalCommission − supportAmount)`.
- Phát sinh mã VietQR khi ngân hàng khớp bảng mã (VietinBank → ICB, VCB, TCB, MB, ACB, BIDV).

**Request:** Query: `query?`, `ownerInfo?`, `team?`, `region?`, `status?`, `month?`, `receiptDate?`, `supportAmount?`, ...
**Response:** `ReceiptResponse`

## POST /receipts/{id}/send

Desc: Xác nhận đã gửi phiếu thu — cập nhật `receiptSentDate` cho nhóm giao dịch tương ứng.

**Access:** Accountant or Admin

**Rules:**
- Path param `{id}` = số phiếu thu (`receiptNo`).
- Bị chặn nếu kỳ lương đã chốt — 409.
- Với mỗi key `customer+project+room` trong danh sách, cập nhật `receiptSentDate = receiptDate || hôm nay` cho **mọi** giao dịch GDTC chưa hủy khớp key trong bộ lọc hiện tại.
- Hành động hàng loạt theo nhóm; idempotent (gửi lại không đổi kết quả).

**Request:** `ConfirmReceiptSentRequest`
**Response:** 204 No Content
