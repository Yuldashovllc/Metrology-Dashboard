import { Router, type IRouter } from "express";
import { and, eq, gte, lt, ne, or, sql } from "drizzle-orm";
import ExcelJS from "exceljs";
import {
  db,
  instrumentsTable,
  calibrationHistoryTable,
  workshopsTable,
  isRasmiySex,
  HOLAT_HISOBDAN_CHIQARILGAN,
  HOLAT_ISHLATILMOQDA,
  HOLAT_KONSERVATSIYADA,
} from "@workspace/db";
import { getUser } from "../lib/auth";
import { APP_TIMEZONE, DUE_SOON_DAYS, computeStatus, todayInTz } from "../lib/status";
import { addDays, filtrSharti, holatSanoqlari, qoshimchaFiltr, tartibIfoda, TARTIB } from "../lib/instrument-query";
import { findDuplicate, takrorQulfi } from "../lib/takror";
import { addSheet, workbookBuffer } from "../lib/excel";
import {
  ListInstrumentsQueryParams,
  ListInstrumentsPageQueryParams,
  GetCalibrationPlanQueryParams,
  CreateInstrumentBody,
  GetInstrumentParams,
  UpdateInstrumentParams,
  UpdateInstrumentBody,
  DeleteInstrumentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const SEX_XATO = "Sex ro'yxatdagi sexlardan biri bo'lishi kerak.";

const MATN_MAYDONLAR = ["turi", "diapazon", "aniqlikSinfi", "guvohnomaRaqami", "tashkilot"] as const;
type KartaKirish = {
  turi?: string | null;
  diapazon?: string | null;
  aniqlikSinfi?: string | null;
  oxirgiQiyoslov?: string | null;
  mpiOy?: number | null;
  guvohnomaRaqami?: string | null;
  tashkilot?: string | null;
};

function isYmd(str: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Kartadagi ixtiyoriy maydonlarni tozalaydi: bo'sh matn -> null. Faqat yuborilgan maydonlar qaytadi.
export function kartaMaydonlari(data: KartaKirish): { error: string } | { values: Partial<typeof instrumentsTable.$inferInsert> } {
  const values: Partial<typeof instrumentsTable.$inferInsert> = {};
  for (const k of MATN_MAYDONLAR) {
    const v = data[k];
    if (v === undefined) continue;
    const t = v === null ? "" : v.trim();
    if (t.length > 200) return { error: "Maydon juda uzun (200 belgidan oshmasin)." };
    values[k] = t || null;
  }
  if (data.oxirgiQiyoslov !== undefined) {
    const t = data.oxirgiQiyoslov?.trim() ?? "";
    if (t && !isYmd(t)) return { error: "Oxirgi qiyoslash sanasi YYYY-MM-DD formatida bo'lishi kerak." };
    if (t && t > todayInTz()) return { error: "Oxirgi qiyoslash sanasi kelajakda bo'lishi mumkin emas." };
    values.oxirgiQiyoslov = t || null;
  }
  if (data.mpiOy !== undefined) {
    if (data.mpiOy !== null && (!Number.isInteger(data.mpiOy) || data.mpiOy < 1 || data.mpiOy > 240)) {
      return { error: "Qiyoslashlararo interval 1 dan 240 oygacha butun son bo'lishi kerak." };
    }
    values.mpiOy = data.mpiOy;
  }
  return { values };
}

const HOLAT_NOMI: Record<string, string> = {
  ishlatilmoqda: "Ishlatilmoqda",
  tamirda: "Ta'mirda",
  konservatsiyada: "Konservatsiyada",
  hisobdan_chiqarilgan: "Hisobdan chiqarilgan",
};

function formatInstrument(row: typeof instrumentsTable.$inferSelect) {
  const { status, qolganKun } = computeStatus(row.keyingiQiyoslov, row.holat);
  return {
    id: row.id,
    nomi: row.nomi,
    zavodRaqami: row.zavodRaqami,
    keyingiQiyoslov: row.keyingiQiyoslov,
    sex: row.sex,
    izoh: row.izoh ?? null,
    turi: row.turi ?? null,
    diapazon: row.diapazon ?? null,
    aniqlikSinfi: row.aniqlikSinfi ?? null,
    oxirgiQiyoslov: row.oxirgiQiyoslov ?? null,
    mpiOy: row.mpiOy ?? null,
    guvohnomaRaqami: row.guvohnomaRaqami ?? null,
    tashkilot: row.tashkilot ?? null,
    holat: row.holat,
    hisobdanChiqarilganAt: row.hisobdanChiqarilganAt?.toISOString() ?? null,
    status,
    qolganKun,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/instruments/export", async (req, res): Promise<void> => {
  const query = ListInstrumentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  // Asboblar jadvalidagi qo'shimcha filtrlar (sana oralig'i, asbob holati, tartib):
  // Excel fayl ekrandagi ro'yxat bilan bir xil bo'ladi.
  const qosh = qoshimchaFiltr(req.query as Record<string, unknown>);
  if ("error" in qosh) {
    res.status(400).json({ error: qosh.error });
    return;
  }

  const rows = await db
    .select()
    .from(instrumentsTable)
    .where(filtrSharti({ ...query.data, ...qosh.filtr }))
    .orderBy(...tartibIfoda(qosh.tartib));
  const filtered = rows.map(formatInstrument);

  const statusLabel = (s: string) => {
    if (s === "active") return "Soz";
    if (s === "due_soon") return "Yaqinlashmoqda";
    if (s === "konservatsiya") return "Konservatsiyada";
    return "Muddati o'tgan";
  };

  const today = todayInTz();

  const headers = [
    "ID", "Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov", "Qolgan Kun", "Muddat", "Izoh",
    "Turi", "Diapazon", "Aniqlik Sinfi", "Oxirgi Qiyoslov", "MPI (oy)", "Guvohnoma Raqami", "Tashkilot", "Asbob Holati",
  ];

  const dataRows = filtered.map((r) => [
    r.id,
    r.nomi,
    r.zavodRaqami,
    r.sex,
    r.keyingiQiyoslov,
    r.qolganKun,
    statusLabel(r.status),
    r.izoh ?? "",
    r.turi ?? "",
    r.diapazon ?? "",
    r.aniqlikSinfi ?? "",
    r.oxirgiQiyoslov ?? "",
    r.mpiOy ?? "",
    r.guvohnomaRaqami ?? "",
    r.tashkilot ?? "",
    HOLAT_NOMI[r.holat] ?? r.holat,
  ]);

  const statusFills: Record<string, string> = {
    "Soz": "D1FAE5",
    "Yaqinlashmoqda": "FEF3C7",
    "Muddati o'tgan": "FEE2E2",
    "Konservatsiyada": "E5E7EB",
  };

  const wb = new ExcelJS.Workbook();
  addSheet(wb, {
    name: "Metrologiya",
    headers,
    rows: dataRows,
    widths: [6, 30, 16, 42, 18, 12, 18, 30, 18, 18, 14, 16, 10, 20, 26, 18],
    rowFill: (row) => statusFills[row[6] as string],
    centerCols: [5, 12],
  });
  const buf = await workbookBuffer(wb);

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="metrologiya-${today}.xlsx"`);
  res.send(buf);
});

router.get("/instruments/workshops", async (_req, res): Promise<void> => {
  const [allWorkshops, counts] = await Promise.all([
    db.select().from(workshopsTable).orderBy(workshopsTable.sortOrder),
    db
      .select({ sex: instrumentsTable.sex, ...holatSanoqlari() })
      .from(instrumentsTable)
      .where(filtrSharti({}))
      .groupBy(instrumentsTable.sex),
  ]);

  const map = new Map<string, { total: number; active: number; dueSoon: number; overdue: number }>();
  for (const w of allWorkshops) {
    map.set(w.name, { total: 0, active: 0, dueSoon: 0, overdue: 0 });
  }
  for (const { sex, ...c } of counts) {
    map.set(sex, c);
  }

  const workshopOrder = new Map(allWorkshops.map((w, i) => [w.name, i]));
  const result = Array.from(map.entries())
    .map(([sex, counts]) => ({ sex, ...counts }))
    // Jadvalda qolgan eski, bo'sh nomlarni ko'rsatmaymiz; rasmiy sexlar bo'sh bo'lsa ham chiqadi.
    .filter((w) => w.total > 0 || isRasmiySex(w.sex))
    .sort((a, b) => {
      const ai = workshopOrder.get(a.sex) ?? 999;
      const bi = workshopOrder.get(b.sex) ?? 999;
      return ai - bi;
    });

  res.json(result);
});

router.get("/instruments/summary", async (_req, res): Promise<void> => {
  const [counts] = await db.select(holatSanoqlari()).from(instrumentsTable).where(filtrSharti({}));
  res.json(counts);
});

// Bosh panel uchun hamma raqamlar bitta so'rovda: shu oy poverkaga chiqadiganlar,
// sexlar kesimi va "bugun nima qilish kerak" ro'yxati. Konservatsiyadagi asbob
// davriy qiyoslanmaydi, shuning uchun oylik va haftalik sanoqlarga kirmaydi.
router.get("/instruments/panel", async (_req, res): Promise<void> => {
  const bugun = todayInTz();
  const oy = bugun.slice(0, 7);
  const oyBoshi = `${oy}-01`;
  const keyingiOyBoshi = `${oyQosh(oy, 1)}-01`;
  const undanKeyingi = `${oyQosh(oy, 2)}-01`;
  const hafta = addDays(bugun, 7);
  const k = instrumentsTable.keyingiQiyoslov;
  const h = instrumentsTable.holat;
  const ishda = sql`${h} <> ${HOLAT_KONSERVATSIYADA}`;
  const oraliq = (dan: string, gacha: string) =>
    sql<number>`(count(*) filter (where ${ishda} and ${k} >= ${dan}::date and ${k} < ${gacha}::date))::int`;
  const sanoqlar = {
    ...holatSanoqlari(bugun),
    konservatsiya: sql<number>`(count(*) filter (where ${h} = ${HOLAT_KONSERVATSIYADA}))::int`,
    buOy: oraliq(oyBoshi, keyingiOyBoshi),
    buOyQolgan: oraliq(bugun, keyingiOyBoshi),
    keyingiOy: oraliq(keyingiOyBoshi, undanKeyingi),
    hafta: sql<number>`(count(*) filter (where ${ishda} and ${k} >= ${bugun}::date and ${k} <= ${hafta}::date))::int`,
  };
  const asos = filtrSharti({}, bugun);

  const [[jami], sexKesimi, rasmiylar, otganlar, haftadagilar] = await Promise.all([
    db.select(sanoqlar).from(instrumentsTable).where(asos),
    db.select({ sex: instrumentsTable.sex, ...sanoqlar }).from(instrumentsTable).where(asos).groupBy(instrumentsTable.sex),
    db.select().from(workshopsTable).orderBy(workshopsTable.sortOrder),
    db.select().from(instrumentsTable).where(filtrSharti({ status: "overdue" }, bugun)).orderBy(...TARTIB).limit(5),
    db
      .select()
      .from(instrumentsTable)
      .where(and(asos, ishda, sql`${k} >= ${bugun}::date`, sql`${k} <= ${hafta}::date`))
      .orderBy(...TARTIB)
      .limit(5),
  ]);

  const tartib = new Map(rasmiylar.map((w, i) => [w.name, i]));
  const sexlar = sexKesimi
    .filter((s) => s.total > 0)
    .sort((a, b) => (tartib.get(a.sex) ?? 999) - (tartib.get(b.sex) ?? 999) || a.sex.localeCompare(b.sex))
    .map((s) => ({
      sex: s.sex,
      jami: s.total,
      soz: s.active,
      yaqin: s.dueSoon,
      otgan: s.overdue,
      konservatsiya: s.konservatsiya,
      buOy: s.buOy,
    }));

  res.json({
    bugun,
    oy,
    oyOxiri: addDays(keyingiOyBoshi, -1),
    haftaOxiri: hafta,
    yaqinKun: DUE_SOON_DAYS,
    jami: jami.total,
    soz: jami.active,
    yaqin: jami.dueSoon,
    otgan: jami.overdue,
    konservatsiya: jami.konservatsiya,
    buOy: jami.buOy,
    buOyQolgan: jami.buOyQolgan,
    keyingiOy: jami.keyingiOy,
    hafta: jami.hafta,
    sexlar,
    otganlar: otganlar.map(formatInstrument),
    haftadagilar: haftadagilar.map(formatInstrument),
  });
});

// "YYYY-MM" oyiga n oy qo'shish.
function oyQosh(oy: string, n: number): string {
  const [y, m] = oy.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

// Statistika sahifasi uchun: hamma hisob bazada, butun ro'yxat yuborilmaydi.
router.get("/instruments/statistics", async (_req, res): Promise<void> => {
  const today = todayInTz();
  const joriyOy = today.slice(0, 7);
  const birinchiOy = oyQosh(joriyOy, -11);
  const oyIfoda = sql<string>`to_char(${instrumentsTable.createdAt} at time zone ${APP_TIMEZONE}, 'YYYY-MM')`;

  const [[sanoq], oylar, yaqin] = await Promise.all([
    db
      .select({
        ...holatSanoqlari(today),
        konservatsiya: sql<number>`(count(*) filter (where ${instrumentsTable.holat} = ${HOLAT_KONSERVATSIYADA}))::int`,
      })
      .from(instrumentsTable)
      .where(filtrSharti({}, today)),
    db
      .select({ month: oyIfoda, count: sql<number>`count(*)::int` })
      .from(instrumentsTable)
      .where(and(filtrSharti({}, today), sql`${oyIfoda} >= ${birinchiOy}`))
      // "1" — birinchi ustun (oy). Ifodani qayta yozsak, vaqt mintaqasi boshqa
      // parametr bo'lib ketadi va PostgreSQL ularni bir xil deb tanimaydi.
      .groupBy(sql`1`),
    db
      .select()
      .from(instrumentsTable)
      .where(or(filtrSharti({ status: "overdue" }, today), filtrSharti({ status: "due_soon" }, today)))
      .orderBy(...TARTIB)
      .limit(10),
  ]);

  const oyXarita = new Map(oylar.map((r) => [r.month, r.count]));
  const createdByMonth = Array.from({ length: 12 }, (_, i) => {
    const month = oyQosh(birinchiOy, i);
    return { month, count: oyXarita.get(month) ?? 0 };
  });

  res.json({ ...sanoq, createdByMonth, upcoming: yaqin.map(formatInstrument) });
});

// 12 oylik qiyoslash rejasi: muddati o'tganlar va shu oydan boshlab 12 oy ichidagilar.
// Konservatsiyadagi asbob rejaga kirmaydi (davriy qiyoslanmaydi).
router.get("/instruments/plan", async (req, res): Promise<void> => {
  const query = GetCalibrationPlanQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const today = todayInTz();
  const oxiri = `${oyQosh(today.slice(0, 7), 12)}-01`;
  const asos = and(filtrSharti({ sex: query.data.sex }, today), ne(instrumentsTable.holat, HOLAT_KONSERVATSIYADA));
  const k = instrumentsTable.keyingiQiyoslov;

  const [items, [{ later }], sexlar] = await Promise.all([
    db.select().from(instrumentsTable).where(and(asos, lt(k, oxiri))).orderBy(...TARTIB),
    db.select({ later: sql<number>`count(*)::int` }).from(instrumentsTable).where(and(asos, gte(k, oxiri))),
    db.selectDistinct({ sex: instrumentsTable.sex }).from(instrumentsTable).where(filtrSharti({}, today)),
  ]);

  res.json({
    items: items.map(formatInstrument),
    later,
    sexes: sexlar.map((r) => r.sex).sort((a, b) => a.localeCompare(b)),
  });
});

// Hisobdan chiqarilgan asboblar.
router.get("/instruments/archive", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.holat, HOLAT_HISOBDAN_CHIQARILGAN))
    .orderBy(sql`${instrumentsTable.hisobdanChiqarilganAt} desc nulls last`);
  res.json(rows.map(formatInstrument));
});

router.get("/instruments", async (req, res): Promise<void> => {
  const query = ListInstrumentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(instrumentsTable)
    .where(filtrSharti(query.data))
    .orderBy(...TARTIB);
  res.json(rows.map(formatInstrument));
});

// Boshqaruv paneli uchun: bir sahifa asbob va jami soni.
router.get("/instruments/page", async (req, res): Promise<void> => {
  const query = ListInstrumentsPageQueryParams.safeParse(req.query);
  if (!query.success || !Number.isInteger(query.data.limit) || !Number.isInteger(query.data.offset)) {
    res.status(400).json({ error: query.success ? "limit va offset butun son bo'lishi kerak." : query.error.message });
    return;
  }
  const qosh = qoshimchaFiltr(req.query as Record<string, unknown>);
  if ("error" in qosh) {
    res.status(400).json({ error: qosh.error });
    return;
  }
  const { limit, offset, ...filtr } = query.data;
  const shart = filtrSharti({ ...filtr, ...qosh.filtr });
  const [rows, [{ total }]] = await Promise.all([
    db.select().from(instrumentsTable).where(shart).orderBy(...tartibIfoda(qosh.tartib)).limit(limit).offset(offset),
    db.select({ total: sql<number>`count(*)::int` }).from(instrumentsTable).where(shart),
  ]);
  res.json({ items: rows.map(formatInstrument), total, limit, offset });
});

router.post("/instruments", async (req, res): Promise<void> => {
  const parsed = CreateInstrumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isRasmiySex(parsed.data.sex)) {
    res.status(400).json({ error: SEX_XATO });
    return;
  }
  const karta = kartaMaydonlari(parsed.data);
  if ("error" in karta) {
    res.status(400).json({ error: karta.error });
    return;
  }
  if (!isYmd(parsed.data.keyingiQiyoslov)) {
    res.status(400).json({ error: "Keyingi qiyoslov sanasi YYYY-MM-DD formatida bo'lishi kerak." });
    return;
  }
  if (karta.values.oxirgiQiyoslov && karta.values.oxirgiQiyoslov >= parsed.data.keyingiQiyoslov) {
    res.status(400).json({ error: "Keyingi qiyoslov sanasi oxirgi qiyoslash sanasidan keyin bo'lishi kerak." });
    return;
  }

  // Tekshiruv va yozish bitta qulf ostida: ikki kishi bir vaqtda bir xil asbobni qo'sha olmaydi.
  const natija = await db.transaction(async (tx) => {
    await takrorQulfi(tx);
    const dup = await findDuplicate(parsed.data.nomi, parsed.data.zavodRaqami, tx);
    if (dup) return { dup, row: null };
    const [row] = await tx
      .insert(instrumentsTable)
      .values({
        nomi: parsed.data.nomi,
        zavodRaqami: parsed.data.zavodRaqami,
        keyingiQiyoslov: parsed.data.keyingiQiyoslov,
        sex: parsed.data.sex,
        izoh: parsed.data.izoh ?? null,
        ...karta.values,
        holat: parsed.data.holat ?? HOLAT_ISHLATILMOQDA,
      })
      .returning();
    return { dup: null, row };
  });

  const { dup } = natija;
  if (dup) {
    res.status(409).json({
      error:
        dup.holat === HOLAT_HISOBDAN_CHIQARILGAN
          ? `Bu nom va zavod raqamli asbob hisobdan chiqarilganlar ro'yxatida bor (ID ${dup.id}). Uni qayta tiklang.`
          : `Bu nom va zavod raqamli asbob allaqachon bor (ID ${dup.id}).`,
    });
    return;
  }

  res.status(201).json(formatInstrument(natija.row!));
});

