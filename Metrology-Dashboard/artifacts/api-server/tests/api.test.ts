import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import ExcelJS from "exceljs";
import { sql } from "drizzle-orm";
import { db, pool, SEXLAR } from "@workspace/db";
import app from "../src/app";
import { ensureInitialAdmin } from "../src/lib/auth";
import { ensureWorkshops } from "../src/lib/workshops";
import { addDays } from "../src/lib/instrument-query";
import { todayInTz } from "../src/lib/status";
import { takrorQulfi } from "../src/lib/takror";

// API testlari haqiqiy PostgreSQL bazasida ishlaydi va uni har safar tozalaydi.
// Baza: TEST_DATABASE_URL (nomida "test" bo'lishi shart). Berilmasa, o'tkazib yuboriladi.
const BAZA_BOR = Boolean(process.env.TEST_DATABASE_URL);
const SEX = SEXLAR[0];
// Import qatorlari uchun sana: har doim kelajakda, statistika testiga xalaqit bermaydi.
const UZOQ = addDays(todayInTz(), 300);

let server: Server;
let base = "";
let adminCookie = "";

type Javob = { status: number; body: any; headers: Headers };

async function api(path: string, opts: { method?: string; json?: unknown; raw?: string; form?: FormData; cookie?: string } = {}): Promise<Javob> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.raw !== undefined) {
    headers["content-type"] = "application/json";
    body = opts.raw;
  } else if (opts.form) {
    body = opts.form;
  }
  if (opts.cookie) headers.cookie = opts.cookie;
  const res = await fetch(base + path, { method: opts.method ?? (body ? "POST" : "GET"), headers, body });
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // JSON emas — testlar buni alohida tekshiradi.
  }
  return { status: res.status, body: parsed, headers: res.headers };
}

async function kirish(username: string, password: string): Promise<string> {
  const r = await api("/api/auth/login", { json: { username, password } });
  expect(r.status).toBe(200);
  const c = r.headers.get("set-cookie") ?? "";
  return c.split(";")[0];
}

function asbob(nomi: string, zavodRaqami: string, keyingiQiyoslov = addDays(todayInTz(), 200)) {
  return { nomi, zavodRaqami, sex: SEX, keyingiQiyoslov };
}

async function exceljsFayl(qatorlar: (string | number)[][]): Promise<FormData> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("A");
  ws.addRow(["Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov (YYYY-MM-DD)", "MPI (oy)", "Asbob Holati"]);
  for (const q of qatorlar) ws.addRow(q);
  const buf = await wb.xlsx.writeBuffer();
  const form = new FormData();
  form.append(
    "file",
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    "asboblar.xlsx",
  );
  return form;
}

async function sanoq(jadval: "instruments" | "calibration_history", shart = sql`true`): Promise<number> {
  const r = await db.execute(sql`select count(*)::int as n from ${sql.identifier(jadval)} where ${shart}`);
  return (r.rows[0] as { n: number }).n;
}


// Takror qulfini test ichida ushlab turib, so'rov shu qulfni kutishini tekshiradi.
// Bir vaqtdagi so'rovlar poygasi tasodifiy, bu tekshiruv esa har safar bir xil natija beradi.
async function qulfniKutadimi(sorov: () => Promise<Javob>): Promise<Javob> {
  let ozodQil!: () => void;
  const ozod = new Promise<void>((r) => (ozodQil = r));
  let olindiDe!: () => void;
  const olindi = new Promise<void>((r) => (olindiDe = r));
  const tx = db.transaction(async (t) => {
    await takrorQulfi(t);
    olindiDe();
    await ozod;
  });
  await olindi;
  let tugadi = false;
  const javob = sorov().then((r) => {
    tugadi = true;
    return r;
  });
  await new Promise((r) => setTimeout(r, 400));
  expect(tugadi, "so'rov takror qulfini kutmadi").toBe(false);
  ozodQil();
  await tx;
  return javob;
}

