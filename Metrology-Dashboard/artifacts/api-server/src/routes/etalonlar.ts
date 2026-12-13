import { Router, type IRouter } from "express";
import { and, asc, desc, eq, inArray, ne, sql, type SQL } from "drizzle-orm";
import {
  db,
  etalonlarTable,
  etalonQiyoslashlariTable,
  qiyoslashEtalonlariTable,
  calibrationHistoryTable,
  instrumentsTable,
  ETALON_NATIJALARI,
  HOLAT_HISOBDAN_CHIQARILGAN,
  HOLAT_ISHLATILMOQDA,
  TANLANADIGAN_HOLATLAR,
  type Etalon,
  type EtalonNatija,
} from "@workspace/db";
import { getUser } from "../lib/auth";
import { addMonths, computeStatus, DUE_SOON_DAYS, todayInTz } from "../lib/status";
import { addDays, kichik, likeNaqsh } from "../lib/instrument-query";
import { ETALON_ID_USTUNI, etalonniYangila, etalonStatusi, QIYOSLASH_SANASI_USTUNI, yaroqliEdiSql } from "../lib/etalon";
import type { Tx } from "../lib/takror";

// Etalonlar registri va ishchi asbobni etalon(lar) bilan qiyoslashni qayd etish.
// Bu router umumiy "kirgan foydalanuvchi + yozish faqat adminga" qoidasidan keyin
// ulanadi: hamma ko'radi, faqat bo'lim xodimi o'zgartiradi.
const router: IRouter = Router();

const MAX_MATN = 200;
const MAX_IZOH = 1000;
const MAX_ETALON = 10;
// Yaroqsiz etalon bilan saqlashda sabab: "ok" kabi bo'sh gaplar o'tmasin.
const MIN_SABAB = 10;
// Etalon takrorini tekshirish qulfi (asboblarnikidan boshqa raqam).
const ETALON_QULF = 724302;

type Xato = { error: string };
const xato = (error: string): Xato => ({ error });

