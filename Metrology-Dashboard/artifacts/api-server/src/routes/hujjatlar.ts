import { Router, type IRouter, type Response } from "express";
import { and, asc, eq, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import {
  db,
  hujjatlarTable,
  HUJJAT_TURLARI,
  HUJJAT_HOLATLARI,
  HUJJAT_TURI_KALITLARI,
  HUJJAT_HOLATI_KALITLARI,
} from "@workspace/db";
import { getUser, requireAdmin } from "../lib/auth";
import { kichik, likeNaqsh } from "../lib/instrument-query";
import { hujjatlarTayyor } from "../lib/hujjatlar";

// Hujjatlar kutubxonasi. Bu router "requireAuth, adminForWrites" dan keyin ulanadi:
// o'qish har bir kirgan foydalanuvchiga, yozish faqat bo'lim xodimiga (admin).
const router: IRouter = Router();

const CHEGARA = {
  nomi: 300,
  raqami: 200,
  nashr: 200,
  qollanilishi: 1_000,
  havola: 500,
  izoh: 1_000,
  qidiruv: 100,
};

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

/** Faqat http(s) havolalar (javascript: va boshqalar rad etiladi). */
function havolaOl(v: unknown): { ok: true; qiymat: string | null } | { ok: false } {
  const t = matn(v, CHEGARA.havola);
  if (!t) return { ok: true, qiymat: null };
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false };
    return { ok: true, qiymat: u.toString() };
  } catch {
    return { ok: false };
  }
}

/** YYYY-MM-DD, haqiqiy sana va kelajakda emas. */
function sanaOl(v: unknown): { ok: true; qiymat: string | null } | { ok: false } {
  if (v === null || v === undefined || v === "") return { ok: true, qiymat: null };
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ok: false };
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return { ok: false };
  if (d.getTime() > Date.now() + 24 * 3600 * 1000) return { ok: false };
  return { ok: true, qiymat: v };
}

type Maydonlar = Partial<typeof hujjatlarTable.$inferInsert>;

function maydonlar(body: Record<string, unknown> | undefined, qisman: boolean): { xato: string } | Maydonlar {
  const b = body ?? {};
  const out: Maydonlar = {};
  if (!qisman || "nomi" in b) {
    const n = matn(b.nomi, CHEGARA.nomi);
    if (!n || n.length < 3) return { xato: "Hujjat nomi kamida 3 belgidan iborat bo'lsin." };
    out.nomi = n;
  }
  if (!qisman || "turi" in b) {
    if (typeof b.turi !== "string" || !HUJJAT_TURI_KALITLARI.includes(b.turi)) return { xato: "Hujjat turini ro'yxatdan tanlang." };
    out.turi = b.turi;
  }
  if ("holati" in b || !qisman) {
    const h = b.holati ?? "amalda";
    if (typeof h !== "string" || !HUJJAT_HOLATI_KALITLARI.includes(h)) return { xato: "Holatni ro'yxatdan tanlang." };
    out.holati = h;
  }
  if (!qisman || "havola" in b) {
    const h = havolaOl(b.havola);
    if (!h.ok) return { xato: "Havola http:// yoki https:// bilan boshlanadigan to'g'ri manzil bo'lsin." };
    out.havola = h.qiymat;
  }
  if (!qisman || "tekshirilganSana" in b) {
    const s = sanaOl(b.tekshirilganSana);
    if (!s.ok) return { xato: "Tekshirilgan sana YYYY-MM-DD ko'rinishida va kelajakda bo'lmasin." };
    out.tekshirilganSana = s.qiymat;
  }
  for (const kalit of ["raqami", "nashr", "qollanilishi", "izoh"] as const) {
    if (!qisman || kalit in b) out[kalit] = matn(b[kalit], CHEGARA[kalit]);
  }
  return out;
}

const tanlov = {
  id: hujjatlarTable.id,
  nomi: hujjatlarTable.nomi,
  raqami: hujjatlarTable.raqami,
  turi: hujjatlarTable.turi,
  holati: hujjatlarTable.holati,
  nashr: hujjatlarTable.nashr,
  qollanilishi: hujjatlarTable.qollanilishi,
  havola: hujjatlarTable.havola,
  izoh: hujjatlarTable.izoh,
  tekshirilganSana: hujjatlarTable.tekshirilganSana,
  tayyor: sql<boolean>`${hujjatlarTable.tizimKaliti} is not null`,
  arxivlanganAt: hujjatlarTable.arxivlanganAt,
  updatedAt: hujjatlarTable.updatedAt,
};

