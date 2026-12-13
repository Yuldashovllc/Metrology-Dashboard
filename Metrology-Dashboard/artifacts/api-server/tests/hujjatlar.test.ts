import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { sql } from "drizzle-orm";
import { db, pool, HUJJAT_TURI_KALITLARI, HUJJAT_HOLATI_KALITLARI } from "@workspace/db";
import app from "../src/app";
import { ensureInitialAdmin } from "../src/lib/auth";
import { ensureHujjatlar } from "../src/lib/hujjatlar";
import { BOSHLANGICH_HUJJATLAR } from "../src/lib/hujjatlar-boshlangich";

// Hujjatlar kutubxonasi API testlari (haqiqiy PostgreSQL, TEST_DATABASE_URL).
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

describe("boshlang'ich hujjatlar (bazasiz)", () => {
  it("kalitlar takrorlanmaydi, tur va holat ro'yxatda, havolalar https", () => {
    const k = BOSHLANGICH_HUJJATLAR.map((h) => h.kalit);
    expect(new Set(k).size).toBe(k.length);
    for (const h of BOSHLANGICH_HUJJATLAR) {
      expect(HUJJAT_TURI_KALITLARI, h.kalit).toContain(h.turi);
      expect(HUJJAT_HOLATI_KALITLARI, h.kalit).toContain(h.holati);
      if (h.havola) expect(h.havola, h.kalit).toMatch(/^https:\/\//);
      // Tekshirilgan sana faqat havolasi bor (rasmiy manbada ko'rilgan) hujjatlarda.
      if (h.tekshirilganSana) expect(h.havola, h.kalit).toBeTruthy();
      if (h.holati === "tekshirilmagan") expect(h.tekshirilganSana, h.kalit).toBeNull();
    }
  });
});

describe.skipIf(!BAZA_BOR)("hujjatlar API", () => {
  beforeAll(async () => {
    const r = await db.execute(sql`select current_database() as nomi`);
    const nomi = String((r.rows[0] as { nomi: string }).nomi);
    if (!nomi.includes("test")) throw new Error(`Bu test bazasi emas ("${nomi}").`);
    await db.execute(sql`truncate hujjatlar restart identity`);
    await ensureInitialAdmin();
    server = app.listen(0);
    await new Promise<void>((ok) => server.once("listening", () => ok()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    admin = await kirish("testadmin", "test-parol-12345");
    const nom = `hujjat-kuzatuvchi-${Date.now()}`;
    const u = await api("/api/users", { cookie: admin, json: { username: nom, password: "kuzatuvchi-parol-1", role: "viewer" } });
    expect(u.status).toBe(201);
    kuzatuvchi = await kirish(nom, "kuzatuvchi-parol-1");
  });

  afterAll(async () => {
    await new Promise<void>((ok) => (server ? server.close(() => ok()) : ok()));
    await pool.end();
  });

  it("kirmagan foydalanuvchiga yopiq", async () => {
    expect((await api("/api/hujjatlar")).status).toBe(401);
  });

  it("birinchi so'rovda boshlang'ich hujjatlar qo'shiladi, takror qo'shilmaydi", async () => {
    const r = await api("/api/hujjatlar", { cookie: kuzatuvchi });
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(BOSHLANGICH_HUJJATLAR.length);
    expect(r.body.every((h: { tayyor: boolean }) => h.tayyor)).toBe(true);
    expect(await ensureHujjatlar()).toBe(0);
  });

  it("meta: turlar va holatlar soni", async () => {
    const r = await api("/api/hujjatlar/meta", { cookie: kuzatuvchi });
    expect(r.status).toBe(200);
    const qonun = r.body.turlar.find((t: { kalit: string }) => t.kalit === "qonun");
    expect(qonun.soni).toBe(BOSHLANGICH_HUJJATLAR.filter((h) => h.turi === "qonun").length);
    const jami = r.body.holatlar.reduce((s: number, h: { soni: number }) => s + h.soni, 0);
    expect(jami).toBe(BOSHLANGICH_HUJJATLAR.length);
  });

  it("filtr va qidiruv", async () => {
    const qonun = await api("/api/hujjatlar?turi=qonun", { cookie: kuzatuvchi });
    expect(qonun.body.length).toBeGreaterThan(0);
    expect(qonun.body.every((h: { turi: string }) => h.turi === "qonun")).toBe(true);
    const t = await api("/api/hujjatlar?holati=tekshirilmagan", { cookie: kuzatuvchi });
    expect(t.body.every((h: { holati: string }) => h.holati === "tekshirilmagan")).toBe(true);
    const q = await api(`/api/hujjatlar?q=${encodeURIComponent("o'rq-614")}`, { cookie: kuzatuvchi });
    expect(q.body.map((h: { raqami: string }) => h.raqami)).toContain("O'RQ-614, 07.04.2020");
    const ru = await api(`/api/hujjatlar?q=${encodeURIComponent("МЕЖКАЛИБРОВОЧНЫЙ")}`, { cookie: kuzatuvchi });
    expect(ru.body).toHaveLength(1);
    expect((await api("/api/hujjatlar?q=%25_", { cookie: kuzatuvchi })).body).toHaveLength(0);
    expect((await api("/api/hujjatlar?turi=yoq", { cookie: kuzatuvchi })).status).toBe(400);
    expect((await api("/api/hujjatlar?holati=yoq", { cookie: kuzatuvchi })).status).toBe(400);
  });

  it("kuzatuvchi yoza olmaydi va arxivni ko'rmaydi", async () => {
    expect((await api("/api/hujjatlar", { cookie: kuzatuvchi, json: { nomi: "Test", turi: "ichki" } })).status).toBe(403);
    expect((await api("/api/hujjatlar?arxiv=1", { cookie: kuzatuvchi })).status).toBe(403);
  });

  it("qo'shish, tekshirish xatolari, tahrirlash, arxiv va tiklash", async () => {
    const yomon = [
      { nomi: "ab", turi: "ichki" },
      { nomi: "Yo'riqnoma", turi: "yoq" },
      { nomi: "Yo'riqnoma", turi: "ichki", holati: "yoq" },
      { nomi: "Yo'riqnoma", turi: "ichki", havola: "javascript:alert(1)" },
      { nomi: "Yo'riqnoma", turi: "ichki", tekshirilganSana: "2026-02-30" },
      { nomi: "Yo'riqnoma", turi: "ichki", tekshirilganSana: "2999-01-01" },
    ];
    for (const j of yomon) expect((await api("/api/hujjatlar", { cookie: admin, json: j })).status, JSON.stringify(j)).toBe(400);

    const c = await api("/api/hujjatlar", {
      cookie: admin,
      json: { nomi: "Manometrlarni qiyoslash bo'yicha ichki yo'riqnoma", raqami: "YO-12", turi: "ichki", havola: "https://example.uz/yo-12", tekshirilganSana: "2026-01-15" },
    });
    expect(c.status).toBe(201);
    expect(c.body.holati).toBe("amalda");
    expect(c.body.tayyor).toBe(false);
    expect(c.body.tekshirilganSana).toBe("2026-01-15");
    const id = c.body.id;

    const p = await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "PATCH", json: { holati: "bekor", nashr: "2-nashr" } });
    expect(p.status).toBe(200);
    expect(p.body.holati).toBe("bekor");
    expect(p.body.nomi).toBe("Manometrlarni qiyoslash bo'yicha ichki yo'riqnoma");
    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "PATCH", json: {} })).status).toBe(400);
    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "PATCH", json: { havola: "" } })).body.havola).toBeNull();

    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "DELETE" })).status).toBe(200);
    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "DELETE" })).status).toBe(404);
    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "PATCH", json: { nashr: "3" } })).status).toBe(404);
    const faol = await api("/api/hujjatlar", { cookie: kuzatuvchi });
    expect(faol.body.some((h: { id: number }) => h.id === id)).toBe(false);
    const arxiv = await api("/api/hujjatlar?arxiv=1", { cookie: admin });
    expect(arxiv.body.some((h: { id: number }) => h.id === id)).toBe(true);

    expect((await api(`/api/hujjatlar/${id}/tiklash`, { cookie: kuzatuvchi, method: "POST" })).status).toBe(403);
    expect((await api(`/api/hujjatlar/${id}/tiklash`, { cookie: admin, method: "POST" })).status).toBe(200);
    expect((await api(`/api/hujjatlar/${id}/tiklash`, { cookie: admin, method: "POST" })).status).toBe(404);
  });

  it("arxivlangan boshlang'ich hujjat qayta qo'shilmaydi", async () => {
    const r = await api(`/api/hujjatlar?q=${encodeURIComponent("NE 43")}`, { cookie: admin });
    expect(r.body).toHaveLength(1);
    const id = r.body[0].id;
    expect((await api(`/api/hujjatlar/${id}`, { cookie: admin, method: "DELETE" })).status).toBe(200);
    expect(await ensureHujjatlar()).toBe(0);
    expect((await api(`/api/hujjatlar?q=${encodeURIComponent("NE 43")}`, { cookie: admin })).body).toHaveLength(0);
  });

  it("noto'g'ri ID", async () => {
    expect((await api("/api/hujjatlar/abc", { cookie: admin, method: "PATCH", json: { nashr: "x" } })).status).toBe(400);
    expect((await api("/api/hujjatlar/999999", { cookie: admin, method: "DELETE" })).status).toBe(404);
  });
});