function isYmd(str: unknown): str is string {
  if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Matn maydoni: undefined — yuborilmagan, null — tozalash.
function matn(v: unknown, nomi: string, max = MAX_MATN): string | null | undefined | Xato {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") return xato(`${nomi} matn bo'lishi kerak.`);
  const t = v.trim();
  if (t.length > max) return xato(`${nomi} juda uzun (${max} belgidan oshmasin).`);
  return t || null;
}

function xatomi(v: unknown): v is Xato {
  return typeof v === "object" && v !== null && "error" in v;
}

const KARTA_MATNLARI = [
  ["nomi", "Nomi"],
  ["zavodRaqami", "Zavod raqami"],
  ["turi", "Turi"],
  ["kattalik", "O'lchanadigan kattalik"],
  ["diapazon", "Diapazon"],
  ["aniqlik", "Aniqlik"],
  ["inventarRaqami", "Inventar raqami"],
  ["reestrRaqami", "Davlat reestri raqami"],
  ["joylashuv", "Saqlash joyi"],
  ["masul", "Mas'ul shaxs"],
] as const;

type KartaQiymat = Partial<Pick<Etalon, (typeof KARTA_MATNLARI)[number][0] | "mpiOy" | "izoh" | "holat">>;

// Etalon kartasining maydonlari (qiyoslash maydonlaridan tashqari).
function kartani(body: Record<string, unknown>, yangi: boolean): KartaQiymat | Xato {
  const v: KartaQiymat = {};
  for (const [k, nomi] of KARTA_MATNLARI) {
    const r = matn(body[k], nomi);
    if (xatomi(r)) return r;
    if (r === undefined) continue;
    if ((k === "nomi" || k === "zavodRaqami") && !r) return xato(`${nomi} kiritilishi shart.`);
    (v as Record<string, string | null>)[k] = r;
  }
  if (yangi && (!v.nomi || !v.zavodRaqami)) return xato("Etalon nomi va zavod raqami kiritilishi shart.");
  const izoh = matn(body.izoh, "Izoh", MAX_IZOH);
  if (xatomi(izoh)) return izoh;
  if (izoh !== undefined) v.izoh = izoh;
  if (body.mpiOy !== undefined) {
    const m = body.mpiOy;
    if (m !== null && (typeof m !== "number" || !Number.isInteger(m) || m < 1 || m > 240)) {
      return xato("Qiyoslashlararo interval 1 dan 240 oygacha butun son bo'lishi kerak.");
    }
    v.mpiOy = m as number | null;
  }
  if (body.holat !== undefined) {
    if (!(TANLANADIGAN_HOLATLAR as readonly string[]).includes(body.holat as string)) return xato("Noto'g'ri holat.");
    v.holat = body.holat as string;
  }
  return v;
}

type QiyoslashKirish = {
  sana: string;
  natija: EtalonNatija;
  amalQilishMuddati: string | null;
  guvohnomaRaqami: string | null;
  tashkilot: string | null;
  izoh: string | null;
};

// Etalon qiyoslash yozuvi. Yaroqli natijada amal qilish muddati shart
// (berilmasa va MPI bo'lsa, sana + MPI oy).
function qiyoslashni(body: Record<string, unknown>, mpiOy: number | null | undefined): QiyoslashKirish | Xato {
  const sana = body.sana;
  if (!isYmd(sana)) return xato("Qiyoslash sanasi YYYY-MM-DD formatida bo'lishi kerak.");
  if (sana > todayInTz()) return xato("Qiyoslash sanasi kelajakda bo'lishi mumkin emas.");
  const natija = (body.natija ?? "yaroqli") as EtalonNatija;
  if (!ETALON_NATIJALARI.includes(natija)) return xato("Natija \"yaroqli\" yoki \"yaroqsiz\" bo'lishi kerak.");
  let muddat: string | null = null;
  if (natija === "yaroqli") {
    const m = body.amalQilishMuddati;
    if (m === undefined || m === null || m === "") {
      if (!mpiOy) return xato("Amal qilish muddatini kiriting (yoki etalon kartasida MPI ni ko'rsating).");
      muddat = addMonths(sana, mpiOy);
    } else if (!isYmd(m)) {
      return xato("Amal qilish muddati YYYY-MM-DD formatida bo'lishi kerak.");
    } else {
      muddat = m;
    }
    if (muddat <= sana) return xato("Amal qilish muddati qiyoslash sanasidan keyin bo'lishi kerak.");
  }
  const guvohnomaRaqami = matn(body.guvohnomaRaqami, "Guvohnoma raqami");
  if (xatomi(guvohnomaRaqami)) return guvohnomaRaqami;
  const tashkilot = matn(body.tashkilot, "Qiyoslagan tashkilot");
  if (xatomi(tashkilot)) return tashkilot;
  const izoh = matn(body.izoh, "Izoh", MAX_IZOH);
  if (xatomi(izoh)) return izoh;
  return {
    sana,
    natija,
    amalQilishMuddati: muddat,
    guvohnomaRaqami: guvohnomaRaqami ?? null,
    tashkilot: tashkilot ?? null,
    izoh: izoh ?? null,
  };
}

function idOl(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : null;
}

function formatEtalon(e: Etalon, foydalanishSoni?: number) {
  const { status, qolganKun } = etalonStatusi(e);
  return {
    id: e.id,
    nomi: e.nomi,
    zavodRaqami: e.zavodRaqami,
    turi: e.turi,
    kattalik: e.kattalik,
    diapazon: e.diapazon,
    aniqlik: e.aniqlik,
    inventarRaqami: e.inventarRaqami,
    reestrRaqami: e.reestrRaqami,
    joylashuv: e.joylashuv,
    masul: e.masul,
    mpiOy: e.mpiOy,
    oxirgiQiyoslov: e.oxirgiQiyoslov,
    keyingiQiyoslov: e.keyingiQiyoslov,
    guvohnomaRaqami: e.guvohnomaRaqami,
    tashkilot: e.tashkilot,
    oxirgiNatija: e.oxirgiNatija,
    holat: e.holat,
    hisobdanChiqarilganAt: e.hisobdanChiqarilganAt?.toISOString() ?? null,
    izoh: e.izoh,
    status,
    qolganKun,
    ...(foydalanishSoni !== undefined ? { foydalanishSoni } : {}),
    createdAt: e.createdAt.toISOString(),
  };
}

async function etalonTakrori(tx: Tx, nomi: string, zavodRaqami: string, boshqaId?: number) {
  await tx.execute(sql`select pg_advisory_xact_lock(${ETALON_QULF})`);
  const shartlar: SQL[] = [
    sql`${kichik(sql`trim(${etalonlarTable.nomi})`)} = ${nomi.trim().toLowerCase()}`,
    sql`${kichik(sql`trim(${etalonlarTable.zavodRaqami})`)} = ${zavodRaqami.trim().toLowerCase()}`,
  ];
  if (boshqaId) shartlar.push(ne(etalonlarTable.id, boshqaId));
  const [r] = await tx
    .select({ id: etalonlarTable.id, holat: etalonlarTable.holat })
    .from(etalonlarTable)
    .where(and(...shartlar))
    .limit(1);
  return r ?? null;
}

const foydalanishSoniSql = sql<number>`(select count(*)::int from ${qiyoslashEtalonlariTable} where ${qiyoslashEtalonlariTable.etalonId} = ${etalonlarTable.id})`;

// ---------- Etalonlar ro'yxati ----------

// ?arxiv=1 — hisobdan chiqarilganlar; ?search= — nom, zavod raqami, kattalik, guvohnoma;
// ?sana=YYYY-MM-DD — har bir etalon shu kuni yaroqli bo'lganmi (qiyoslash formasidagi tanlov uchun).
router.get("/etalonlar", async (req, res): Promise<void> => {
  const arxiv = req.query.arxiv === "1";
  const shartlar: SQL[] = [
    arxiv ? eq(etalonlarTable.holat, HOLAT_HISOBDAN_CHIQARILGAN) : ne(etalonlarTable.holat, HOLAT_HISOBDAN_CHIQARILGAN),
  ];
  const s = typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (s) {
    const n = likeNaqsh(s);
    const t = etalonlarTable;
    shartlar.push(sql`(
      ${kichik(t.nomi)} like ${n} escape '\\'
      or ${kichik(t.zavodRaqami)} like ${n} escape '\\'
      or ${kichik(sql`coalesce(${t.kattalik}, '')`)} like ${n} escape '\\'
      or ${kichik(sql`coalesce(${t.turi}, '')`)} like ${n} escape '\\'
      or ${kichik(sql`coalesce(${t.guvohnomaRaqami}, '')`)} like ${n} escape '\\'
    )`);
  }
  const sanaQ = req.query.sana;
  if (sanaQ !== undefined && !isYmd(sanaQ)) {
    res.status(400).json(xato("sana YYYY-MM-DD formatida bo'lishi kerak."));
    return;
  }
  const rows = await db
    .select({
      e: etalonlarTable,
      soni: foydalanishSoniSql,
      ...(isYmd(sanaQ) ? { yaroqliEdi: yaroqliEdiSql(ETALON_ID_USTUNI, sanaQ) } : {}),
    })
    .from(etalonlarTable)
    .where(and(...shartlar))
    .orderBy(asc(etalonlarTable.nomi), asc(etalonlarTable.id))
    .limit(1000);
  res.json(
    rows.map((r) => ({
      ...formatEtalon(r.e, r.soni),
      ...("yaroqliEdi" in r ? { yaroqliEdi: Boolean(r.yaroqliEdi) } : {}),
    })),
  );
});

// Menyu belgisi va ro'yxat sahifasidagi sonlar.
router.get("/etalonlar/summary", async (_req, res): Promise<void> => {
  const bugun = todayInTz();
  const chegara = addDays(bugun, DUE_SOON_DAYS);
  const k = etalonlarTable.keyingiQiyoslov;
  const ishda = sql`${etalonlarTable.holat} <> 'konservatsiyada'`;
  const yaroqli = sql`${etalonlarTable.oxirgiNatija} = 'yaroqli'`;
  const [r] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`(count(*) filter (where ${ishda} and ${yaroqli} and ${k} > ${chegara}::date))::int`,
      dueSoon: sql<number>`(count(*) filter (where ${ishda} and ${yaroqli} and ${k} >= ${bugun}::date and ${k} <= ${chegara}::date))::int`,
      overdue: sql<number>`(count(*) filter (where ${ishda} and ${yaroqli} and ${k} < ${bugun}::date))::int`,
      yaroqsiz: sql<number>`(count(*) filter (where ${ishda} and not ${yaroqli}))::int`,
      konservatsiya: sql<number>`(count(*) filter (where not ${ishda}))::int`,
    })
    .from(etalonlarTable)
    .where(ne(etalonlarTable.holat, HOLAT_HISOBDAN_CHIQARILGAN));
  res.json(r);
});

