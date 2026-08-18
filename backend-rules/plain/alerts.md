# Cảnh báo giao dịch

> Các cảnh báo được hiển thị cho kế toán. Cảnh báo giúp phát hiện thiếu sót thông tin trước khi trở thành vấn đề.

## Tổng quan

Cảnh báo xuất hiện trên dashboard và danh sách giao dịch. Chúng làm nổi bật các giao dịch cần chú ý. Có 3 nhóm cảnh báo.

---

## Nhóm 1: Thiếu thông tin

Các cảnh báo này xuất hiện khi giao dịch thiếu dữ liệu bắt buộc.

### Cảnh báo: Thiếu tỷ lệ hoa hồng

**Khi** giao dịch có giá phòng nhưng chưa có tỷ lệ hoa hồng,

**Thì** hiển thị: "Thiếu tỷ lệ hoa hồng"

**Ví dụ:**
- Giá phòng: 15.000.000 VND
- Tỷ lệ hoa hồng: để trống
- Cảnh báo: **Xuất hiện**

---

### Cảnh báo: Thiếu giá phòng

**Khi** giao dịch có tỷ lệ hoa hồng nhưng chưa có giá phòng,

**Thì** hiển thị: "Thiếu giá phòng"

**Ví dụ:**
- Giá phòng: để trống
- Tỷ lệ hoa hồng: 5% (0,05)
- Cảnh báo: **Xuất hiện**

---

### Cảnh báo: Thiếu ngày GDTC

**Khi** giao dịch ở trạng thái "GDTC" hoặc "Da Thu HH" nhưng chưa có ngày GDTC,

**Thì** hiển thị: "Thiếu ngày GDTC"

**Lưu ý:** Cảnh báo này không xuất hiện cho giao dịch "Giao dich coc", vì ngày GDTC chưa bắt buộc ở giai đoạn này.

**Ví dụ:**
- Trạng thái: GDTC
- Ngày GDTC: để trống
- Cảnh báo: **Xuất hiện**

---

### Cảnh báo: Thiếu nhân viên kinh doanh

**Khi** giao dịch chưa có nhân viên kinh doanh được phân bổ,

**Thì** hiển thị: "Thiếu nhân viên kinh doanh"

**Ví dụ:**
- Mã nhân viên kinh doanh: để trống
- Cảnh báo: **Xuất hiện**

---

### Cảnh báo: Thiếu ngày thanh toán

**Khi** giao dịch ở trạng thái "Da Thu HH" nhưng chưa có ngày thanh toán,

**Thì** hiển thị: "Thiếu ngày thanh toán"

**Ví dụ:**
- Trạng thái: Da Thu HH
- Ngày thanh toán: để trống
- Cảnh báo: **Xuất hiện**

---

## Nhóm 2: Chậm thanh toán

Các cảnh báo này xuất hiện khi deal đã hoàn thành nhưng chưa thanh toán.

### Cảnh báo: Chậm thanh toán (trên 30 ngày)

**Khi** giao dịch ở trạng thái "GDTC" và đã quá 30 ngày kể từ ngày GDTC,

**Thì** hiển thị: "Chậm thanh toán"

**Ví dụ:**
- Ngày GDTC: 01/06/2026
- Hôm nay: 15/07/2026 (44 ngày sau)
- Trạng thái: GDTC
- Cảnh báo: **Xuất hiện**

**Khi** chưa đủ 30 ngày,

**Thì** không hiển thị cảnh báo.

---

## Nhóm 3: Chậm GDTC

Các cảnh báo này xuất hiện khi deal đã đặt cọc nhưng chưa chốt.

### Cảnh báo: Chậm GDTC (trên 60 ngày)

**Khi** giao dịch ở trạng thái "Giao dich coc" và đã quá 60 ngày kể từ ngày đặt cọc,

**Thì** hiển thị: "Chậm GDTC"

**Ví dụ:**
- Ngày đặt cọc: 01/05/2026
- Hôm nay: 15/07/2026 (75 ngày sau)
- Trạng thái: Giao dich coc
- Cảnh báo: **Xuất hiện**

**Khi** chưa đủ 60 ngày,

**Thì** không hiển thị cảnh báo.

---

## Bảng tóm tắt

| Cảnh báo | Điều kiện | Ngưỡng |
|---|---|---|
| Thiếu tỷ lệ hoa hồng | Có giá phòng, thiếu tỷ lệ | Tức thì |
| Thiếu giá phòng | Có tỷ lệ, thiếu giá phòng | Tức thì |
| Thiếu ngày GDTC | GDTC/Da Thu HH, thiếu ngày GDTC | Tức thì |
| Thiếu nhân viên kinh doanh | Chưa có nhân viên | Tức thì |
| Thiếu ngày thanh toán | Da Thu HH, thiếu ngày thanh toán | Tức thì |
| Chậm thanh toán | GDTC, >30 ngày kể từ ngày GDTC | 30 ngày |
| Chậm GDTC | Giao dich coc, >60 ngày kể từ ngày đặt cọc | 60 ngày |

---

## Cách xóa cảnh báo

**Khi** thông tin thiếu được điền đầy đủ,

**Thì** cảnh báo "thiếu" biến mất.

**Khi** deal được thanh toán (chuyển sang "Da Thu HH"),

**Thì** cảnh báo "chậm thanh toán" biến mất.

**Khi** deal được chốt (chuyển sang "GDTC" hoặc "Da Thu HH"),

**Thì** cảnh báo "chậm GDTC" biến mất.
