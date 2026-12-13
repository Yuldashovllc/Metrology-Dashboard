import { Router, type IRouter, type Response } from "express";
import { and, asc, eq, isNotNull, isNull, ne, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  db,
  maqolalarTable,
  atamalarTable,
  usersTable,
  BILIM_KATEGORIYALAR,
  BILIM_KATEGORIYA_KALITLARI,
} from "@workspace/db";
import { getUser, requireAdmin } from "../lib/auth";
import { kichik, likeNaqsh } from "../lib/instrument-query";

// Bilim bazasi: maqolalar va atamalar lug'ati.
// Bu router "requireAuth, adminForWrites" dan keyin ulanadi: o'qish har bir
// kirgan foydalanuvchiga, yozish faqat bo'lim xodimiga (admin).
const router: IRouter = Router();

const CHEGARA = {
  sarlavha: 200,
  qisqacha: 500,
  matn: 50_000,
  manbalar: 5_000,
  teglar: 300,
  atama: 150,
  tarjima: 200,
  tarif: 3_000,
  manba: 500,
  qidiruv: 100,
};

type Xato = { xato: string };

function matn(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\r\n/g, "\n").trim();
  return t ? t.slice(0, max) : null;
}

function idOl(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function xato(res: Response, status: number, text: string): void {
  res.status(status).json({ error: text });
}

// Qidiruv: har bir so'z berilgan maydonlarning birortasida bo'lishi kerak.
// Katta-kichik harf (lotin va kirill) farqlanmaydi.
function qidiruvSharti(q: unknown, maydonlar: SQL): SQL | undefined {
  if (typeof q !== "string") return undefined;
  const sozlar = q.trim().slice(0, CHEGARA.qidiruv).split(/\s+/).filter(Boolean).slice(0, 8);
  if (sozlar.length === 0) return undefined;
  const birlashgan = kichik(maydonlar);
  return and(...sozlar.map((s) => sql`${birlashgan} like ${likeNaqsh(s.toLocaleLowerCase("ru"))} escape '\\'`));
}

function arxivSharti(arxiv: unknown, col: typeof maqolalarTable.arxivlanganAt | typeof atamalarTable.arxivlanganAt): SQL {
  return arxiv === "1" ? isNotNull(col) : isNull(col);
}

// Arxivni faqat bo'lim xodimi ko'radi.
function arxivRuxsatmi(res: Response, arxiv: unknown): boolean {
  if (arxiv !== "1") return true;
  if (getUser(res)?.role === "admin") return true;
  xato(res, 403, "Arxivni faqat bo'lim xodimi ko'radi.");
  return false;
}

const muallif = alias(usersTable, "muallif");
const tahrirchi = alias(usersTable, "tahrirchi");

// ---------------------------------------------------------------------------
// Kategoriyalar
// ---------------------------------------------------------------------------

router.get("/bilim/kategoriyalar", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ kategoriya: maqolalarTable.kategoriya, soni: sql<number>`count(*)::int` })
    .from(maqolalarTable)
    .where(isNull(maqolalarTable.arxivlanganAt))
    .groupBy(maqolalarTable.kategoriya);
  const sonlar = new Map(rows.map((r) => [r.kategoriya, r.soni]));
  const [{ atamalar }] = await db
    .select({ atamalar: sql<number>`count(*)::int` })
    .from(atamalarTable)
    .where(isNull(atamalarTable.arxivlanganAt));
  res.json({
    kategoriyalar: BILIM_KATEGORIYALAR.map((k) => ({ kalit: k.kalit, nomi: k.nomi, soni: sonlar.get(k.kalit) ?? 0 })),
    atamalar,
  });
});

// ---------------------------------------------------------------------------
// Maqolalar
// ---------------------------------------------------------------------------