// Yangi etalon: karta + birinchi (eng so'nggi) qiyoslash yozuvi.
router.post("/etalonlar", async (req, res): Promise<void> => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const karta = kartani(body, true);
  if (xatomi(karta)) {
    res.status(400).json(karta);
    return;
  }
  const q = qiyoslashni(body, karta.mpiOy);
  if (xatomi(q)) {
    res.status(400).json(q);
    return;
  }
  if (q.natija !== "yaroqli") {
    res.status(400).json(xato("Yangi etalon yaroqli qiyoslash natijasi bilan qo'shiladi."));
    return;
  }
  const changedBy = getUser(res)?.username ?? null;
  const natija = await db.transaction(async (tx) => {
    const dup = await etalonTakrori(tx, karta.nomi!, karta.zavodRaqami!);
    if (dup) return { dup, row: null };
    const [row] = await tx
      .insert(etalonlarTable)
      .values({
        ...karta,
        nomi: karta.nomi!,
        zavodRaqami: karta.zavodRaqami!,
        holat: karta.holat ?? HOLAT_ISHLATILMOQDA,
        keyingiQiyoslov: q.amalQilishMuddati!,
      })
      .returning();
    await tx.insert(etalonQiyoslashlariTable).values({ etalonId: row.id, ...q, changedBy });
    await etalonniYangila(tx, row.id);
    const [yangi] = await tx.select().from(etalonlarTable).where(eq(etalonlarTable.id, row.id));
    return { dup: null, row: yangi };
  });
  if (natija.dup) {
    res.status(409).json(
      xato(
        natija.dup.holat === HOLAT_HISOBDAN_CHIQARILGAN
          ? `Bu nom va zavod raqamli etalon hisobdan chiqarilganlar ro'yxatida bor (ID ${natija.dup.id}). Uni qayta tiklang.`
          : `Bu nom va zavod raqamli etalon allaqachon bor (ID ${natija.dup.id}).`,
      ),
    );
    return;
  }
  res.status(201).json(formatEtalon(natija.row!, 0));
});

