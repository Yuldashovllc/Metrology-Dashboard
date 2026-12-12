import { Router, type IRouter } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { db, instrumentsTable, normalizeSex, SEXLAR } from "@workspace/db";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

interface ImportRow {
  nomi: string;
  zavodRaqami: string;
  sex: string;
  keyingiQiyoslov: string;
  izoh?: string;
}

function parseDate(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "number") {
    const d = XLSX.SSF.parse_date_code(val);
    if (!d) return null;
    const month = String(d.m).padStart(2, "0");
    const day = String(d.d).padStart(2, "0");
    return `${d.y}-${month}-${day}`;
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(str)) {
    const [d, m, y] = str.split(".");
    return `${y}-${m}-${d}`;
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
    const [d, m, y] = str.split("/");
    return `${y}-${m}-${d}`;
  }
  return null;
}

router.get("/instruments/import/template", (_req, res): void => {
  const wb = XLSX.utils.book_new();
  const headers = ["Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov (YYYY-MM-DD)", "Izoh (ixtiyoriy)"];
  const example = [
    ["Manometr", "M-102", SEXLAR[0], "2026-12-01", ""],
    ["Termometr", "T-505", SEXLAR[4], "2026-08-15", "Yirik ta'mirlashdan keyin"],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...example]);
  ws["!cols"] = [{ wch: 28 }, { wch: 18 }, { wch: 42 }, { wch: 28 }, { wch: 30 }];
  const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "0F172A" } } };
  headers.forEach((_h, i) => {
    const addr = XLSX.utils.encode_cell({ r: 0, c: i });
    if (ws[addr]) ws[addr].s = headerStyle;
  });
  XLSX.utils.book_append_sheet(wb, ws, "Shablon");
  const sexWs = XLSX.utils.aoa_to_sheet([["Ruxsat etilgan sex nomlari"], ...SEXLAR.map((n) => [n])]);
  sexWs["!cols"] = [{ wch: 46 }];
  XLSX.utils.book_append_sheet(wb, sexWs, "Sexlar");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx", cellStyles: true });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="metrologiya-shablon.xlsx"');
  res.send(buf);
});

router.post("/instruments/import", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "Fayl yuklanmadi." });
    return;
  }

  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(req.file.buffer, { type: "buffer", cellDates: false });
  } catch {
    res.status(400).json({ error: "Faylni o'qib bo'lmadi. Faqat .xlsx yoki .xls fayllari qabul qilinadi." });
    return;
  }

  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });

  if (raw.length < 2) {
    res.status(400).json({ error: "Faylda ma'lumot topilmadi (birinchi qator sarlavha bo'lishi kerak)." });
    return;
  }

  const headers = (raw[0] as unknown[]).map((h) => String(h).trim().toLowerCase());
  const colNomi = headers.findIndex((h) => h.includes("nomi") || h.includes("asbob"));
  const colZavod = headers.findIndex((h) => h.includes("zavod") || h.includes("raqam"));
  const colSex = headers.findIndex((h) => h.includes("sex") || h.includes("bo'lim") || h.includes("bolim"));
  const colSana = headers.findIndex((h) => h.includes("qiyoslov") || h.includes("sana") || h.includes("date"));
  const colIzoh = headers.findIndex((h) => h.includes("izoh") || h.includes("note"));

  if (colNomi === -1 || colZavod === -1 || colSex === -1 || colSana === -1) {
    res.status(400).json({
      error: "Sarlavhalar topilmadi. Shablon fayldan foydalaning: 'Asbob Nomi', 'Zavod Raqami', 'Sex / Bo'lim', 'Keyingi Qiyoslov'.",
    });
    return;
  }

  const rows: ImportRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < raw.length; i++) {
    const row = raw[i] as unknown[];
    const nomi = String(row[colNomi] ?? "").trim();
    const zavodRaqami = String(row[colZavod] ?? "").trim();
    const sex = String(row[colSex] ?? "").trim();
    const rawSana = row[colSana];
    const izoh = colIzoh !== -1 ? String(row[colIzoh] ?? "").trim() : "";

    if (!nomi && !zavodRaqami && !sex) continue;

    if (!nomi) { errors.push(`Qator ${i + 1}: Asbob nomi bo'sh.`); continue; }
    if (!zavodRaqami) { errors.push(`Qator ${i + 1}: Zavod raqami bo'sh.`); continue; }
    if (!sex) { errors.push(`Qator ${i + 1}: Sex/Bo'lim bo'sh.`); continue; }
    const sexNomi = normalizeSex(sex);
    if (!sexNomi) {
      errors.push(`Qator ${i + 1} (${nomi}): "${sex}" sexi ro'yxatda yo'q. Shablondagi "Sexlar" varag'idagi nomlardan birini yozing.`);
      continue;
    }

    const keyingiQiyoslov = parseDate(rawSana);
    if (!keyingiQiyoslov) {
      errors.push(`Qator ${i + 1} (${nomi}): Sana formati noto'g'ri. YYYY-MM-DD yoki DD.MM.YYYY formatida kiriting.`);
      continue;
    }

    rows.push({ nomi, zavodRaqami, sex: sexNomi, keyingiQiyoslov, izoh: izoh || undefined });
  }

  if (rows.length === 0) {
    res.status(400).json({ error: "Barcha qatorlarda xatolik. Hech narsa saqlanmadi.", errors });
    return;
  }

  const inserted = await db.insert(instrumentsTable).values(rows).returning({ id: instrumentsTable.id });

  logger.info({ imported: inserted.length, errors: errors.length }, "Bulk import completed");

  res.status(201).json({
    imported: inserted.length,
    skipped: errors.length,
    errors,
  });
});

export default router;