function maqolaMaydonlari(body: Record<string, unknown> | undefined, qisman: boolean): Xato | Record<string, string | null> {
  const b = body ?? {};
  const out: Record<string, string | null> = {};
  if (!qisman || "sarlavha" in b) {
    const s = matn(b.sarlavha, CHEGARA.sarlavha);
    if (!s || s.length < 3) return { xato: "Sarlavha kamida 3 belgidan iborat bo'lsin." };
    out.sarlavha = s;
  }
  if (!qisman || "kategoriya" in b) {
    if (typeof b.kategoriya !== "string" || !BILIM_KATEGORIYA_KALITLARI.includes(b.kategoriya)) {
      return { xato: "Kategoriyani ro'yxatdan tanlang." };
    }
    out.kategoriya = b.kategoriya;
  }
  if (!qisman || "matn" in b) {
    if (typeof b.matn === "string" && b.matn.length > CHEGARA.matn) {
      return { xato: `Matn ${CHEGARA.matn.toLocaleString("ru")} belgidan oshmasin.` };
    }
    const m = matn(b.matn, CHEGARA.matn);
    if (!m) return { xato: "Maqola matnini kiriting." };
    out.matn = m;
  }
  for (const [kalit, max] of [
    ["qisqacha", CHEGARA.qisqacha],
    ["manbalar", CHEGARA.manbalar],
    ["teglar", CHEGARA.teglar],
  ] as const) {
    if (!qisman || kalit in b) out[kalit] = matn(b[kalit], max);
  }
  return out;
}

const royxatMaydonlari = {
  id: maqolalarTable.id,
  sarlavha: maqolalarTable.sarlavha,
  kategoriya: maqolalarTable.kategoriya,
  qisqacha: maqolalarTable.qisqacha,
  teglar: maqolalarTable.teglar,
  tayyor: sql<boolean>`${maqolalarTable.tizimKaliti} is not null`,
  arxivlanganAt: maqolalarTable.arxivlanganAt,
  updatedAt: maqolalarTable.updatedAt,
};

router.get("/bilim/maqolalar", async (req, res): Promise<void> => {
  if (!arxivRuxsatmi(res, req.query.arxiv)) return;
  const shartlar: (SQL | undefined)[] = [arxivSharti(req.query.arxiv, maqolalarTable.arxivlanganAt)];
  const kat = req.query.kategoriya;
  if (typeof kat === "string" && kat) {
    if (!BILIM_KATEGORIYA_KALITLARI.includes(kat)) {
      xato(res, 400, "Bunday kategoriya yo'q.");
      return;
    }
    shartlar.push(eq(maqolalarTable.kategoriya, kat));
  }
  shartlar.push(
    qidiruvSharti(
      req.query.q,
      sql`coalesce(${maqolalarTable.sarlavha}, '') || ' ' || coalesce(${maqolalarTable.qisqacha}, '') || ' ' || coalesce(${maqolalarTable.teglar}, '') || ' ' || coalesce(${maqolalarTable.matn}, '')`,
    ),
  );
  const rows = await db
    .select(royxatMaydonlari)
    .from(maqolalarTable)
    .where(and(...shartlar))
    .orderBy(asc(maqolalarTable.sarlavha), asc(maqolalarTable.id))
    .limit(500);
  res.json(rows);
});

router.get("/bilim/maqolalar/:id", async (req, res): Promise<void> => {
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .select({
      id: maqolalarTable.id,
      sarlavha: maqolalarTable.sarlavha,
      kategoriya: maqolalarTable.kategoriya,
      qisqacha: maqolalarTable.qisqacha,
      matn: maqolalarTable.matn,
      manbalar: maqolalarTable.manbalar,
      teglar: maqolalarTable.teglar,
      tayyor: sql<boolean>`${maqolalarTable.tizimKaliti} is not null`,
      arxivlanganAt: maqolalarTable.arxivlanganAt,
      createdAt: maqolalarTable.createdAt,
      updatedAt: maqolalarTable.updatedAt,
      muallif: sql<string | null>`coalesce(${muallif.fullName}, ${muallif.username})`,
      tahrirchi: sql<string | null>`coalesce(${tahrirchi.fullName}, ${tahrirchi.username})`,
    })
    .from(maqolalarTable)
    .leftJoin(muallif, eq(maqolalarTable.createdBy, muallif.id))
    .leftJoin(tahrirchi, eq(maqolalarTable.updatedBy, tahrirchi.id))
    .where(eq(maqolalarTable.id, id));
  if (!row || (row.arxivlanganAt && getUser(res)?.role !== "admin")) {
    xato(res, 404, "Maqola topilmadi.");
    return;
  }
  res.json(row);
});

