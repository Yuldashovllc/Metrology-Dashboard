import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { sql } from "drizzle-orm";
import { db, pool, BILIM_KATEGORIYA_KALITLARI } from "@workspace/db";
import app from "../src/app";
import { ensureInitialAdmin } from "../src/lib/auth";
import { ensureBilimBazasi } from "../src/lib/bilim";
import { BOSHLANGICH_ATAMALAR, BOSHLANGICH_MAQOLALAR } from "../src/lib/bilim-boshlangich";

// Bilim bazasi API testlari (haqiqiy PostgreSQL, TEST_DATABASE_URL).
const BAZA_BOR = Boolean(process.env.TEST_DATABASE_URL);

let server: Server;
let base = "";
let admin = "";
let kuzatuvchi = "";

type Javob = { status: number; body: any };

async function api(path: string, opts: { method?: string; json?: unknown; cookie?: string } = {}): Promise<Javob> {
  const headers: Record<string, string> = {};
  if (opts.json !== undefined) headers["content-type"] = "application/json";
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await fetch(base + path, {
    method: opts.method ?? (opts.json !== undefined ? "POST" : "GET"),
    headers,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined,
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // JSON emas
  }
  return { status: res.status, body };
}

async function kirish(username: string, password: string): Promise<string> {
  const r = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  expect(r.status).toBe(200);
  return (r.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("boshlang'ich matnlar (bazasiz)", () => {
  it("kalitlar takrorlanmaydi, kategoriyalar to'g'ri, manba bor", () => {
    const mk = BOSHLANGICH_MAQOLALAR.map((m) => m.kalit);
    expect(new Set(mk).size).toBe(mk.length);
    const ak = BOSHLANGICH_ATAMALAR.map((a) => a.kalit);
    expect(new Set(ak).size).toBe(ak.length);
    for (const m of BOSHLANGICH_MAQOLALAR) {
      expect(BILIM_KATEGORIYA_KALITLARI).toContain(m.kategoriya);
      expect(m.manbalar.trim().length, m.kalit).toBeGreaterThan(10);
      expect(m.matn.length, m.kalit).toBeLessThan(50_000);
    }
    for (const a of BOSHLANGICH_ATAMALAR) expect(a.manba.trim().length, a.kalit).toBeGreaterThan(2);
  });

  it("har bir kategoriyada kamida bitta maqola bor", () => {
    for (const k of BILIM_KATEGORIYA_KALITLARI) {
      expect(BOSHLANGICH_MAQOLALAR.some((m) => m.kategoriya === k), k).toBe(true);
    }
  });
});

describe.skipIf(!BAZA_BOR)("bilim bazasi API", () => {
  beforeAll(async () => {
    const r = await db.execute(sql`select current_database() as nomi`);
    const nomi = String((r.rows[0] as { nomi: string }).nomi);
    if (!nomi.includes("test")) throw new Error(`Bu test bazasi emas ("${nomi}").`);
    await db.execute(sql`truncate bilim_maqolalar, bilim_atamalar restart identity`);
    await ensureInitialAdmin();
    server = app.listen(0);
    await new Promise<void>((ok) => server.once("listening", () => ok()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    admin = await kirish("testadmin", "test-parol-12345");
    const nom = `bilim-kuzatuvchi-${Date.now()}`;
    const u = await api("/api/users", { cookie: admin, json: { username: nom, password: "kuzatuvchi-parol-1", role: "viewer" } });
    expect(u.status).toBe(201);
    kuzatuvchi = await kirish(nom, "kuzatuvchi-parol-1");
  });

  afterAll(async () => {
    await new Promise<void>((ok) => (server ? server.close(() => ok()) : ok()));
    await pool.end();
  });

  it("boshlang'ich yozuvlar bir marta qo'shiladi", async () => {
    const birinchi = await ensureBilimBazasi();
    expect(birinchi).toEqual({ maqolalar: BOSHLANGICH_MAQOLALAR.length, atamalar: BOSHLANGICH_ATAMALAR.length });
    expect(await ensureBilimBazasi()).toEqual({ maqolalar: 0, atamalar: 0 });
  });

  it("kirmagan foydalanuvchiga yopiq", async () => {
    expect((await api("/api/bilim/maqolalar")).status).toBe(401);
    expect((await api("/api/bilim/atamalar")).status).toBe(401);
  });

  it("kuzatuvchi o'qiydi, lekin yoza olmaydi va arxivni ko'rmaydi", async () => {
    const r = await api("/api/bilim/maqolalar", { cookie: kuzatuvchi });
    expect(r.status).toBe(200);
    expect(r.body.length).toBe(BOSHLANGICH_MAQOLALAR.length);
    expect(r.body[0].matn).toBeUndefined(); // ro'yxatda to'liq matn yuborilmaydi
    const yoz = await api("/api/bilim/maqolalar", {
      cookie: kuzatuvchi,
      json: { sarlavha: "Ruxsatsiz", kategoriya: "umumiy", matn: "x" },
    });
    expect(yoz.status).toBe(403);
    expect((await api("/api/bilim/atamalar?arxiv=1", { cookie: kuzatuvchi })).status).toBe(403);
  });

  it("kategoriyalar soni", async () => {
    const r = await api("/api/bilim/kategoriyalar", { cookie: kuzatuvchi });
    expect(r.status).toBe(200);
    const jami = r.body.kategoriyalar.reduce((s: number, k: { soni: number }) => s + k.soni, 0);
    expect(jami).toBe(BOSHLANGICH_MAQOLALAR.length);
    expect(r.body.atamalar).toBe(BOSHLANGICH_ATAMALAR.length);
  });

  it("qidiruv: matn ichidan, katta-kichik harf va kirill farqsiz, bir nechta so'z", async () => {
    const a = await api(`/api/bilim/maqolalar?q=${encodeURIComponent("callendar")}`, { cookie: admin });
    expect(a.body.map((m: { sarlavha: string }) => m.sarlavha)).toEqual([expect.stringMatching(/Pt100/)]);
    const b = await api(`/api/bilim/atamalar?q=${encodeURIComponent("ПОВЕРКА")}`, { cookie: admin });
    expect(b.body.map((x: { atama: string }) => x.atama)).toContain("Qiyoslash");
    const c = await api(`/api/bilim/maqolalar?q=${encodeURIComponent("GUM manometr")}`, { cookie: admin });
    expect(c.body).toHaveLength(1);
    const d = await api(`/api/bilim/maqolalar?q=${encodeURIComponent("100%_")}`, { cookie: admin });
    expect(d.status).toBe(200);
    expect(d.body).toHaveLength(0);
    const e = await api("/api/bilim/maqolalar?kategoriya=kipia", { cookie: admin });
    expect(e.body.length).toBe(BOSHLANGICH_MAQOLALAR.filter((m) => m.kategoriya === "kipia").length);
    expect((await api("/api/bilim/maqolalar?kategoriya=yoq", { cookie: admin })).status).toBe(400);
  });

  it("maqola: qo'shish, o'qish, tahrirlash, arxivlash, tiklash", async () => {
    const bosh = await api("/api/bilim/maqolalar", { cookie: admin, json: { sarlavha: "ab", kategoriya: "umumiy", matn: "x" } });
    expect(bosh.status).toBe(400);
    const notoKat = await api("/api/bilim/maqolalar", { cookie: admin, json: { sarlavha: "Sinov", kategoriya: "boshqa", matn: "x" } });
    expect(notoKat.status).toBe(400);
    const uzun = await api("/api/bilim/maqolalar", { cookie: admin, json: { sarlavha: "Uzun", kategoriya: "umumiy", matn: "a".repeat(50_001) } });
    expect(uzun.status).toBe(400);

    const y = await api("/api/bilim/maqolalar", {
      cookie: admin,
      json: { sarlavha: "  Sinov maqolasi  ", kategoriya: "kipia", matn: "## Bo'lim\r\nMatn", manbalar: "Manba 1", qisqacha: "" },
    });
    expect(y.status).toBe(201);
    const id = y.body.id;
    const o = await api(`/api/bilim/maqolalar/${id}`, { cookie: kuzatuvchi });
    expect(o.status).toBe(200);
    expect(o.body).toMatchObject({ sarlavha: "Sinov maqolasi", matn: "## Bo'lim\nMatn", qisqacha: null, tayyor: false, muallif: expect.any(String) });

    const t = await api(`/api/bilim/maqolalar/${id}`, { method: "PATCH", cookie: admin, json: { kategoriya: "noaniqlik" } });
    expect(t.status).toBe(200);
    expect((await api(`/api/bilim/maqolalar/${id}`, { cookie: admin })).body.kategoriya).toBe("noaniqlik");
    expect((await api(`/api/bilim/maqolalar/${id}`, { method: "PATCH", cookie: admin, json: {} })).status).toBe(400);

    expect((await api(`/api/bilim/maqolalar/${id}`, { method: "DELETE", cookie: kuzatuvchi })).status).toBe(403);
    expect((await api(`/api/bilim/maqolalar/${id}`, { method: "DELETE", cookie: admin })).status).toBe(200);
    expect((await api(`/api/bilim/maqolalar/${id}`, { cookie: kuzatuvchi })).status).toBe(404);
    expect((await api(`/api/bilim/maqolalar/${id}`, { cookie: admin })).status).toBe(200);
    expect((await api(`/api/bilim/maqolalar/${id}`, { method: "PATCH", cookie: admin, json: { sarlavha: "Yangi nom" } })).status).toBe(404);
    const arx = await api("/api/bilim/maqolalar?arxiv=1", { cookie: admin });
    expect(arx.body.map((m: { id: number }) => m.id)).toEqual([id]);

    expect((await api(`/api/bilim/maqolalar/${id}/tiklash`, { method: "POST", cookie: admin })).status).toBe(200);
    expect((await api(`/api/bilim/maqolalar/${id}/tiklash`, { method: "POST", cookie: admin })).status).toBe(404);
    expect((await api(`/api/bilim/maqolalar/${id}`, { cookie: kuzatuvchi })).status).toBe(200);
  });

  it("arxivlangan tayyor maqola qayta ishga tushirishda qaytib kelmaydi", async () => {
    const [m] = (await api("/api/bilim/maqolalar?q=SI%20konstanta", { cookie: admin })).body;
    expect(m.tayyor).toBe(true);
    expect((await api(`/api/bilim/maqolalar/${m.id}`, { method: "DELETE", cookie: admin })).status).toBe(200);
    expect(await ensureBilimBazasi()).toEqual({ maqolalar: 0, atamalar: 0 });
    const r = await api("/api/bilim/maqolalar?q=SI%20konstanta", { cookie: admin });
    expect(r.body).toHaveLength(0);
  });

  it("atama: takror 409, tahrirlash, arxiv va tiklashda takror tekshiruvi", async () => {
    const takror = await api("/api/bilim/atamalar", { cookie: admin, json: { atama: "  ETALON ", tarif: "x" } });
    expect(takror.status).toBe(409);
    const y = await api("/api/bilim/atamalar", {
      cookie: admin,
      json: { atama: "Manometr", ruscha: "манометр", inglizcha: "pressure gauge", tarif: "Bosim o'lchaydigan asbob." },
    });
    expect(y.status).toBe(201);
    expect((await api(`/api/bilim/atamalar/${y.body.id}`, { method: "PATCH", cookie: admin, json: { atama: "Etalon" } })).status).toBe(409);
    expect((await api(`/api/bilim/atamalar/${y.body.id}`, { method: "PATCH", cookie: admin, json: { tarif: "" } })).status).toBe(400);
    expect((await api(`/api/bilim/atamalar/${y.body.id}`, { method: "PATCH", cookie: admin, json: { manba: "O'z tajribamiz" } })).status).toBe(200);

    expect((await api(`/api/bilim/atamalar/${y.body.id}`, { method: "DELETE", cookie: admin })).status).toBe(200);
    // arxivdagi bilan bir xil nomli yangi atama qo'shish mumkin
    const z = await api("/api/bilim/atamalar", { cookie: admin, json: { atama: "manometr", tarif: "Boshqa ta'rif." } });
    expect(z.status).toBe(201);
    // lekin eskisini tiklab bo'lmaydi: faol lug'atda takror bo'lib qoladi
    expect((await api(`/api/bilim/atamalar/${y.body.id}/tiklash`, { method: "POST", cookie: admin })).status).toBe(409);
    const l = await api("/api/bilim/atamalar?q=manometr", { cookie: kuzatuvchi });
    const idlar = l.body.map((a: { id: number }) => a.id);
    expect(idlar).toContain(z.body.id);
    expect(idlar).not.toContain(y.body.id);
  });

  it("noto'g'ri ID va noma'lum manzil", async () => {
    expect((await api("/api/bilim/maqolalar/abc", { cookie: admin })).status).toBe(400);
    expect((await api("/api/bilim/maqolalar/999999", { cookie: admin })).status).toBe(404);
    expect((await api("/api/bilim/atamalar/0", { method: "DELETE", cookie: admin })).status).toBe(400);
  });
});
