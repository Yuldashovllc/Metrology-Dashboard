import ExcelJS from "exceljs";

// Excel fayllari exceljs orqali (xlsx 0.18.5 dagi CVE-2023-30533 va
// CVE-2024-22363 zaifliklari tufayli SheetJS dan voz kechildi).

export interface SheetSpec {
  name: string;
  headers: string[];
  rows: (string | number | null)[][];
  widths: number[];
  /** Har bir qator uchun fon rangi (ARGB yoki RGB hex), ixtiyoriy. */
  rowFill?: (row: (string | number | null)[]) => string | undefined;
  /** Markazga tekislanadigan ustunlar (0 dan). */
  centerCols?: number[];
}

export function addSheet(wb: ExcelJS.Workbook, spec: SheetSpec, headerRgb = "1E3A5F"): void {
  const ws = wb.addWorksheet(spec.name);
  ws.columns = spec.headers.map((h, i) => ({ header: h, width: spec.widths[i] ?? 16 }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.alignment = { horizontal: "center", vertical: "middle" };
  head.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + headerRgb } };
  });
  for (const r of spec.rows) {
    const row = ws.addRow(r);
    const fill = spec.rowFill?.(r);
    for (let c = 1; c <= spec.headers.length; c++) {
      const cell = row.getCell(c);
      if (fill) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + fill } };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
      if (spec.centerCols?.includes(c - 1)) cell.alignment = { horizontal: "center" };
    }
  }
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

export async function workbookBuffer(wb: ExcelJS.Workbook): Promise<Buffer> {
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// Katak qiymatini oddiy qiymatga aylantirish (formula natijasi, boy matn, sana).
function plain(v: ExcelJS.CellValue): unknown {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    if ("result" in v) return plain(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return String(v.text);
    if ("error" in v) return "";
  }
  return v;
}

// Birinchi varaqni qatorlar massiviga o'qiydi (1-qator sarlavha).
export async function readFirstSheet(buffer: Buffer): Promise<unknown[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const out: unknown[][] = [];
  const width = ws.columnCount;
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const vals: unknown[] = [];
    for (let c = 1; c <= width; c++) vals.push(plain(row.getCell(c).value));
    out[rowNumber - 1] = vals;
  });
  return Array.from(out, (r) => r ?? []);
}