router.post("/bilim/maqolalar", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const m = maqolaMaydonlari(req.body, false);
  if ("xato" in m) {
    xato(res, 400, String(m.xato));
    return;
  }
  const [row] = await db
    .insert(maqolalarTable)
    .values({
      sarlavha: m.sarlavha!,
      kategoriya: m.kategoriya!,
      matn: m.matn!,
      qisqacha: m.qisqacha ?? null,
      manbalar: m.manbalar ?? null,
      teglar: m.teglar ?? null,
      createdBy: me.id,
      updatedBy: me.id,
    })
    .returning({ id: maqolalarTable.id });
  res.status(201).json(row);
});

router.patch("/bilim/maqolalar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const m = maqolaMaydonlari(req.body, true);
  if ("xato" in m) {
    xato(res, 400, String(m.xato));
    return;
  }
  if (Object.keys(m).length === 0) {
    xato(res, 400, "O'zgartiriladigan maydon yo'q.");
    return;
  }
  const [row] = await db
    .update(maqolalarTable)
    .set({ ...(m as Partial<typeof maqolalarTable.$inferInsert>), updatedBy: me.id })
    .where(and(eq(maqolalarTable.id, id), isNull(maqolalarTable.arxivlanganAt)))
    .returning({ id: maqolalarTable.id });
  if (!row) {
    xato(res, 404, "Maqola topilmadi yoki arxivda.");
    return;
  }
  res.json(row);
});

router.delete("/bilim/maqolalar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .update(maqolalarTable)
    .set({ arxivlanganAt: new Date(), updatedBy: me.id })
    .where(and(eq(maqolalarTable.id, id), isNull(maqolalarTable.arxivlanganAt)))
    .returning({ id: maqolalarTable.id });
  if (!row) {
    xato(res, 404, "Maqola topilmadi yoki allaqachon arxivda.");
    return;
  }
  res.json({ ok: true });
});

router.post("/bilim/maqolalar/:id/tiklash", requireAdmin, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .update(maqolalarTable)
    .set({ arxivlanganAt: null, updatedBy: me.id })
    .where(and(eq(maqolalarTable.id, id), isNotNull(maqolalarTable.arxivlanganAt)))
    .returning({ id: maqolalarTable.id });
  if (!row) {
    xato(res, 404, "Arxivda bunday maqola yo'q.");
    return;
  }
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Atamalar lug'ati
// ---------------------------------------------------------------------------

function atamaMaydonlari(body: Record<string, unknown> | undefined, qisman: boolean): Xato | Record<string, string | null> {
  const b = body ?? {};
  const out: Record<string, string | null> = {};
  if (!qisman || "atama" in b) {
    const a = matn(b.atama, CHEGARA.atama);
    if (!a || a.length < 2) return { xato: "Atamani kiriting (kamida 2 belgi)." };
    out.atama = a;
  }
  if (!qisman || "tarif" in b) {
    const t = matn(b.tarif, CHEGARA.tarif);
    if (!t) return { xato: "Ta'rifni kiriting." };
    out.tarif = t;
  }
  for (const [kalit, max] of [
    ["ruscha", CHEGARA.tarjima],
    ["inglizcha", CHEGARA.tarjima],
    ["manba", CHEGARA.manba],
  ] as const) {
    if (!qisman || kalit in b) out[kalit] = matn(b[kalit], max);
  }
  return out;
}

// Bir xil atama (katta-kichik harf va ortiqcha bo'shliqdan qat'i nazar) faol lug'atda ikki marta bo'lmasin.
async function atamaBormi(atama: string, boshqaId?: number): Promise<boolean> {
  const kalit = atama.replace(/\s+/g, " ").toLocaleLowerCase("ru");
  const shartlar: SQL[] = [
    isNull(atamalarTable.arxivlanganAt),
    sql`regexp_replace(${kichik(atamalarTable.atama)}, '\\s+', ' ', 'g') = ${kalit}`,
  ];
  if (boshqaId) shartlar.push(ne(atamalarTable.id, boshqaId));
  const [r] = await db.select({ id: atamalarTable.id }).from(atamalarTable).where(and(...shartlar)).limit(1);
  return Boolean(r);
}

const atamaMaydonlariSelect = {
  id: atamalarTable.id,
  atama: atamalarTable.atama,
  ruscha: atamalarTable.ruscha,
  inglizcha: atamalarTable.inglizcha,
  tarif: atamalarTable.tarif,
  manba: atamalarTable.manba,
  tayyor: sql<boolean>`${atamalarTable.tizimKaliti} is not null`,
  arxivlanganAt: atamalarTable.arxivlanganAt,
  updatedAt: atamalarTable.updatedAt,
};

router.get("/bilim/atamalar", async (req, res): Promise<void> => {
  if (!arxivRuxsatmi(res, req.query.arxiv)) return;
  const rows = await db
    .select(atamaMaydonlariSelect)
    .from(atamalarTable)
    .where(
      and(
        arxivSharti(req.query.arxiv, atamalarTable.arxivlanganAt),
        qidiruvSharti(
          req.query.q,
          sql`coalesce(${atamalarTable.atama}, '') || ' ' || coalesce(${atamalarTable.ruscha}, '') || ' ' || coalesce(${atamalarTable.inglizcha}, '') || ' ' || coalesce(${atamalarTable.tarif}, '')`,
        ),
      ),
    )
    .orderBy(asc(atamalarTable.atama), asc(atamalarTable.id))
    .limit(1000);
  res.json(rows);
});

router.post("/bilim/atamalar", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const a = atamaMaydonlari(req.body, false);
  if ("xato" in a) {
    xato(res, 400, String(a.xato));
    return;
  }
  if (await atamaBormi(a.atama!)) {
    xato(res, 409, `"${a.atama}" atamasi lug'atda allaqachon bor.`);
    return;
  }
  const [row] = await db
    .insert(atamalarTable)
    .values({
      atama: a.atama!,
      tarif: a.tarif!,
      ruscha: a.ruscha ?? null,
      inglizcha: a.inglizcha ?? null,
      manba: a.manba ?? null,
      createdBy: me.id,
      updatedBy: me.id,
    })
    .returning({ id: atamalarTable.id });
  res.status(201).json(row);
});

