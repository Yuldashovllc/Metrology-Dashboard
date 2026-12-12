import { Router, type IRouter } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import { db, instrumentsTable, normalizeSex, SEXLAR } from "@workspace/db";
import { logger } from "../lib/logger";
import { addSheet, readFirstSheet, workbookBuffer } from "../lib/excel";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

interface ImportRow {
  nomi: string;
  zavodRaqami: string;
  sex: string;
  keyingiQiyoslov: string;
  izoh?: string;
}

function ymd(d: Date): string {
  // exceljs sanalarni UTC yarim tunda qaytaradi.
  return d.toISOString().slice(0, 10);
}

function validYmd(str: string): string | null {
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? str : null;
}

function parseDate(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : ymd(val);
  if (typeof val === "number") {
    // Excel seriya raqami (1900 tizimi).
    if (val < 1 || val > 2958465) return null;
    return ymd(new Date(Date.UTC(1899, 11, 30) + Math.round(val) * 86_400_000));
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return validYmd(str);
  const m = /^(\d{2})[./](\d{2})[./](\d{4})$/.exec(str);
  if (m) return validYmd(`${m[3]}-${m[2]}-${m[1]}`);
  return null;
}

router.get("/instruments/import/template", async (_req, res): Promise<void> => {
  const wb = new ExcelJS.Workbook();
  addSheet(
    wb,
    {
      name: "Shablon",
      headers: ["Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov (YYYY-MM-DD)", "Izoh (ixtiyoriy)"],
      rows: [
        ["Manometr", "M-102", SEXLAR[0], "2026-12-01", ""],
        ["Termometr", "T-505", SEXLAR[4], "2026-08-15", "Yirik ta'mirlashdan keyin"],
      ],
      widths: [28, 18, 42, 28, 30],
    },
    "0F172A",
  );
  addSheet(wb, { name: "Sexlar", headers: ["Ruxsat etilgan sex nomlari"], rows: SEXLAR.map((n) => [n]), widths: [46] }, "0F172A");
  const buf = await workbookBuffer(wb);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="metrologiya-shablon.xlsx"');
  res.send(buf);
});

router.post("/instruments/import", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "Fayl yuklanmadi." });
    return;
  }

  let raw: unknown[][];
  try {
    raw = await readFirstSheet(req.file.buffer);
  } catch {
    res.status(400).json({ error: "Faylni o'qib bo'lmadi. Faqat .xlsx fayllari qabul qilinadi (eski .xls faylni Excel'da .xlsx qilib saqlang)." });
    return;
  }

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

  // Takroriy asboblarni o'tkazib yuborish: nom + zavod raqami bo'yicha (hisobdan chiqarilganlar ham).
  const key = (nomi: string, zavod: string) => `${nomi.trim().toLowerCase()}\u0000${zavod.trim().toLowerCase()}`;
  const existing = await db.select({ nomi: instrumentsTable.nomi, zavodRaqami: instrumentsTable.zavodRaqami }).from(instrumentsTable);
  const seen = new Set(existing.map((r) => key(r.nomi, r.zavodRaqami)));
  let duplicates = 0;
  const inFile = new Set<string>();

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

    const k = key(nomi, zavodRaqami);
    if (seen.has(k)) {
      duplicates++;
      errors.push(
        inFile.has(k)
          ? `Qator ${i + 1} (${nomi}, ${zavodRaqami}): fayldagi oldingi qatorda bor, o'tkazib yuborildi.`
          : `Qator ${i + 1} (${nomi}, ${zavodRaqami}): bu asbob tizimda allaqachon bor, o'tkazib yuborildi.`,
      );
      continue;
    }
    seen.add(k);
    inFile.add(k);

    rows.push({ nomi, zavodRaqami, sex: sexNomi, keyingiQiyoslov, izoh: izoh || undefined });
  }

  if (rows.length === 0) {
    res.status(400).json({
      error:
        duplicates > 0 && duplicates === errors.length
          ? "Fayldagi barcha asboblar tizimda yoki faylning o'zida takrorlangan. Hech narsa qo'shilmadi."
          : "Barcha qatorlarda xatolik. Hech narsa saqlanmadi.",
      errors,
    });
    return;
  }

  const inserted = await db.insert(instrumentsTable).values(rows).returning({ id: instrumentsTable.id });

  logger.info({ imported: inserted.length, errors: errors.length }, "Bulk import completed");

  res.status(201).json({
    imported: inserted.length,
    skipped: errors.length,
    duplicates,
    errors,
  });
});

export default router;
