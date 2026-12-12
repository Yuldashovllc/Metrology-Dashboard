import { Router, type IRouter } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import {
  db,
  instrumentsTable,
  normalizeSex,
  SEXLAR,
  HOLAT_ISHLATILMOQDA,
  HOLAT_TAMIRDA,
  HOLAT_KONSERVATSIYADA,
} from "@workspace/db";
import { addMonths, todayInTz } from "../lib/status";
import { logger } from "../lib/logger";
import { addSheet, readFirstSheet, workbookBuffer } from "../lib/excel";
import { takrorKaliti, takrorQulfi } from "../lib/takror";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

type ImportRow = typeof instrumentsTable.$inferInsert;

// Bir INSERT dagi qatorlar soni (1 000 × 13 = 13 000 parametr, chegaradan ancha past).
const IMPORT_QISM = 1000;

type Maydon =
  | "nomi" | "zavodRaqami" | "sex" | "keyingiQiyoslov" | "izoh"
  | "turi" | "diapazon" | "aniqlikSinfi" | "oxirgiQiyoslov" | "mpiOy" | "guvohnomaRaqami" | "tashkilot" | "holat";

// Sarlavhani maydonga moslash. Tartib muhim: aniqrog'i oldin turadi
// ("Guvohnoma raqami" zavod raqamiga, "Asbob holati" asbob nomiga tushib qolmasin).
const SARLAVHA_QOIDALARI: [Maydon, RegExp][] = [
  ["oxirgiQiyoslov", /oxirgi|последн/],
  ["keyingiQiyoslov", /keyingi|следующ/],
  ["guvohnomaRaqami", /guvohnoma|sertifikat|свидетельств|сертификат/],
  ["mpiOy", /\bmpi\b|мпи|interval|интервал/],
  ["aniqlikSinfi", /aniqlik|класс|точност/],
  ["diapazon", /diapazon|диапазон/],
  ["tashkilot", /tashkilot|организац/],
  ["turi", /\bturi\b|\bтип\b/],
  ["holat", /holat|состояни/],
  ["izoh", /izoh|note|примечан/],
  ["zavodRaqami", /zavod|raqam|заводск/],
  ["sex", /\bsex\b|bo.?lim|цех/],
  ["nomi", /nomi|asbob|наименован/],
  ["keyingiQiyoslov", /qiyoslov|sana|date|дата/],
];

export function sarlavhaXaritasi(headers: string[]): Partial<Record<Maydon, number>> {
  const map: Partial<Record<Maydon, number>> = {};
  headers.forEach((h, i) => {
    for (const [maydon, re] of SARLAVHA_QOIDALARI) {
      if (re.test(h)) {
        if (map[maydon] === undefined) map[maydon] = i;
        return;
      }
    }
  });
  return map;
}

export function parseHolat(val: string): string | null | "xato" {
  const t = val.trim().toLowerCase();
  if (!t || t.startsWith("ishlat") || t.startsWith("эксплуат")) return null;
  if (t.includes("ta'mir") || t.includes("tamir") || t.includes("ta’mir") || t.includes("ремонт")) return HOLAT_TAMIRDA;
  if (t.includes("konserv") || t.includes("консерв")) return HOLAT_KONSERVATSIYADA;
  return "xato";
}