router.patch("/bilim/atamalar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const a = atamaMaydonlari(req.body, true);
  if ("xato" in a) {
    xato(res, 400, String(a.xato));
    return;
  }
  if (Object.keys(a).length === 0) {
    xato(res, 400, "O'zgartiriladigan maydon yo'q.");
    return;
  }
  if (a.atama && (await atamaBormi(a.atama, id))) {
    xato(res, 409, `"${a.atama}" atamasi lug'atda allaqachon bor.`);
    return;
  }
  const [row] = await db
    .update(atamalarTable)
    .set({ ...(a as Partial<typeof atamalarTable.$inferInsert>), updatedBy: me.id })
    .where(and(eq(atamalarTable.id, id), isNull(atamalarTable.arxivlanganAt)))
    .returning({ id: atamalarTable.id });
  if (!row) {
    xato(res, 404, "Atama topilmadi yoki arxivda.");
    return;
  }
  res.json(row);
});

router.delete("/bilim/atamalar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .update(atamalarTable)
    .set({ arxivlanganAt: new Date(), updatedBy: me.id })
    .where(and(eq(atamalarTable.id, id), isNull(atamalarTable.arxivlanganAt)))
    .returning({ id: atamalarTable.id });
  if (!row) {
    xato(res, 404, "Atama topilmadi yoki allaqachon arxivda.");
    return;
  }
  res.json({ ok: true });
});

router.post("/bilim/atamalar/:id/tiklash", requireAdmin, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [arx] = await db.select({ atama: atamalarTable.atama }).from(atamalarTable).where(eq(atamalarTable.id, id));
  if (arx && (await atamaBormi(arx.atama, id))) {
    xato(res, 409, `"${arx.atama}" atamasi lug'atda allaqachon bor. Avval o'shani arxivlang yoki nomini o'zgartiring.`);
    return;
  }
  const [row] = await db
    .update(atamalarTable)
    .set({ arxivlanganAt: null, updatedBy: me.id })
    .where(and(eq(atamalarTable.id, id), isNotNull(atamalarTable.arxivlanganAt)))
    .returning({ id: atamalarTable.id });
  if (!row) {
    xato(res, 404, "Arxivda bunday atama yo'q.");
    return;
  }
  res.json({ ok: true });
});

export default router;
