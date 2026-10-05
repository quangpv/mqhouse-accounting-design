# Doanh thu giao dịch

> Cách tính doanh thu cho từng giao dịch. Mỗi dòng phân bổ tạo một giao dịch riêng.

## Quy tắc 1: Hoa hồng dự án

**Khi** giao dịch được nhập có giá phòng và tỷ lệ hoa hồng,

**Thì** hoa hồng dự án = giá phòng x tỷ lệ hoa hồng, làm tròn đến đơn vị VND gần nhất.

**Ví dụ:**
- Giá phòng: 15.000.000 VND
- Tỷ lệ hoa hồng: 50% (0,5)
- Hoa hồng dự án: 15.000.000 x 0,5 = **7.500.000 VND**

**Lưu ý:** Nếu giá phòng hoặc tỷ lệ hoa hồng bằng 0, hoa hồng bằng 0. Khi import từ Excel, nếu cột hoa hồng dự án đã có giá trị, hệ thống giữ nguyên.

---

## Quy tắc 2: Doanh thu đặt cọc

**Khi** giao dịch chưa bị hủy,

**Thì** doanh thu đặt cọc = hoa hồng dự án x tỷ lệ phân bổ, làm tròn đến đơn vị VND gần nhất.

**Khi** giao dịch bị hủy ("Huy giao dich"),

**Thì** doanh thu đặt cọc = **0**, bất kể các giá trị khác.

**Ví dụ:**
- Hoa hồng dự án: 7.500.000 VND
- Tỷ lệ: 1 (phân bổ 100% cho 1 nhân viên)
- Doanh thu đặt cọc: 7.500.000 x 1 = **7.500.000 VND**

- Tỷ lệ: 0,5 (chia cho 2 nhân viên)
- Doanh thu đặt cọc: 7.500.000 x 0,5 = **3.750.000 VND**

---

## Quy tắc 3: Doanh thu GDTC

**Khi** giao dịch có trạng thái "GDTC" hoặc "Da Thu HH" và chưa bị hủy,

**Thì** doanh thu GDTC = doanh thu đặt cọc.

**Khi** giao dịch có trạng thái "Giao dich coc",

**Thì** doanh thu GDTC = **0** (giao dịch chưa được chốt).

**Khi** giao dịch bị hủy,

**Thì** doanh thu GDTC = **0**.

**Ví dụ:**
- Giao dịch "GDTC", doanh thu đặt cọc = 7.500.000 VND
- Doanh thu GDTC = **7.500.000 VND**

- Giao dịch "Giao dich coc", doanh thu đặt cọc = 5.000.000 VND
- Doanh thu GDTC = **0 VND**

---

## Quy tắc 4: VAT

**Khi** giao dịch có doanh thu GDTC,

**Thì** VAT = 10% x doanh thu GDTC, làm tròn đến đơn vị VND gần nhất.

**Ví dụ:**
- Doanh thu GDTC: 7.500.000 VND
- VAT: 7.500.000 x 0,10 = **750.000 VND**

---

## Quy tắc 5: Doanh thu ròng

**Khi** giao dịch có doanh thu GDTC,

**Thì** doanh thu ròng = doanh thu GDTC - VAT, làm tròn đến đơn vị VND gần nhất.

**Ví dụ:**
- Doanh thu GDTC: 7.500.000 VND
- VAT: 750.000 VND
- Doanh thu ròng: 7.500.000 - 750.000 = **6.750.000 VND**

---

## Quy tắc 6: Doanh thu hiển thị

**Khi** hiển thị tổng doanh thu của giao dịch,

**Thì** nếu doanh thu GDTC > 0, dùng doanh thu GDTC; nếu không, dùng doanh thu đặt cọc.

---

## Bảng tóm tắt

| Trạng thái | Doanh thu đặt cọc | Doanh thu GDTC | VAT | Doanh thu ròng |
|---|---|---|---|---|
| Giao dich coc | hoa hồng x tỷ lệ | 0 | 0 | 0 |
| GDTC | hoa hồng x tỷ lệ | hoa hồng x tỷ lệ | 10% GDTC | GDTC - VAT |
| Da Thu HH | hoa hồng x tỷ lệ | hoa hồng x tỷ lệ | 10% GDTC | GDTC - VAT |
| Huy giao dich | 0 | 0 | 0 | 0 |

---

## Khi giá trị thay đổi

Nếu bất kỳ mục nào sau đây được cập nhật, **tất cả 6 trường doanh thu được tính lại từ đầu**:
- Giá phòng
- Tỷ lệ hoa hồng
- Tỷ lệ phân bổ
- Trạng thái giao dịch
- Hoa hồng dự án (nhập thủ công)

**Lưu ý:** Thay đổi mã nhân viên không ảnh hưởng cách tính doanh thu, nhưng thay đổi team và khu vực mà giao dịch thuộc về.