// Qiyoslash kuni yaroqli bo'lmagan etalon bilan, sabab yozilib saqlangan
// qiyoslashlar ro'yxati (tekshiruv uchun). Eng yangisi birinchi.
router.get("/etalonlar/ogohlantirishli", async (_req, res): Promise<void> => {
  const h = calibrationHistoryTable;
  const rows = await db
    .select({
      historyId: h.id,
      instrumentId: instrumentsTable.id,
      nomi: instrumentsTable.nomi,
      zavodRaqami: instrumentsTable.zavodRaqami,
      sex: instrumentsTable.sex,
      qiyoslashSanasi: h.qiyoslashSanasi,
      ogohlantirishSababi: h.ogohlantirishSababi,
      changedBy: h.changedBy,
      etalonlar: sql<string>`(select string_agg(${etalonlarTable.nomi} || ' (' || ${etalonlarTable.zavodRaqami} || ')', ', ' order by ${etalonlarTable.nomi})
        from ${qiyoslashEtalonlariTable} join ${etalonlarTable} on ${etalonlarTable.id} = ${qiyoslashEtalonlariTable.etalonId}
        where ${qiyoslashEtalonlariTable.historyId} = ${h.id})`,
    })
    .from(h)
    .innerJoin(instrumentsTable, eq(instrumentsTable.id, h.instrumentId))
    .where(sql`${h.ogohlantirishSababi} is not null`)
    .orderBy(desc(h.qiyoslashSanasi), desc(h.id))
    .limit(1000);
  res.json(rows.map((r) => ({ ...r, etalonlar: r.etalonlar ?? "" })));
});

router.get("/etalonlar/:id", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const [r] = await db
    .select({ e: etalonlarTable, soni: foydalanishSoniSql })
    .from(etalonlarTable)
    .where(eq(etalonlarTable.id, id));
  if (!r) {
    res.status(404).json(xato("Etalon topilmadi"));
    return;
  }
  res.json(formatEtalon(r.e, r.soni));
});