router.get("/instruments/:id", async (req, res): Promise<void> => {
  const params = GetInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  res.json(formatInstrument(row));
});

router.get("/instruments/:id/history", async (req, res): Promise<void> => {
  const params = GetInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [instrument] = await db
    .select()
    .from(instrumentsTable)
    .where(eq(instrumentsTable.id, params.data.id));

  if (!instrument) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }

  const history = await db
    .select()
    .from(calibrationHistoryTable)
    .where(eq(calibrationHistoryTable.instrumentId, params.data.id))
    .orderBy(calibrationHistoryTable.changedAt);

  res.json(
    history.map((h) => ({
      id: h.id,
      instrumentId: h.instrumentId,
      eskiSana: h.eskiSana,
      yangiSana: h.yangiSana,
      izoh: h.izoh ?? null,
      changedBy: h.changedBy ?? null,
      changedAt: h.changedAt.toISOString(),
    }))
  );
});

router.patch("/instruments/:id", async (req, res): Promise<void> => {
  const params = UpdateInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInstrumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Tekshiruvlar, tarix yozuvlari va yangilash bitta tranzaksiyada: biror qadam
  // xato bersa, hech narsa yozilmaydi (tarixda yetim yozuv qolmaydi). Qator
  // FOR UPDATE bilan qulflanadi, shuning uchun ikki kishi bir vaqtda tahrirlasa,
  // ikkinchisi birinchisining natijasini ko'radi.
  const natija = await db.transaction(async (tx): Promise<{ status: number; body: unknown }> => {
    const [existing] = await tx
      .select()
      .from(instrumentsTable)
      .where(eq(instrumentsTable.id, params.data.id))
      .for("update");

    if (!existing) return { status: 404, body: { error: "Instrument not found" } };

    if (existing.holat === HOLAT_HISOBDAN_CHIQARILGAN) {
      return { status: 409, body: { error: "Asbob hisobdan chiqarilgan. Tahrirlashdan oldin uni qayta tiklang." } };
    }

    const yangiNomi = parsed.data.nomi ?? existing.nomi;
    const yangiRaqam = parsed.data.zavodRaqami ?? existing.zavodRaqami;
    if (yangiNomi !== existing.nomi || yangiRaqam !== existing.zavodRaqami) {
      await takrorQulfi(tx);
      const dup = await findDuplicate(yangiNomi, yangiRaqam, tx);
      if (dup && dup.id !== existing.id) {
        return { status: 409, body: { error: `Bu nom va zavod raqamli boshqa asbob bor (ID ${dup.id}).` } };
      }
    }

    // Eski nomli asbobni boshqa maydonlari uchun saqlash mumkin; sex faqat ro'yxatdagisiga o'zgaradi.
    if (parsed.data.sex !== undefined && parsed.data.sex !== existing.sex && !isRasmiySex(parsed.data.sex)) {
      return { status: 400, body: { error: SEX_XATO } };
    }

    const karta = kartaMaydonlari(parsed.data);
    if ("error" in karta) return { status: 400, body: { error: karta.error } };
    if (parsed.data.keyingiQiyoslov !== undefined && !isYmd(parsed.data.keyingiQiyoslov)) {
      return { status: 400, body: { error: "Keyingi qiyoslov sanasi YYYY-MM-DD formatida bo'lishi kerak." } };
    }
    const oxirgi = karta.values.oxirgiQiyoslov !== undefined ? karta.values.oxirgiQiyoslov : existing.oxirgiQiyoslov;
    const keyingi = parsed.data.keyingiQiyoslov ?? existing.keyingiQiyoslov;
    if (oxirgi && oxirgi >= keyingi) {
      return { status: 400, body: { error: "Keyingi qiyoslov sanasi oxirgi qiyoslash sanasidan keyin bo'lishi kerak." } };
    }

    const updateData: Partial<typeof instrumentsTable.$inferInsert> = { ...karta.values };
    if (parsed.data.holat !== undefined) updateData.holat = parsed.data.holat;
    if (parsed.data.nomi !== undefined) updateData.nomi = parsed.data.nomi;
    if (parsed.data.zavodRaqami !== undefined) updateData.zavodRaqami = parsed.data.zavodRaqami;
    if (parsed.data.keyingiQiyoslov !== undefined) updateData.keyingiQiyoslov = parsed.data.keyingiQiyoslov;
    if (parsed.data.sex !== undefined) updateData.sex = parsed.data.sex;
    if (parsed.data.izoh !== undefined) updateData.izoh = parsed.data.izoh;

    const changedBy = getUser(res)?.username ?? null;
    if (
      parsed.data.keyingiQiyoslov !== undefined &&
      parsed.data.keyingiQiyoslov !== existing.keyingiQiyoslov
    ) {
      await tx.insert(calibrationHistoryTable).values({
        instrumentId: params.data.id,
        eskiSana: existing.keyingiQiyoslov,
        yangiSana: parsed.data.keyingiQiyoslov,
        izoh: karta.values.guvohnomaRaqami ? `Guvohnoma: ${karta.values.guvohnomaRaqami}` : null,
        changedBy,
      });
    }

    if (parsed.data.holat !== undefined && parsed.data.holat !== existing.holat) {
      await tx.insert(calibrationHistoryTable).values({
        instrumentId: params.data.id,
        eskiSana: keyingi,
        yangiSana: keyingi,
        izoh: `Holat: ${HOLAT_NOMI[existing.holat] ?? existing.holat} → ${HOLAT_NOMI[parsed.data.holat]}`,
        changedBy,
      });
    }

    const [row] = await tx
      .update(instrumentsTable)
      .set(updateData)
      .where(eq(instrumentsTable.id, params.data.id))
      .returning();

    return { status: 200, body: formatInstrument(row) };
  });

  res.status(natija.status).json(natija.body);
});

