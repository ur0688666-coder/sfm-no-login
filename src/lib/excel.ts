import ExcelJS from "exceljs";

export async function workbookToBuffer(workbook: ExcelJS.Workbook) {
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function collectionWorkbook(rows: Record<string, string | number>[], title: string) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(title);
  if (rows.length === 0) {
    sheet.addRow(["No data"]);
    return workbookToBuffer(workbook);
  }
  sheet.columns = Object.keys(rows[0]).map((key) => ({ header: key, key, width: 22 }));
  rows.forEach((row) => sheet.addRow(row));
  sheet.getRow(1).font = { bold: true };
  return workbookToBuffer(workbook);
}