router.patch("/etalonlar/:id", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const karta = kartani((req.body ?? {}) as Record<string, unknown>, false);
  if (xatomi(karta)) {
    res.status(400).json(karta);
    return;
  }
  const natija = await db.transaction(async (tx): Promise<{ status: number; body: unknown }> => {
    const [mavjud] = await tx.select().from(etalonlarTable).where(eq(etalonlarTable.id, id)).for("update");
    if (!mavjud) return { status: 404, body: xato("Etalon topilmadi") };
    if (mavjud.holat === HOLAT_HISOBDAN_CHIQARILGAN) {
      return { status: 409, body: xato("Etalon hisobdan chiqarilgan. Tahrirlashdan oldin uni qayta tiklang.") };
    }
    const nomi = karta.nomi ?? mavjud.nomi;
    const raqam = karta.zavodRaqami ?? mavjud.zavodRaqami;
    if (nomi !== mavjud.nomi || raqam !== mavjud.zavodRaqami) {
      const dup = await etalonTakrori(tx, nomi, raqam, id);
      if (dup) return { status: 409, body: xato(`Bu nom va zavod raqamli boshqa etalon bor (ID ${dup.id}).`) };
    }
    if (Object.keys(karta).length === 0) return { status: 200, body: formatEtalon(mavjud) };
    const [row] = await tx.update(etalonlarTable).set(karta).where(eq(etalonlarTable.id, id)).returning();
    return { status: 200, body: formatEtalon(row) };
  });
  res.status(natija.status).json(natija.body);
});

// O'chirish o'rniga hisobdan chiqarish: etalon bilan qilingan qiyoslashlar izi saqlanadi.
router.delete("/etalonlar/:id", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const r = await db
    .update(etalonlarTable)
    .set({ holat: HOLAT_HISOBDAN_CHIQARILGAN, hisobdanChiqarilganAt: new Date() })
    .where(and(eq(etalonlarTable.id, id), ne(etalonlarTable.holat, HOLAT_HISOBDAN_CHIQARILGAN)))
    .returning({ id: etalonlarTable.id });
  if (r.length === 0) {
    const [bor] = await db.select({ id: etalonlarTable.id }).from(etalonlarTable).where(eq(etalonlarTable.id, id));
    if (!bor) {
      res.status(404).json(xato("Etalon topilmadi"));
      return;
    }
  }
  res.sendStatus(204);
});

router.post("/etalonlar/:id/restore", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const [mavjud] = await db.select().from(etalonlarTable).where(eq(etalonlarTable.id, id));
  if (!mavjud) {
    res.status(404).json(xato("Etalon topilmadi"));
    return;
  }
  if (mavjud.holat !== HOLAT_HISOBDAN_CHIQARILGAN) {
    res.json(formatEtalon(mavjud));
    return;
  }
  const [row] = await db
    .update(etalonlarTable)
    .set({ holat: HOLAT_ISHLATILMOQDA, hisobdanChiqarilganAt: null })
    .where(eq(etalonlarTable.id, id))
    .returning();
  res.json(formatEtalon(row));
});

// ---------- Etalonning o'z qiyoslash yozuvlari ----------

router.get("/etalonlar/:id/qiyoslashlar", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const rows = await db
    .select()
    .from(etalonQiyoslashlariTable)
    .where(eq(etalonQiyoslashlariTable.etalonId, id))
    .orderBy(desc(etalonQiyoslashlariTable.sana), desc(etalonQiyoslashlariTable.id));
  res.json(rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })));
});

// Yangi qiyoslash natijasi. Yaroqsiz bo'lsa, javobda shu etalon bilan oxirgi
// yaroqli qiyoslashidan beri qiyoslangan asboblar soni qaytadi: ularni qayta
// ko'rib chiqish kerak bo'lishi mumkin (ISO/IEC 17025:2017, 6.4.9 va 7.10).
router.post("/etalonlar/:id/qiyoslashlar", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const changedBy = getUser(res)?.username ?? null;
  const natija = await db.transaction(async (tx): Promise<{ status: number; body: unknown }> => {
    const [mavjud] = await tx.select().from(etalonlarTable).where(eq(etalonlarTable.id, id)).for("update");
    if (!mavjud) return { status: 404, body: xato("Etalon topilmadi") };
    if (mavjud.holat === HOLAT_HISOBDAN_CHIQARILGAN) {
      return { status: 409, body: xato("Etalon hisobdan chiqarilgan. Avval uni qayta tiklang.") };
    }
    const q = qiyoslashni((req.body ?? {}) as Record<string, unknown>, mavjud.mpiOy);
    if (xatomi(q)) return { status: 400, body: q };
    const [yozuv] = await tx.insert(etalonQiyoslashlariTable).values({ etalonId: id, ...q, changedBy }).returning();
    await etalonniYangila(tx, id);
    const [row] = await tx.select().from(etalonlarTable).where(eq(etalonlarTable.id, id));
    return { status: 201, body: { etalon: formatEtalon(row), yozuv: { ...yozuv, createdAt: yozuv.createdAt.toISOString() } } };
  });
  res.status(natija.status).json(natija.body);
});

