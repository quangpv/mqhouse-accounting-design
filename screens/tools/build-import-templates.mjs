import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileBlob, SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const outputDir = path.join(rootDir, "templates");

const hrHeaders = [
  "Mã NV",
  "Nhân sự",
  "SĐT",
  "Ngày vào làm",
  "Ngày sinh",
  "CCCD",
  "STK",
  "Ngân hàng",
  "Team",
  "Khu vực",
  "HSL Hiện Tại",
  "HSL từ tháng",
  "Doanh Thu KPI",
  "Tình trạng hoạt động",
  "Hình CCCD",
  "Hình nhân sự",
];

const transactionHeaders = [
  "Tình trạng",
  "Ngày cọc",
  "Khách hàng",
  "SĐT",
  "Dự án",
  "Quận",
  "Phòng",
  "Tiền cọc",
  "Giá phòng",
  "Thời hạn thuê",
  "% HH",
  "HH dự án",
  "Hệ số",
  "Ngày GDTC dự kiến",
  "Ngày GDTC thực tế",
  "Tháng GDTC",
  "Ngày thu HH",
  "Mã sale / cơ cấu",
  "Mã NV",
  "Nhân sự",
  "Team",
  "Khu vực",
  "Thu Tiền",
  "Ngày gửi phiếu thu",
  "Lịch hẹn thanh toán",
  "Ghi chú",
];

function address(row, col) {
  let name = "";
  let n = col + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return `${name}${row + 1}`;
}

function setupImportSheet(sheet, headers, widths) {
  sheet.showGridLines = false;
  sheet.freezePanes.freezeRows(1);
  sheet.getRangeByIndexes(0, 0, 1, headers.length).values = [headers];

  const headerRange = sheet.getRangeByIndexes(0, 0, 1, headers.length);
  headerRange.format = {
    fill: "#0F3550",
    font: { bold: true, color: "#FFFFFF" },
    wrapText: true,
    horizontalAlignment: "center",
    verticalAlignment: "center",
    borders: { preset: "all", style: "thin", color: "#D9E2EC" },
  };
  headerRange.format.rowHeightPx = 34;

  const blankRows = Array.from({ length: 80 }, () => headers.map(() => null));
  sheet.getRangeByIndexes(1, 0, blankRows.length, headers.length).values = blankRows;
  sheet.getRangeByIndexes(1, 0, blankRows.length, headers.length).format = {
    borders: { preset: "all", style: "thin", color: "#EEF2F6" },
    font: { color: "#10243E" },
  };

  widths.forEach((width, index) => {
    sheet.getRangeByIndexes(0, index, blankRows.length + 1, 1).format.columnWidthPx = width;
  });

  headers.forEach((header, index) => {
    const normalized = header.toLowerCase();
    const editableColumn = sheet.getRangeByIndexes(1, index, blankRows.length, 1);
    if (normalized.includes("ngày")) editableColumn.setNumberFormat("dd/mm/yyyy");
    if (normalized.includes("tháng")) editableColumn.setNumberFormat("mm/yyyy");
  });
}

function setupGuideSheet(sheet, title, notes, exampleHeaders, examples) {
  sheet.showGridLines = false;
  sheet.getRange("A1:H1").merge();
  sheet.getRange("A1").values = [[title]];
  sheet.getRange("A1").format = {
    fill: "#F3B63F",
    font: { bold: true, color: "#10243E", size: 16 },
    horizontalAlignment: "left",
    verticalAlignment: "center",
  };
  sheet.getRange("A1").format.rowHeightPx = 38;

  sheet.getRange("A3:H3").merge();
  sheet.getRange("A3").values = [["Lưu ý"]];
  sheet.getRange("A3").format = { font: { bold: true, color: "#0F3550", size: 13 } };

  const noteRows = notes.map((note) => [note, null, null, null, null, null, null, null]);
  sheet.getRangeByIndexes(3, 0, noteRows.length, 8).values = noteRows;
  sheet.getRangeByIndexes(3, 0, noteRows.length, 8).format = {
    font: { color: "#243B53" },
    wrapText: true,
    verticalAlignment: "top",
  };

  const startRow = 5 + noteRows.length;
  sheet.getRangeByIndexes(startRow, 0, 1, exampleHeaders.length).values = [exampleHeaders];
  sheet.getRangeByIndexes(startRow, 0, 1, exampleHeaders.length).format = {
    fill: "#0F3550",
    font: { bold: true, color: "#FFFFFF" },
    wrapText: true,
    horizontalAlignment: "center",
    borders: { preset: "all", style: "thin", color: "#D9E2EC" },
  };
  sheet.getRangeByIndexes(startRow + 1, 0, examples.length, exampleHeaders.length).values = examples;
  sheet.getRangeByIndexes(startRow + 1, 0, examples.length, exampleHeaders.length).format = {
    borders: { preset: "all", style: "thin", color: "#EEF2F6" },
    wrapText: true,
  };

  exampleHeaders.forEach((_, index) => {
    sheet.getRangeByIndexes(0, index, startRow + examples.length + 2, 1).format.columnWidthPx = index < 2 ? 150 : 130;
  });
}