// Turlar va holatlar ro'yxati, har biridagi faol hujjatlar soni bilan.
router.get("/hujjatlar/meta", async (_req, res): Promise<void> => {
  await hujjatlarTayyor();
  const rows = await db
    .select({ turi: hujjatlarTable.turi, holati: hujjatlarTable.holati, soni: sql<number>`count(*)::int` })
    .from(hujjatlarTable)
    .where(isNull(hujjatlarTable.arxivlanganAt))
    .groupBy(hujjatlarTable.turi, hujjatlarTable.holati);
  const turSoni = new Map<string, number>();
  const holatSoni = new Map<string, number>();
  for (const r of rows) {
    turSoni.set(r.turi, (turSoni.get(r.turi) ?? 0) + r.soni);
    holatSoni.set(r.holati, (holatSoni.get(r.holati) ?? 0) + r.soni);
  }
  res.json({
    turlar: HUJJAT_TURLARI.map((t) => ({ kalit: t.kalit, nomi: t.nomi, soni: turSoni.get(t.kalit) ?? 0 })),
    holatlar: HUJJAT_HOLATLARI.map((t) => ({ kalit: t.kalit, nomi: t.nomi, soni: holatSoni.get(t.kalit) ?? 0 })),
  });
});

router.get("/hujjatlar", async (req, res): Promise<void> => {
  const arxiv = req.query.arxiv === "1";
  if (arxiv && getUser(res)?.role !== "admin") {
    xato(res, 403, "Arxivni faqat bo'lim xodimi ko'radi.");
    return;
  }
  await hujjatlarTayyor();
  const shartlar: (SQL | undefined)[] = [arxiv ? isNotNull(hujjatlarTable.arxivlanganAt) : isNull(hujjatlarTable.arxivlanganAt)];
  const { turi, holati, q } = req.query;
  if (typeof turi === "string" && turi) {
    if (!HUJJAT_TURI_KALITLARI.includes(turi)) {
      xato(res, 400, "Bunday hujjat turi yo'q.");
      return;
    }
    shartlar.push(eq(hujjatlarTable.turi, turi));
  }
  if (typeof holati === "string" && holati) {
    if (!HUJJAT_HOLATI_KALITLARI.includes(holati)) {
      xato(res, 400, "Bunday holat yo'q.");
      return;
    }
    shartlar.push(eq(hujjatlarTable.holati, holati));
  }
  if (typeof q === "string") {
    const sozlar = q.trim().slice(0, CHEGARA.qidiruv).split(/\s+/).filter(Boolean).slice(0, 8);
    const hammasi = kichik(
      sql`coalesce(${hujjatlarTable.nomi}, '') || ' ' || coalesce(${hujjatlarTable.raqami}, '') || ' ' || coalesce(${hujjatlarTable.qollanilishi}, '') || ' ' || coalesce(${hujjatlarTable.izoh}, '') || ' ' || coalesce(${hujjatlarTable.nashr}, '')`,
    );
    for (const s of sozlar) shartlar.push(sql`${hammasi} like ${likeNaqsh(s.toLocaleLowerCase("ru"))} escape '\\'`);
  }
  const rows = await db
    .select(tanlov)
    .from(hujjatlarTable)
    .where(and(...shartlar))
    .orderBy(asc(hujjatlarTable.turi), asc(hujjatlarTable.nomi), asc(hujjatlarTable.id))
    .limit(1000);
  res.json(rows);
});

router.post("/hujjatlar", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const m = maydonlar(req.body, false);
  if ("xato" in m) {
    xato(res, 400, String(m.xato));
    return;
  }
  const [row] = await db
    .insert(hujjatlarTable)
    .values({ ...(m as typeof hujjatlarTable.$inferInsert), createdBy: me.id, updatedBy: me.id })
    .returning(tanlov);
  res.status(201).json(row);
});

router.patch("/hujjatlar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const m = maydonlar(req.body, true);
  if ("xato" in m) {
    xato(res, 400, String(m.xato));
    return;
  }
  if (Object.keys(m).length === 0) {
    xato(res, 400, "O'zgartiriladigan maydon yo'q.");
    return;
  }
  const [row] = await db
    .update(hujjatlarTable)
    .set({ ...m, updatedBy: me.id })
    .where(and(eq(hujjatlarTable.id, id), isNull(hujjatlarTable.arxivlanganAt)))
    .returning(tanlov);
  if (!row) {
    xato(res, 404, "Hujjat topilmadi yoki arxivda.");
    return;
  }
  res.json(row);
});

router.delete("/hujjatlar/:id", async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .update(hujjatlarTable)
    .set({ arxivlanganAt: new Date(), updatedBy: me.id })
    .where(and(eq(hujjatlarTable.id, id), isNull(hujjatlarTable.arxivlanganAt)))
    .returning({ id: hujjatlarTable.id });
  if (!row) {
    xato(res, 404, "Hujjat topilmadi yoki allaqachon arxivda.");
    return;
  }
  res.json({ ok: true });
});

router.post("/hujjatlar/:id/tiklash", requireAdmin, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const id = idOl(req.params.id);
  if (!id) {
    xato(res, 400, "Noto'g'ri ID.");
    return;
  }
  const [row] = await db
    .update(hujjatlarTable)
    .set({ arxivlanganAt: null, updatedBy: me.id })
    .where(and(eq(hujjatlarTable.id, id), isNotNull(hujjatlarTable.arxivlanganAt)))
    .returning({ id: hujjatlarTable.id });
  if (!row) {
    xato(res, 404, "Arxivda bunday hujjat yo'q.");
    return;
  }
  res.json({ ok: true });
});

export default router;