// Xato kiritilgan yozuvni o'chirish. Oxirgi qolgan yozuvni o'chirib bo'lmaydi.
router.delete("/etalonlar/:id/qiyoslashlar/:qid", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  const qid = idOl(req.params.qid);
  if (!id || !qid) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const natija = await db.transaction(async (tx): Promise<{ status: number; body?: unknown }> => {
    const [mavjud] = await tx.select().from(etalonlarTable).where(eq(etalonlarTable.id, id)).for("update");
    if (!mavjud) return { status: 404, body: xato("Etalon topilmadi") };
    const yozuvlar = await tx
      .select({ id: etalonQiyoslashlariTable.id })
      .from(etalonQiyoslashlariTable)
      .where(eq(etalonQiyoslashlariTable.etalonId, id));
    if (!yozuvlar.some((y) => y.id === qid)) return { status: 404, body: xato("Yozuv topilmadi") };
    if (yozuvlar.length === 1) return { status: 409, body: xato("Etalonning yagona qiyoslash yozuvini o'chirib bo'lmaydi.") };
    await tx.delete(etalonQiyoslashlariTable).where(eq(etalonQiyoslashlariTable.id, qid));
    await etalonniYangila(tx, id);
    return { status: 204 };
  });
  if (natija.status === 204) res.sendStatus(204);
  else res.status(natija.status).json(natija.body);
});

// Kuzatuvchanlik (traceability): shu etalon bilan qiyoslangan ishchi asboblar.
// "shubhaliDan": oxirgi natija yaroqsiz bo'lsa, undan oldingi yaroqli qiyoslash sanasi.
// Shu sanadan beri qilingan qiyoslashlar qayta ko'rib chiqilishi kerak.
router.get("/etalonlar/:id/foydalanish", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const [etalon] = await db.select().from(etalonlarTable).where(eq(etalonlarTable.id, id));
  if (!etalon) {
    res.status(404).json(xato("Etalon topilmadi"));
    return;
  }
  const h = calibrationHistoryTable;
  const rows = await db
    .select({
      historyId: h.id,
      instrumentId: instrumentsTable.id,
      nomi: instrumentsTable.nomi,
      zavodRaqami: instrumentsTable.zavodRaqami,
      sex: instrumentsTable.sex,
      holat: instrumentsTable.holat,
      qiyoslashSanasi: h.qiyoslashSanasi,
      changedBy: h.changedBy,
      ogohlantirishSababi: h.ogohlantirishSababi,
      yaroqliEdi: yaroqliEdiSql(id, QIYOSLASH_SANASI_USTUNI),
    })
    .from(qiyoslashEtalonlariTable)
    .innerJoin(h, eq(h.id, qiyoslashEtalonlariTable.historyId))
    .innerJoin(instrumentsTable, eq(instrumentsTable.id, h.instrumentId))
    .where(eq(qiyoslashEtalonlariTable.etalonId, id))
    .orderBy(desc(h.qiyoslashSanasi), desc(h.id))
    .limit(2000);

  let shubhaliDan: string | null = null;
  if (etalon.oxirgiNatija === "yaroqsiz") {
    const [oldingi] = await db
      .select({ sana: etalonQiyoslashlariTable.sana })
      .from(etalonQiyoslashlariTable)
      .where(
        and(
          eq(etalonQiyoslashlariTable.etalonId, id),
          eq(etalonQiyoslashlariTable.natija, "yaroqli"),
          sql`${etalonQiyoslashlariTable.sana} <= ${etalon.oxirgiQiyoslov}::date`,
        ),
      )
      .orderBy(desc(etalonQiyoslashlariTable.sana), desc(etalonQiyoslashlariTable.id))
      .limit(1);
    shubhaliDan = oldingi?.sana ?? null;
  }
  res.json({
    shubhaliDan,
    items: rows.map((r) => ({ ...r, yaroqliEdi: Boolean(r.yaroqliEdi) })),
  });
});

// ---------- Ishchi asbobni qiyoslashni qayd etish ----------