async function saveWorkbook(fileName, build) {
  const workbook = Workbook.create();
  build(workbook);
  await fs.mkdir(outputDir, { recursive: true });
  const output = await SpreadsheetFile.exportXlsx(workbook);
  const filePath = path.join(outputDir, fileName);
  await output.save(filePath);

  const firstSheetName = workbook.worksheets.getItemAt(0).name;
  const preview = await workbook.render({ sheetName: firstSheetName, autoCrop: "all", scale: 1, format: "png" });
  const previewBytes = new Uint8Array(await preview.arrayBuffer());
  await fs.writeFile(path.join(outputDir, fileName.replace(/\.xlsx$/i, ".preview.png")), previewBytes);

  const imported = await SpreadsheetFile.importXlsx(await FileBlob.load(filePath));
  const inspect = await imported.inspect({
    kind: "region",
    sheetId: firstSheetName,
    range: `A1:${address(4, build.headerCount - 1)}`,
    maxChars: 2500,
    tableMaxRows: 5,
    tableMaxCols: build.headerCount,
  });
  console.log(`${fileName}\n${inspect}`);
}

await saveWorkbook("import-nhan-su-mau.xlsx", Object.assign((workbook) => {
  const inputSheet = workbook.worksheets.add("Import_Nhan_Su");
  setupImportSheet(inputSheet, hrHeaders, [95, 170, 120, 120, 120, 130, 130, 150, 120, 120, 110, 115, 130, 150, 190, 190]);

  const guideSheet = workbook.worksheets.add("Huong_Dan");
  setupGuideSheet(
    guideSheet,
    "File mẫu import nhân sự",
    [
      "Nhập dữ liệu ở sheet Import_Nhan_Su, bắt đầu từ dòng 2. Giữ nguyên tên cột ở dòng 1.",
      "Ngày nên nhập dạng dd/mm/yyyy. HSL nhập số như 0.45, 0.5, 0.6.",
      "Team và Khu vực nếu chưa có trong app sẽ được tự thêm vào danh mục khi import.",
      "Cột hình có thể để trống hoặc dán link/tên file để kế toán ghi chú, không bắt buộc.",
    ],
    hrHeaders,
    [[
      "T999",
      "Nguyễn Văn A",
      "0909000000",
      "01/07/2026",
      "15/01/1998",
      "012345678901",
      "123456789",
      "VCB",
      "Team A",
      "Khu vực 1",
      0.45,
      "07/2026",
      0,
      "Đang làm",
      "",
      "",
    ]]
  );
}, { headerCount: hrHeaders.length }));

await saveWorkbook("import-giao-dich-mau.xlsx", Object.assign((workbook) => {
  const inputSheet = workbook.worksheets.add("Import_Giao_Dich");
  setupImportSheet(inputSheet, transactionHeaders, [
    120, 115, 170, 120, 170, 120, 130, 110, 110, 120, 85, 110, 85,
    125, 125, 110, 115, 170, 95, 150, 120, 120, 125, 135, 150, 220,
  ]);

  const guideSheet = workbook.worksheets.add("Huong_Dan");
  setupGuideSheet(
    guideSheet,
    "File mẫu import giao dịch",
    [
      "Nhập dữ liệu ở sheet Import_Giao_Dich, bắt đầu từ dòng 2. Giữ nguyên tên cột ở dòng 1.",
      "Ngày nên nhập dạng dd/mm/yyyy. Tháng GDTC để trống, web tự lấy theo Ngày GDTC thực tế.",
      "% HH nhập 70% hoặc 0.7 đều được. Không cần nhập cột HH dự án vì web tự tính.",
      "Mã sale / cơ cấu có thể nhập một hoặc nhiều mã nhân viên, ví dụ T001 hoặc T001, T002.",
      "Thu Tiền để kế toán tự chọn thủ công, ví dụ TKDN hoặc Tiền mặt; có thể để trống.",
    ],
    transactionHeaders,
    [[
      "Đang xử lý",
      "24/07/2026",
      "Khách hàng A",
      "0909000000",
      "Dự án mẫu",
      "Quận 1",
      "A101",
      5000000,
      12000000,
      "12 tháng",
      "70%",
      6000000,
      1,
      "30/07/2026",
      "",
      "",
      "",
      "T999",
      "T999",
      "Nguyễn Văn A",
      "Team A",
      "Khu vực 1",
      "",
      "",
      "",
      "",
    ]]
  );
}, { headerCount: transactionHeaders.length }));