describe.skipIf(!BAZA_BOR)("API (haqiqiy baza)", () => {
  beforeAll(async () => {
    const r = await db.execute(sql`select current_database() as nomi`);
    const nomi = String((r.rows[0] as { nomi: string }).nomi);
    if (!nomi.includes("test")) {
      throw new Error(`Bu baza test bazasiga o'xshamaydi ("${nomi}"). Ishchi baza tozalanib ketmasligi uchun testlar to'xtatildi.`);
    }
    await db.execute(sql`truncate calibration_history, requests, instruments, sessions, users, workshops restart identity cascade`);
    await ensureInitialAdmin();
    await ensureWorkshops();
    server = app.listen(0);
    await new Promise<void>((ok) => server.once("listening", () => ok()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    adminCookie = await kirish("testadmin", "test-parol-12345");
  });

  afterAll(async () => {
    await new Promise<void>((ok) => (server ? server.close(() => ok()) : ok()));
    await pool.end();
  });

  describe("kirish va ruxsatlar", () => {
    it("kirmagan foydalanuvchiga ro'yxat berilmaydi", async () => {
      const r = await api("/api/instruments");
      expect(r.status).toBe(401);
    });
    it("noto'g'ri parol 401", async () => {
      const r = await api("/api/auth/login", { json: { username: "testadmin", password: "noto'g'ri-parol" } });
      expect(r.status).toBe(401);
    });
    it("ko'ruvchi (viewer) asbob qo'sha olmaydi, lekin ro'yxatni ko'radi", async () => {
      const yarat = await api("/api/users", {
        cookie: adminCookie,
        json: { username: "kuzatuvchi", password: "kuzatuvchi-parol-1", role: "viewer" },
      });
      expect(yarat.status).toBe(201);
      const c = await kirish("kuzatuvchi", "kuzatuvchi-parol-1");
      expect((await api("/api/instruments", { cookie: c })).status).toBe(200);
      expect((await api("/api/instruments", { cookie: c, json: asbob("Ruxsatsiz", "R-1") })).status).toBe(403);
    });
  });

  describe("takror asboblar", () => {
    it("bir xil nom va zavod raqami (katta-kichik harf, bo'shliq, kirill) 409", async () => {
      expect((await api("/api/instruments", { cookie: adminCookie, json: asbob("Манометр ДМ-2010", "A-100") })).status).toBe(201);
      const r = await api("/api/instruments", { cookie: adminCookie, json: asbob("  манометр дм-2010 ", "a-100 ") });
      expect(r.status).toBe(409);
      expect(r.body.error).toMatch(/allaqachon bor/);
    });

    it("bir vaqtdagi 10 ta so'rovdan faqat bittasi saqlanadi", async () => {
      const javoblar = await Promise.all(
        Array.from({ length: 10 }, () => api("/api/instruments", { cookie: adminCookie, json: asbob("Parallel termometr", "P-1") })),
      );
      const holatlar = javoblar.map((j) => j.status).sort();
      expect(holatlar.filter((s) => s === 201)).toHaveLength(1);
      expect(holatlar.filter((s) => s === 409)).toHaveLength(9);
      expect(await sanoq("instruments", sql`zavod_raqami = 'P-1'`)).toBe(1);
    });

    it("qo'shish, nomini o'zgartirish va import takror qulfi ostida ishlaydi", async () => {
      const q = await qulfniKutadimi(() => api("/api/instruments", { cookie: adminCookie, json: asbob("Qulf asbobi", "Q-1") }));
      expect(q.status).toBe(201);
      const n = await qulfniKutadimi(() =>
        api(`/api/instruments/${q.body.id}`, { method: "PATCH", cookie: adminCookie, json: { zavodRaqami: "Q-2" } }),
      );
      expect(n.status).toBe(200);
      const form = await exceljsFayl([["Qulf importi", "Q-3", SEX, UZOQ, "", ""]]);
      const i = await qulfniKutadimi(() => api("/api/instruments/import", { cookie: adminCookie, form }));
      expect(i.status).toBe(201);
    });

    it("boshqa asbobni mavjud nom va raqamga o'zgartirib bo'lmaydi", async () => {
      const b = await api("/api/instruments", { cookie: adminCookie, json: asbob("Boshqa asbob", "B-1") });
      const r = await api(`/api/instruments/${b.body.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        json: { nomi: "Parallel termometr", zavodRaqami: "P-1" },
      });
      expect(r.status).toBe(409);
    });
  });

  describe("tahrirlash va tarix", () => {
    it("sana va holat o'zgarsa, ikkita tarix yozuvi qoladi", async () => {
      const yangi = addDays(todayInTz(), 565);
      const a = await api("/api/instruments", { cookie: adminCookie, json: asbob("Tarix asbobi", "T-1", addDays(todayInTz(), 200)) });
      const r = await api(`/api/instruments/${a.body.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        json: { keyingiQiyoslov: yangi, holat: "tamirda" },
      });
      expect(r.status).toBe(200);
      expect(r.body.keyingiQiyoslov).toBe(yangi);
      const tarix = await api(`/api/instruments/${a.body.id}/history`, { cookie: adminCookie });
      expect(tarix.body).toHaveLength(2);
    });

    it("yangilash xato bersa, tarix yozuvi ham saqlanmaydi va xato JSON da qaytadi", async () => {
      const eski = addDays(todayInTz(), 200);
      const a = await api("/api/instruments", { cookie: adminCookie, json: asbob("Xato asbobi", "X-1", eski) });
      const id = Number(a.body.id);
      await db.execute(sql.raw(`
        create or replace function sinov_xatosi() returns trigger language plpgsql as $$
        begin if new.id = ${id} then raise exception 'sinov xatosi'; end if; return new; end $$;
        create trigger sinov_xatosi_t before update on instruments for each row execute function sinov_xatosi();
      `));
      try {
        const r = await api(`/api/instruments/${id}`, {
          method: "PATCH",
          cookie: adminCookie,
          json: { keyingiQiyoslov: addDays(eski, 365), holat: "konservatsiyada" },
        });
        expect(r.status).toBe(500);
        expect(r.headers.get("content-type")).toMatch(/application\/json/);
        expect(r.body.error).toMatch(/kutilmagan xatolik/);
        expect(JSON.stringify(r.body)).not.toMatch(/update|instruments/i);
        expect(await sanoq("calibration_history", sql`instrument_id = ${id}`)).toBe(0);
        const qayta = await api(`/api/instruments/${id}`, { cookie: adminCookie });
        expect(qayta.body.keyingiQiyoslov).toBe(eski);
      } finally {
        await db.execute(sql.raw(`drop trigger if exists sinov_xatosi_t on instruments; drop function if exists sinov_xatosi();`));
      }
    });
  });

  describe("Excel import", () => {
    it("6 000 qatorli fayl (PostgreSQL parametr chegarasidan katta) to'liq saqlanadi", async () => {
      const qatorlar = Array.from({ length: 6000 }, (_, i) => [`Import manometri ${i + 1}`, `IM-${i + 1}`, SEX, UZOQ, 12, "Ishlatilmoqda"]);
      const r = await api("/api/instruments/import", { cookie: adminCookie, form: await exceljsFayl(qatorlar) });
      expect(r.status).toBe(201);
      expect(r.body.imported).toBe(6000);
      expect(await sanoq("instruments", sql`zavod_raqami like 'IM-%'`)).toBe(6000);
    });

    it("o'sha faylni qayta yuklash hech narsa qo'shmaydi", async () => {
      const qatorlar = Array.from({ length: 20 }, (_, i) => [`Import manometri ${i + 1}`, `IM-${i + 1}`, SEX, UZOQ, 12, ""]);
      const r = await api("/api/instruments/import", { cookie: adminCookie, form: await exceljsFayl(qatorlar) });
      expect(r.status).toBe(400);
      expect(r.body.errors).toHaveLength(20);
    });

    it("xato qatorlar o'tkazib yuboriladi, to'g'rilari saqlanadi", async () => {
      const r = await api("/api/instruments/import", {
        cookie: adminCookie,
        form: await exceljsFayl([
          ["Yaxshi qator", "Y-1", SEX, UZOQ, "", ""],
          ["Sexi yo'q", "Y-2", "Mavjud bo'lmagan sex", UZOQ, "", ""],
          ["Sanasi xato", "Y-3", SEX, "2027-02-30", "", ""],
          ["Holati xato", "Y-4", SEX, UZOQ, "", "buzilgan"],
          ["Faylda takror", "Y-5", SEX, UZOQ, "", ""],
          ["faylda takror ", "y-5", SEX, UZOQ, "", ""],
        ]),
      });
      expect(r.status).toBe(201);
      expect(r.body.imported).toBe(2);
      expect(r.body.skipped).toBe(4);
      expect(r.body.duplicates).toBe(1);
    });

    it("bir vaqtdagi ikkita bir xil import faylni ikki marta yozmaydi", async () => {
      const qatorlar = Array.from({ length: 300 }, (_, i) => [`Parallel import ${i + 1}`, `PI-${i + 1}`, SEX, UZOQ, "", ""]);
      const [a, b] = await Promise.all([
        api("/api/instruments/import", { cookie: adminCookie, form: await exceljsFayl(qatorlar) }),
        api("/api/instruments/import", { cookie: adminCookie, form: await exceljsFayl(qatorlar) }),
      ]);
      expect([a.status, b.status].sort()).toEqual([201, 400]);
      expect(await sanoq("instruments", sql`zavod_raqami like 'PI-%'`)).toBe(300);
    });
  });

  describe("statistika, reja va sahifalash", () => {
    it("statistika va reja to'liq ro'yxatdan hisoblangan natija bilan mos", async () => {
      const bugun = todayInTz();
      // Har xil holatdagi asboblar.
      await api("/api/instruments", { cookie: adminCookie, json: asbob("O'tgan asbob", "S-1", addDays(bugun, -5)) });
      await api("/api/instruments", { cookie: adminCookie, json: asbob("Yaqin asbob", "S-2", addDays(bugun, 10)) });
      await api("/api/instruments", { cookie: adminCookie, json: asbob("Uzoq asbob", "S-3", addDays(bugun, 500)) });
      const k = await api("/api/instruments", { cookie: adminCookie, json: asbob("Konserv asbob", "S-4", addDays(bugun, -50)) });
      await api(`/api/instruments/${k.body.id}`, { method: "PATCH", cookie: adminCookie, json: { holat: "konservatsiyada" } });

      const hammasi = (await api("/api/instruments", { cookie: adminCookie })).body as any[];
      const soni = (s: string) => hammasi.filter((i) => i.status === s).length;

      const st = (await api("/api/instruments/statistics", { cookie: adminCookie })).body;
      expect(st).toMatchObject({
        total: hammasi.length,
        active: soni("active"),
        dueSoon: soni("due_soon"),
        overdue: soni("overdue"),
        konservatsiya: soni("konservatsiya"),
      });
      expect(st.createdByMonth).toHaveLength(12);
      expect(st.createdByMonth[11]).toEqual({ month: bugun.slice(0, 7), count: hammasi.length });
      const yaqinlar = hammasi
        .filter((i) => i.status === "overdue" || i.status === "due_soon")
        .sort((a, b) => a.qolganKun - b.qolganKun || a.id - b.id)
        .slice(0, 10)
        .map((i) => i.id);
      expect(st.upcoming.map((i: any) => i.id)).toEqual(yaqinlar);
      expect(yaqinlar.slice(0, 2)).toEqual(hammasi.filter((i) => ["S-1", "S-2"].includes(i.zavodRaqami)).map((i) => i.id));

      const plan = (await api("/api/instruments/plan", { cookie: adminCookie })).body;
      const rejada = plan.items.map((i: any) => i.zavodRaqami);
      expect(rejada).toContain("S-1");
      expect(rejada).toContain("S-2");
      expect(rejada).not.toContain("S-3"); // 500 kundan keyin — 12 oydan tashqarida
      expect(rejada).not.toContain("S-4"); // konservatsiya
      expect(plan.items.length + plan.later).toBe(hammasi.length - soni("konservatsiya"));
      expect(plan.sexes).toEqual([SEX]);

      const boshSex = (await api(`/api/instruments/plan?sex=${encodeURIComponent("Yo'q sex")}`, { cookie: adminCookie })).body;
      expect(boshSex.items).toHaveLength(0);
      expect(boshSex.later).toBe(0);
    });

    it("sahifalar hamma asbobni bir martadan qamraydi", async () => {
      const jami = (await api("/api/instruments/summary", { cookie: adminCookie })).body.total as number;
      const idlar = new Set<number>();
      for (let offset = 0; offset < jami; offset += 200) {
        const p = (await api(`/api/instruments/page?limit=200&offset=${offset}`, { cookie: adminCookie })).body;
        expect(p.total).toBe(jami);
        for (const i of p.items) idlar.add(i.id);
      }
      expect(idlar.size).toBe(jami);
      expect((await api("/api/instruments/page?limit=0", { cookie: adminCookie })).status).toBe(400);
    });
  });

  describe("xato javoblari JSON da", () => {
    it("buzuq JSON 400", async () => {
      const r = await api("/api/instruments", { cookie: adminCookie, raw: '{"nomi":' });
      expect(r.status).toBe(400);
      expect(r.body.error).toMatch(/JSON/);
    });
    it("noma'lum API manzili 404 JSON", async () => {
      const r = await api("/api/bunday-manzil-yoq", { cookie: adminCookie });
      expect(r.status).toBe(404);
      expect(r.body.error).toBeTruthy();
    });
    it("fayl o'rniga boshqa maydon 400", async () => {
      const form = new FormData();
      form.append("boshqa", new Blob(["x"]), "x.xlsx");
      const r = await api("/api/instruments/import", { cookie: adminCookie, form });
      expect(r.status).toBe(400);
    });
  });
});