// O'chirish o'rniga hisobdan chiqarish: asbob ro'yxatlardan yo'qoladi, tarixi saqlanadi.
router.delete("/instruments/:id", async (req, res): Promise<void> => {
  const params = DeleteInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db.select().from(instrumentsTable).where(eq(instrumentsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }
  if (existing.holat === HOLAT_HISOBDAN_CHIQARILGAN) {
    res.sendStatus(204);
    return;
  }

  await db.transaction(async (tx) => {
    await tx
      .update(instrumentsTable)
      .set({ holat: HOLAT_HISOBDAN_CHIQARILGAN, hisobdanChiqarilganAt: new Date() })
      .where(eq(instrumentsTable.id, existing.id));
    await tx.insert(calibrationHistoryTable).values({
      instrumentId: existing.id,
      eskiSana: existing.keyingiQiyoslov,
      yangiSana: existing.keyingiQiyoslov,
      izoh: "Hisobdan chiqarildi",
      changedBy: getUser(res)?.username ?? null,
    });
  });

  res.sendStatus(204);
});

// Hisobdan chiqarilgan asbobni qayta tiklash.
router.post("/instruments/:id/restore", async (req, res): Promise<void> => {
  const params = GetInstrumentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [existing] = await db.select().from(instrumentsTable).where(eq(instrumentsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Instrument not found" });
    return;
  }
  if (existing.holat !== HOLAT_HISOBDAN_CHIQARILGAN) {
    res.json(formatInstrument(existing));
    return;
  }
  const row = await db.transaction(async (tx) => {
    const [r] = await tx
      .update(instrumentsTable)
      .set({ holat: HOLAT_ISHLATILMOQDA, hisobdanChiqarilganAt: null })
      .where(eq(instrumentsTable.id, existing.id))
      .returning();
    await tx.insert(calibrationHistoryTable).values({
      instrumentId: existing.id,
      eskiSana: existing.keyingiQiyoslov,
      yangiSana: existing.keyingiQiyoslov,
      izoh: "Qayta tiklandi",
      changedBy: getUser(res)?.username ?? null,
    });
    return r;
  });
  res.json(formatInstrument(row));
});

export default router;
