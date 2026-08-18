# Quy tắc chuẩn hóa dữ liệu

> Cách xử lý ngày tháng, phần trăm, và tên nhân viên khi import từ file Excel.

## Tổng quan

Khi dữ liệu được import từ file Excel, hệ thống chuẩn hóa các giá trị để đảm bảo nhất quán. Điều này ngăn ngừa các vấn đề như "01/07/2026" và "1/7/2026" bị coi là ngày khác nhau.

---

## Chuẩn hóa ngày tháng

### Cách đọc ngày

**Khi** ô chứa giá trị ngày,

**Thì** hệ thống đọc nó dưới dạng ngày và chuyển sang định dạng DD/MM/YYYY.

**Khi** ô chứa số như "20260701",

**Thì** hệ thống hiểu là ngày 01/07/2026 (định dạng YYYYMMDD).

**Khi** ô chứa chuỗi như "01/07/2026",

**Thì** hệ thống phân tích là ngày 01/07/2026 (định dạng DD/MM/YYYY).

**Khi** ô chứa chuỗi như "01-07-2026",

**Thì** hệ thống phân tích là ngày 01/07/2026 (định dạng DD-MM-YYYY).

**Khi** ô để trống hoặc chứa "N/A",

**Thì** ngày được coi là null (không có ngày).

---

### Trường hợp đặc biệt về ngày

| Giá trị nhập | Hiểu là |
|---|---|
| 20260701 | 01/07/2026 |
| 01/07/2026 | 01/07/2026 |
| 01-07-2026 | 01/07/2026 |
| 01.07.2026 | 01/07/2026 |
| 01/07/26 | 01/07/2026 (năm 2 chữ số) |
| 7/1/2026 | 07/01/2026 (định dạng US) |
| N/A | null |
| (trống) | null |
| 0 | 01/01/1900 (Excel epoch) |

**Lưu ý:** Hệ thống mặc định định dạng DD/MM/YYYY (quy ước Việt Nam). Nếu ngày giống MM/DD/YYYY, nó có thể bị hiểu sai. Luôn kiểm tra ngày sau khi import.

---

## Chuẩn hóa phần trăm

### Cách đọc phần trăm

**Khi** ô chứa số từ 0 đến 1 (ví dụ 0,5),

**Thì** nó được coi là 50%.

**Khi** ô chứa số từ 1 đến 100 (ví dụ 50),

**Thì** nó được coi là 50%.

**Khi** ô chứa số lớn hơn 100 (ví dụ 5000),

**Thì** nó được coi là 50% (chia cho 100).

**Khi** ô chứa chuỗi như "50%",

**Thì** ký hiệu "%" bị loại và số được coi là 50%.

---

### Trường hợp đặc biệt về phần trăm

| Giá trị nhập | Hiểu là |
|---|---|
| 0,5 | 50% |
| 50 | 50% |
| 5000 | 50% |
| 50% | 50% |
| 0,05 | 5% |
| 5 | 5% |
| 1 | 100% |
| 100 | 100% |

**Lưu ý:** Tỷ lệ hoa hồng "1" trong Excel nghĩa là 100%, không phải 1%. Luôn kiểm tra tỷ lệ hoa hồng sau khi import.

---

## Chuẩn hóa tên nhân viên

### Cách xử lý tên

**Khi** tên có nhiều khoảng trắng thừa (ví dụ "Nguyen  Van  A"),

**Thì** khoảng trắng thừa bị xóa (trở thành "Nguyen Van A").

**Khi** tên viết hoa/thường không nhất quán (ví dụ "nguyen van a"),

**Thì** chữ cái đầu mỗi từ được viết hoa (trở thành "Nguyen Van A").

**Khi** tên chứa ký tự đặc biệt hoặc dấu (ví dụ "Nguyễn Văn A"),

**Thì** ký tự được giữ nguyên.

**Khi** tên để trống,

**Thì** nó được coi là chuỗi rỗng.

---

### Trường hợp đặc biệt về tên

| Giá trị nhập | Kết quả |
|---|---|
| "Nguyen  Van  A" | "Nguyen Van A" |
| "nguyen van a" | "Nguyen Van A" |
| "NGUYEN VAN A" | "Nguyen Van A" |
| "Nguyễn Văn A" | "Nguyễn Văn A" |
| "" (trống) | "" (rỗng) |
| "  (chỉ khoảng trắng)" | "" (rỗng) |

---

## Chuẩn hóa tiền tệ

### Cách đọc giá trị tiền tệ

**Khi** ô chứa số thuần (ví dụ 15000000),

**Thì** nó được coi là 15.000.000 VND.

**Khi** ô chứa số có định dạng (ví dụ "15.000.000"),

**Thì** dấu chấm bị loại và số được coi là 15.000.000 VND.

**Khi** ô chứa số có ký hiệu tiền tệ (ví dụ "15.000.000 VND"),

**Thì** ký hiệu bị loại và số được coi là 15.000.000 VND.

**Khi** ô để trống hoặc chứa "N/A",

**Thì** giá trị được coi là 0 VND.

---

### Trường hợp đặc biệt về tiền tệ

| Giá trị nhập | Hiểu là |
|---|---|
| 15000000 | 15.000.000 VND |
| 15,000,000 | 15.000.000 VND |
| 15.000.000 VND | 15.000.000 VND |
| $15,000,000 | 15.000.000 VND |
| 15.000.000 | 15.000.000 VND (định dạng châu Âu) |
| N/A | 0 VND |
| (trống) | 0 VND |

**Lưu ý:** Tất cả giá trị tiền tệ trong hệ thống được lưu dưới dạng số nguyên VND. Giá trị thập phân được làm tròn đến đơn vị VND gần nhất.

---

## Chuẩn hóa trạng thái

### Cách đọc giá trị trạng thái

Hệ thống chấp nhận nhiều định dạng cho trạng thái giao dịch:

| Giá trị Excel | Hiểu là |
|---|---|
| GDTC | GDTC |
| Da Thu HH | Da Thu HH |
| Giao dich coc | Giao dich coc |
| Huy giao dich | Huy giao dich |
| Deal Completed | GDTC |
| Commission Collected | Da Thu HH |
| Deposit Paid | Giao dich coc |
| Cancelled | Huy giao dich |

**Lưu ý:** Giá trị trạng thái không phân biệt chữ hoa/thường. "gdtc" và "GDTC" đều được coi là "GDTC".
