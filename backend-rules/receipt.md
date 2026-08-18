# Receipt — Phiếu thu hoa hồng (Phiếu thu HH)

> Công thức lập phiếu thu hoa hồng từ các giao dịch GDTC/Đã Thu HH.

## Quy tắc

- Chỉ xét giao dịch **chưa hủy**, `dealType ∈ {"GDTC", "Đã Thu HH"}`.
- Gộp dòng theo `customer + project + room`, lấy `projectCommission` cao nhất.
- Số phiếu mặc định: `PT-HH-YYYYMM`.
- Phát sinh mã VietQR khi ngân hàng khớp bảng mã.

## Công thức

### 1. Gộp dòng (`ReceiptLine`)

```
function groupReceiptLines(transactions):
    groups = {}
    for each tx in transactions:
        if isCancel(tx): continue
        if tx.dealType ∉ {"GDTC", "Đã Thu HH"}: continue

        key = `${tx.customer}|${tx.project}|${tx.room}`
        if !groups[key]:
            groups[key] = { lines: [], maxCommission: 0 }
        groups[key].lines.push(tx)
        groups[key].maxCommission = max(groups[key].maxCommission, tx.projectCommission)

    return groups
```

- Mỗi nhóm tạo 1 `ReceiptLine` với `projectCommission` cao nhất.

**Ví dụ**:
```
Giao dịch:
  TX001: customer="Nguyen A", project="X", room="101", projectCommission=7,500,000, dealType="Đã Thu HH"
  TX002: customer="Nguyen A", project="X", room="101", projectCommission=5,000,000, dealType="GDTC"
  TX003: customer="Tran B", project="Y", room="202", projectCommission=3,000,000, dealType="Đã Thu HH"
  TX004: customer="Le C", project="Z", room="303", projectCommission=4,000,000, dealType="Giao dịch cọc" (bị loại)

Kết quả gộp:
  Nhóm "Nguyen A|X|101": lines=[TX001, TX002], maxCommission=7,500,000 (lấy max)
  Nhóm "Tran B|Y|202": lines=[TX003], maxCommission=3,000,000
  TX004 bị loại (dealType không phải GDTC/Đã Thu HH)
```

### 2. Tổng hoa hồng (`totalCommission`)

```
totalCommission = groups.values().sum(g => g.maxCommission)
```

- Tổng `projectCommission` của tất cả nhóm (đã gộp).

### 3. Hoa hồng ròng (`netCommission`)

```
supportAmount = min(totalCommission, inputSupportAmount)
netCommission = max(0, totalCommission − supportAmount)
```

- `supportAmount`: hỗ trợ khách (nhập tay), tối đa bằng `totalCommission`.
- Nếu `supportAmount` ≥ `totalCommission` → `netCommission = 0`.

**Ví dụ**:
```
Nhóm 1: customer A, project X, room 101 → projectCommission = 7,500,000
Nhóm 2: customer B, project Y, room 202 → projectCommission = 5,000,000
Nhóm 3: customer C, project Z, room 303 → projectCommission = 3,000,000

totalCommission = 7,500,000 + 5,000,000 + 3,000,000 = 15,500,000
supportAmount = 2,000,000
netCommission = max(0, 15,500,000 − 2,000,000) = 13,500,000
```

### 4. VietQR URL

```
bankCodeMap = {
    "VietinBank": "ICB",
    "Vietcombank": "VCB",
    "Techcombank": "TCB",
    "MB": "MB",
    "ACB": "ACB",
    "BIDV": "BIDV",
}
```

- Nếu ngân hàng nhận khớp bảng mã → phát sinh URL VietQR.
- Tài khoản mặc định: `2006411`, ngân hàng: VietinBank CN4.

## Cấu trúc `Receipt`

```
Receipt = {
    receiptNo:       "PT-HH-YYYYMM",
    receiptDate:     DateKey,
    recipient:       "Chủ đầu tư (CĐT) và BQL tòa nhà",
    cdtSigner:       string | null,
    companySigner:   "NGUYỄN VĂN TƯƠI",
    note:            string | null,
    supportAmount:   Money,
    accountName:     "CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP",
    accountNumber:   "2006411",
    bank:            "VietinBank CN4",
    lines:           ReceiptLine[],
    totalCommission: Money,
    netCommission:   Money,
    qrUrl:           string | null,
}
```

## Xác nhận gửi phiếu thu (`receiptSentDate`)

```
function confirmReceiptSent(receiptNo, groupKeys, receiptDate):
    for each key in groupKeys:  // key = customer+project+room
        for each tx in transactions:
            if tx.dealType ∈ {"GDTC", "Đã Thu HH"}
                && !isCancel(tx)
                && `${tx.customer}|${tx.project}|${tx.room}` === key
                && tx.matchedFilter:
                tx.receiptSentDate = receiptDate || today()
```

- Hành động hàng loạt theo nhóm; idempotent (gửi lại không đổi kết quả).
- Bị chặn nếu kỳ lương đã chốt (409).

## So sánh

| | `types.md` (contract) | `app.js` (prototype) |
|---|---|---|
| Gộp dòng | `customer + project + room`, max commission | Khớp |
| `netCommission` | `max(0, totalCommission − supportAmount)` | Khớp |
| VietQR | Bank code mapping | Khớp |

## Cross-references

- `transaction.md` — `projectCommission` đầu vào
- `period.md` — `receiptSentDate` ảnh hưởng display period
- `alerts.md` — cảnh báo thiếu thông tin