export function parseMpi(val: unknown): number | null | "xato" {
  if (val === null || val === undefined || String(val).trim() === "") return null;
  const n = typeof val === "number" ? val : Number(String(val).trim().replace(/\s*(oy|мес.*)$/i, ""));
  return Number.isInteger(n) && n >= 1 && n <= 240 ? n : "xato";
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

export function parseDate(val: unknown): string | null {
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
      headers: [
        "Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov (YYYY-MM-DD)", "Izoh",
        "Turi", "Diapazon", "Aniqlik Sinfi", "Oxirgi Qiyoslov (YYYY-MM-DD)", "MPI (oy)", "Guvohnoma Raqami", "Tashkilot", "Asbob Holati",
      ],
      rows: [
        ["Manometr", "M-102", SEXLAR[0], "2027-06-01", "", "Manometr", "0–1,6 MPa", "1,5", "2026-06-01", 12, "", "", "Ishlatilmoqda"],
        ["Termometr", "T-505", SEXLAR[4], "", "Keyingi sana bo'sh: oxirgi qiyoslov + MPI dan hisoblanadi", "Termometr", "0–100 °C", "±0,5 °C", "2026-03-15", 24, "", "", "Konservatsiyada"],
      ],
      widths: [28, 18, 42, 28, 30, 16, 16, 14, 28, 10, 20, 26, 18],
    },
    "0F172A",
  );
  addSheet(wb, { name: "Sexlar", headers: ["Ruxsat etilgan sex nomlari"], rows: SEXLAR.map((n) => [n]), widths: [46] }, "0F172A");
  addSheet(
    wb,
    {
      name: "Ko'rsatma",
      headers: ["Ustun", "Majburiymi", "Izoh"],
      rows: [
        ["Asbob Nomi", "Ha", ""],
        ["Zavod Raqami", "Ha", "Nom + zavod raqami tizimda bo'lsa, qator o'tkazib yuboriladi"],
        ["Sex / Bo'lim", "Ha", "\"Sexlar\" varag'idagi nomlardan biri"],
        ["Keyingi Qiyoslov", "Ha*", "*Bo'sh bo'lsa, Oxirgi Qiyoslov + MPI dan hisoblanadi"],
        ["Oxirgi Qiyoslov", "Yo'q", "Bugundan keyin bo'lmasin"],
        ["MPI (oy)", "Yo'q", "Qiyoslashlararo interval, 1–240 oy"],
        ["Asbob Holati", "Yo'q", "Ishlatilmoqda (bo'sh bo'lsa ham), Ta'mirda yoki Konservatsiyada"],
        ["Turi, Diapazon, Aniqlik Sinfi, Guvohnoma Raqami, Tashkilot, Izoh", "Yo'q", "Erkin matn"],
      ],
      widths: [40, 12, 70],
    },
    "0F172A",
  );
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

  const headers = (raw[0] as unknown[]).map((h) => String(h ?? "").trim().toLowerCase());
  const col = sarlavhaXaritasi(headers);
  const cell = (row: unknown[], m: Maydon): unknown => (col[m] === undefined ? undefined : row[col[m]!]);
  const text = (row: unknown[], m: Maydon): string => String(cell(row, m) ?? "").trim();

  if (col.nomi === undefined || col.zavodRaqami === undefined || col.sex === undefined || col.keyingiQiyoslov === undefined) {
    res.status(400).json({
      error: "Sarlavhalar topilmadi. Shablon fayldan foydalaning: 'Asbob Nomi', 'Zavod Raqami', 'Sex / Bo'lim', 'Keyingi Qiyoslov'.",
    });
    return;
  }

  // Butun ish bitta tranzaksiyada va takror qulfi ostida: bir vaqtda ikkita
  // import (yoki import va qo'lda qo'shish) bir xil asbobni ikki marta yoza
  // olmaydi, xato bo'lsa esa fayldan hech narsa saqlanmaydi.
  const natija = await db.transaction(async (tx) => {
    await takrorQulfi(tx);
    const rows: ImportRow[] = [];
    const errors: string[] = [];

    // Takroriy asboblarni o'tkazib yuborish: nom + zavod raqami bo'yicha (hisobdan chiqarilganlar ham).
    const existing = await tx.select({ nomi: instrumentsTable.nomi, zavodRaqami: instrumentsTable.zavodRaqami }).from(instrumentsTable);
    const seen = new Set(existing.map((r) => takrorKaliti(r.nomi, r.zavodRaqami)));
    let duplicates = 0;
    const today = todayInTz();
    const inFile = new Set<string>();

    for (let i = 1; i < raw.length; i++) {
      const row = raw[i] as unknown[];
      const nomi = text(row, "nomi");
      const zavodRaqami = text(row, "zavodRaqami");
      const sex = text(row, "sex");
      const rawSana = cell(row, "keyingiQiyoslov");
      const izoh = text(row, "izoh");

      if (!nomi && !zavodRaqami && !sex) continue;

      if (!nomi) { errors.push(`Qator ${i + 1}: Asbob nomi bo'sh.`); continue; }
      if (!zavodRaqami) { errors.push(`Qator ${i + 1}: Zavod raqami bo'sh.`); continue; }
      if (!sex) { errors.push(`Qator ${i + 1}: Sex/Bo'lim bo'sh.`); continue; }
      const sexNomi = normalizeSex(sex);
      if (!sexNomi) {
        errors.push(`Qator ${i + 1} (${nomi}): "${sex}" sexi ro'yxatda yo'q. Shablondagi "Sexlar" varag'idagi nomlardan birini yozing.`);
        continue;
      }

      const rawOxirgi = cell(row, "oxirgiQiyoslov");
      const oxirgiQiyoslov = rawOxirgi === undefined || String(rawOxirgi ?? "").trim() === "" ? null : parseDate(rawOxirgi);
      if (oxirgiQiyoslov === null && rawOxirgi !== undefined && String(rawOxirgi ?? "").trim() !== "") {
        errors.push(`Qator ${i + 1} (${nomi}): Oxirgi qiyoslov sanasi noto'g'ri.`);
        continue;
      }
      if (oxirgiQiyoslov && oxirgiQiyoslov > today) {
        errors.push(`Qator ${i + 1} (${nomi}): Oxirgi qiyoslov sanasi kelajakda.`);
        continue;
      }
      const mpiOy = parseMpi(cell(row, "mpiOy"));
      if (mpiOy === "xato") {
        errors.push(`Qator ${i + 1} (${nomi}): MPI 1 dan 240 oygacha butun son bo'lishi kerak.`);
        continue;
      }
      const holat = parseHolat(text(row, "holat"));
      if (holat === "xato") {
        errors.push(`Qator ${i + 1} (${nomi}): Asbob holati noma'lum. Ishlatilmoqda, Ta'mirda yoki Konservatsiyada deb yozing.`);
        continue;
      }

      const sanaBosh = rawSana === undefined || rawSana === null || String(rawSana).trim() === "";
      let keyingiQiyoslov: string | null;
      if (sanaBosh && oxirgiQiyoslov && mpiOy) {
        keyingiQiyoslov = addMonths(oxirgiQiyoslov, mpiOy);
      } else {
        keyingiQiyoslov = parseDate(rawSana);
      }
      if (!keyingiQiyoslov) {
        errors.push(
          sanaBosh
            ? `Qator ${i + 1} (${nomi}): Keyingi qiyoslov sanasi bo'sh. Uni yozing yoki Oxirgi qiyoslov va MPI ni to'ldiring.`
            : `Qator ${i + 1} (${nomi}): Sana formati noto'g'ri. YYYY-MM-DD yoki DD.MM.YYYY formatida kiriting.`,
        );
        continue;
      }
      if (oxirgiQiyoslov && oxirgiQiyoslov >= keyingiQiyoslov) {
        errors.push(`Qator ${i + 1} (${nomi}): Keyingi qiyoslov sanasi oxirgi qiyoslovdan keyin bo'lishi kerak.`);
        continue;
      }

      const k = takrorKaliti(nomi, zavodRaqami);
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

      rows.push({
        nomi,
        zavodRaqami,
        sex: sexNomi,
        keyingiQiyoslov,
        izoh: izoh || null,
        turi: text(row, "turi").slice(0, 200) || null,
        diapazon: text(row, "diapazon").slice(0, 200) || null,
        aniqlikSinfi: text(row, "aniqlikSinfi").slice(0, 200) || null,
        oxirgiQiyoslov,
        mpiOy,
        guvohnomaRaqami: text(row, "guvohnomaRaqami").slice(0, 200) || null,
        tashkilot: text(row, "tashkilot").slice(0, 200) || null,
        holat: holat ?? HOLAT_ISHLATILMOQDA,
      });
    }

    if (rows.length === 0) return { rows: 0, errors, duplicates } as const;

    // PostgreSQL bitta so'rovda 65 535 tadan ortiq parametr qabul qilmaydi
    // (har qatorda 13 ta maydon, ya'ni ~5 000 qator). Shuning uchun qismlab yoziladi.
    let imported = 0;
    for (let i = 0; i < rows.length; i += IMPORT_QISM) {
      const qism = rows.slice(i, i + IMPORT_QISM);
      const ids = await tx.insert(instrumentsTable).values(qism).returning({ id: instrumentsTable.id });
      imported += ids.length;
    }
    return { rows: imported, errors, duplicates } as const;
  });

  const { errors, duplicates } = natija;
  if (natija.rows === 0) {
    res.status(400).json({
      error:
        duplicates > 0 && duplicates === errors.length
          ? "Fayldagi barcha asboblar tizimda yoki faylning o'zida takrorlangan. Hech narsa qo'shilmadi."
          : "Barcha qatorlarda xatolik. Hech narsa saqlanmadi.",
      errors,
    });
    return;
  }

  logger.info({ imported: natija.rows, errors: errors.length }, "Bulk import completed");

  res.status(201).json({
    imported: natija.rows,
    skipped: errors.length,
    duplicates,
    errors,
  });
});

export default router;