// Asbob qiyoslandi: oxirgi va keyingi sana, guvohnoma yangilanadi, tarixga yozuv
// qo'shiladi va ishlatilgan etalonlar bog'lanadi. Qiyoslash kuni yaroqsiz bo'lgan
// etalon tanlansa, 409 qaytadi va ro'yxati beriladi; foydalanuvchi buni ko'rib,
// "ogohlantirishniTasdiqlash": true bilan qayta yuborsagina saqlanadi (masalan,
// eski qog'oz yozuvlarni kiritishda). Bunday yozuv etalon va asbob sahifasida qizil belgilanadi.
router.post("/instruments/:id/qiyoslash", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  const sana = body.sana;
  if (!isYmd(sana)) {
    res.status(400).json(xato("Qiyoslash sanasi YYYY-MM-DD formatida bo'lishi kerak."));
    return;
  }
  if (sana > todayInTz()) {
    res.status(400).json(xato("Qiyoslash sanasi kelajakda bo'lishi mumkin emas."));
    return;
  }
  if (body.keyingiQiyoslov !== undefined && body.keyingiQiyoslov !== null && body.keyingiQiyoslov !== "" && !isYmd(body.keyingiQiyoslov)) {
    res.status(400).json(xato("Keyingi qiyoslov sanasi YYYY-MM-DD formatida bo'lishi kerak."));
    return;
  }
  const guvohnomaX = matn(body.guvohnomaRaqami, "Guvohnoma raqami");
  const tashkilotX = matn(body.tashkilot, "Qiyoslagan tashkilot");
  const izohX = matn(body.izoh, "Izoh", MAX_IZOH);
  const sababX = matn(body.ogohlantirishSababi, "Sabab", MAX_IZOH);
  for (const v of [guvohnomaX, tashkilotX, izohX, sababX]) {
    if (xatomi(v)) {
      res.status(400).json(v);
      return;
    }
  }
  const guvohnoma = guvohnomaX as string | null | undefined;
  const tashkilot = tashkilotX as string | null | undefined;
  const izoh = izohX as string | null | undefined;
  const sabab = (sababX as string | null | undefined) ?? null;
  const xomIdlar = body.etalonIds ?? [];
  if (!Array.isArray(xomIdlar)) {
    res.status(400).json(xato("etalonIds ro'yxat bo'lishi kerak."));
    return;
  }
  const etalonIds = [...new Set(xomIdlar.map(idOl))];
  if (etalonIds.some((x) => x === null)) {
    res.status(400).json(xato("Etalon ID noto'g'ri."));
    return;
  }
  if (etalonIds.length > MAX_ETALON) {
    res.status(400).json(xato(`Bitta qiyoslashda ${MAX_ETALON} tadan ortiq etalon tanlab bo'lmaydi.`));
    return;
  }
  const tasdiq = body.ogohlantirishniTasdiqlash === true;
  const changedBy = getUser(res)?.username ?? null;

  const natija = await db.transaction(async (tx): Promise<{ status: number; body: unknown }> => {
    const [asbob] = await tx.select().from(instrumentsTable).where(eq(instrumentsTable.id, id)).for("update");
    if (!asbob) return { status: 404, body: xato("Instrument not found") };
    if (asbob.holat === HOLAT_HISOBDAN_CHIQARILGAN) {
      return { status: 409, body: xato("Asbob hisobdan chiqarilgan. Avval uni qayta tiklang.") };
    }
    if (asbob.oxirgiQiyoslov && sana < asbob.oxirgiQiyoslov) {
      return {
        status: 400,
        body: xato(`Bu asbobning oxirgi qiyoslashi ${asbob.oxirgiQiyoslov} kuni qayd etilgan. Undan oldingi sanani kiritib bo'lmaydi.`),
      };
    }
    let keyingi: string;
    if (isYmd(body.keyingiQiyoslov)) keyingi = body.keyingiQiyoslov;
    else if (asbob.mpiOy) keyingi = addMonths(sana, asbob.mpiOy);
    else return { status: 400, body: xato("Keyingi qiyoslov sanasini kiriting (yoki asbob kartasida MPI ni ko'rsating).") };
    if (keyingi <= sana) return { status: 400, body: xato("Keyingi qiyoslov sanasi qiyoslash sanasidan keyin bo'lishi kerak.") };

    const idlar = etalonIds as number[];
    const etalonlar = idlar.length
      ? await tx
          .select({ e: etalonlarTable, yaroqliEdi: yaroqliEdiSql(ETALON_ID_USTUNI, sana) })
          .from(etalonlarTable)
          .where(inArray(etalonlarTable.id, idlar))
      : [];
    if (etalonlar.length !== idlar.length) return { status: 400, body: xato("Tanlangan etalonlardan biri topilmadi.") };
    const arxivda = etalonlar.find((r) => r.e.holat === HOLAT_HISOBDAN_CHIQARILGAN);
    if (arxivda) return { status: 400, body: xato(`"${arxivda.e.nomi}" etaloni hisobdan chiqarilgan, uni tanlab bo'lmaydi.`) };
    const ogohlantirishlar = etalonlar
      .filter((r) => !r.yaroqliEdi)
      .map((r) => ({ etalonId: r.e.id, nomi: r.e.nomi, zavodRaqami: r.e.zavodRaqami }));
    if (ogohlantirishlar.length > 0 && !tasdiq) {
      return {
        status: 409,
        body: {
          error: "Tanlangan etalonlardan biri qiyoslash kuni yaroqli bo'lmagan (muddati o'tgan yoki yaroqsiz deb topilgan).",
          ogohlantirishlar,
        },
      };
    }
    // Tasdiqlangan bo'lsa ham sabab majburiy: u yozuv bilan saqlanadi va
    // tekshiruvda (audit) ko'rsatiladi (ISO/IEC 17025:2017, 7.5 va 7.10).
    if (ogohlantirishlar.length > 0 && (!sabab || sabab.length < MIN_SABAB)) {
      return {
        status: 400,
        body: xato(`Yaroqsiz etalon bilan saqlash sababini yozing (kamida ${MIN_SABAB} belgi).`),
      };
    }

    const izohQismlari = [`Qiyoslandi: ${sana}`];
    if (guvohnoma) izohQismlari.push(`Guvohnoma: ${guvohnoma}`);
    if (izoh) izohQismlari.push(izoh);
    const [tarix] = await tx
      .insert(calibrationHistoryTable)
      .values({
        instrumentId: id,
        eskiSana: asbob.keyingiQiyoslov,
        yangiSana: keyingi,
        qiyoslashSanasi: sana,
        ogohlantirishSababi: ogohlantirishlar.length > 0 ? sabab : null,
        izoh: izohQismlari.join(". "),
        changedBy,
      })
      .returning();
    if (idlar.length) {
      await tx.insert(qiyoslashEtalonlariTable).values(idlar.map((etalonId) => ({ historyId: tarix.id, etalonId })));
    }
    const yangilash: Partial<typeof instrumentsTable.$inferInsert> = { oxirgiQiyoslov: sana, keyingiQiyoslov: keyingi };
    if (guvohnoma !== undefined) yangilash.guvohnomaRaqami = guvohnoma;
    if (tashkilot !== undefined) yangilash.tashkilot = tashkilot;
    const [yangi] = await tx.update(instrumentsTable).set(yangilash).where(eq(instrumentsTable.id, id)).returning();
    const holat = computeStatus(yangi.keyingiQiyoslov, yangi.holat);
    return {
      status: 201,
      body: {
        instrumentId: yangi.id,
        keyingiQiyoslov: yangi.keyingiQiyoslov,
        oxirgiQiyoslov: yangi.oxirgiQiyoslov,
        status: holat.status,
        historyId: tarix.id,
        ogohlantirishlar,
        ogohlantirishSababi: tarix.ogohlantirishSababi,
      },
    };
  });
  res.status(natija.status).json(natija.body);
});

// Asbob tarixidagi har bir qiyoslashda ishlatilgan etalonlar.
router.get("/instruments/:id/etalonlar", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    res.status(400).json(xato("Noto'g'ri ID"));
    return;
  }
  const h = calibrationHistoryTable;
  const rows = await db
    .select({
      historyId: h.id,
      etalonId: etalonlarTable.id,
      nomi: etalonlarTable.nomi,
      zavodRaqami: etalonlarTable.zavodRaqami,
      ogohlantirishSababi: h.ogohlantirishSababi,
      yaroqliEdi: yaroqliEdiSql(ETALON_ID_USTUNI, QIYOSLASH_SANASI_USTUNI),
    })
    .from(qiyoslashEtalonlariTable)
    .innerJoin(h, eq(h.id, qiyoslashEtalonlariTable.historyId))
    .innerJoin(etalonlarTable, eq(etalonlarTable.id, qiyoslashEtalonlariTable.etalonId))
    .where(eq(h.instrumentId, id))
    .orderBy(asc(h.id), asc(etalonlarTable.nomi));
  res.json(rows.map((r) => ({ ...r, yaroqliEdi: Boolean(r.yaroqliEdi) })));
});

export default router;
