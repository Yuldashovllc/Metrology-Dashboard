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
import { addMonths, todayInTz } from "../src/lib/status";
import { takrorQulfi } from "../src/lib/takror";
import { HOLAT_NOMLARI } from "../src/lib/import-shablon";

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
    await db.execute(sql`truncate qiyoslash_etalonlari, etalon_qiyoslashlari, etalonlar, calibration_history, requests, instruments, sessions, users, workshops restart identity cascade`);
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
    it("kirish sahifasi uchun ochiq ko'rsatkichlar faqat sonlardan iborat", async () => {
      const yarat = await api("/api/instruments", { cookie: adminCookie, json: asbob("Ochiq sanoq", "OCH-1") });
      expect(yarat.status).toBe(201);
      const r = await api("/api/ochiq/korsatkichlar");
      expect(r.status).toBe(200);
      expect(Object.keys(r.body).sort()).toEqual(
        ["asboblar", "etalonlar", "hujjatlar", "maqolalar", "sexlar", "yaqinKunlar", "yaqinQiyoslov"].sort(),
      );
      for (const v of Object.values(r.body)) expect(Number.isInteger(v)).toBe(true);
      expect(r.body.asboblar).toBeGreaterThanOrEqual(1);
      expect(r.body.sexlar).toBe(SEXLAR.length);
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

    it("saytdagi shablon to'ldirilsa, xatosiz import bo'ladi", async () => {
      const shablon = await fetch(base + "/api/instruments/import/template", { headers: { cookie: adminCookie } });
      expect(shablon.status).toBe(200);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await shablon.arrayBuffer());
      const ws = wb.getWorksheet("Asboblar")!;
      expect(ws.rowCount).toBe(1);
      const sana = (s: string) => new Date(s + "T00:00:00Z");
      // Namuna varag'idagi qatorlar va Excel'da odatda yoziladigan ko'rinishlar.
      const namuna = wb.getWorksheet("Namuna")!;
      namuna.eachRow((r, n) => {
        if (n > 1) ws.addRow((r.values as ExcelJS.CellValue[]).slice(1));
      });
      ws.addRow(["Shablon manometri", "000123", "Полиэтилен", sana(addDays(todayInTz(), 120)), sana(addDays(todayInTz(), -245)), 12, HOLAT_NOMLARI[1], "", "", "", "", "", ""]);
      ws.addRow(["Shablon termometri", "T-77", SEXLAR[3], "", "15.01.2026", "24", "", "TT", "0–150 °C", "1", "", "", "Matn sana"]);
      const buf = await wb.xlsx.writeBuffer();
      const form = new FormData();
      form.append("file", new Blob([buf]), "shablon.xlsx");
      const r = await api("/api/instruments/import", { cookie: adminCookie, form });
      expect(r.status, JSON.stringify(r.body)).toBe(201);
      expect(r.body).toMatchObject({ imported: 5, skipped: 0, errors: [] });
      const q = await db.execute(sql`select zavod_raqami, sex, holat, keyingi_qiyoslov::text as k, mpi_oy from instruments where nomi like 'Shablon%' or zavod_raqami in ('0045871', 'T-505', '123456') order by zavod_raqami`);
      const qatorlar = q.rows as { zavod_raqami: string; sex: string; holat: string; k: string; mpi_oy: number | null }[];
      expect(qatorlar.map((x) => x.zavod_raqami)).toEqual(["000123", "0045871", "123456", "T-505", "T-77"]);
      expect(qatorlar.find((x) => x.zavod_raqami === "0045871")?.k).toBe("2027-11-20");
      expect(qatorlar.find((x) => x.zavod_raqami === "T-77")?.k).toBe("2028-01-15");
      expect(qatorlar.find((x) => x.zavod_raqami === "000123")).toMatchObject({ sex: "Polietilen zavodi", holat: "tamirda" });
      expect(qatorlar.find((x) => x.zavod_raqami === "T-505")?.holat).toBe("konservatsiyada");
      // Boshqa sexlardagi asboblar keyingi testlardagi sex ro'yxatiga xalaqit bermasin.
      await db.execute(sql`delete from instruments where nomi like 'Shablon%' or zavod_raqami in ('0045871', 'T-505', '123456')`);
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

  describe("bosh panel va asboblar jadvali", () => {
    it("panel raqamlari to'liq ro'yxatdan hisoblangan natija bilan mos", async () => {
      const bugun = todayInTz();
      const oyOxiri = (() => {
        const [y, m] = bugun.split("-").map(Number);
        return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
      })();
      await api("/api/instruments", { cookie: adminCookie, json: asbob("Panel bugun", "PN-1", bugun) });
      await api("/api/instruments", { cookie: adminCookie, json: asbob("Panel hafta", "PN-2", addDays(bugun, 7)) });
      await api("/api/instruments", { cookie: adminCookie, json: asbob("Panel o'tgan", "PN-3", addDays(bugun, -400)) });

      const hammasi = (await api("/api/instruments", { cookie: adminCookie })).body as any[];
      const ishda = hammasi.filter((i) => i.status !== "konservatsiya");
      const p = (await api("/api/instruments/panel", { cookie: adminCookie })).body;
      expect(p.bugun).toBe(bugun);
      expect(p.oyOxiri).toBe(oyOxiri);
      expect(p.yaqinKun).toBe(30);
      expect(p.jami).toBe(hammasi.length);
      expect(p.otgan).toBe(hammasi.filter((i) => i.status === "overdue").length);
      expect(p.yaqin).toBe(hammasi.filter((i) => i.status === "due_soon").length);
      expect(p.konservatsiya).toBe(hammasi.filter((i) => i.status === "konservatsiya").length);
      expect(p.buOy).toBe(ishda.filter((i) => i.keyingiQiyoslov.slice(0, 7) === bugun.slice(0, 7)).length);
      expect(p.buOyQolgan).toBe(ishda.filter((i) => i.keyingiQiyoslov >= bugun && i.keyingiQiyoslov <= oyOxiri).length);
      expect(p.hafta).toBe(ishda.filter((i) => i.qolganKun >= 0 && i.qolganKun <= 7).length);
      // Sexlar kesimi umumiy sonlarga qo'shiladi.
      const yigindi = (k: string) => p.sexlar.reduce((n: number, s: any) => n + s[k], 0);
      expect(yigindi("jami")).toBe(p.jami);
      expect(yigindi("otgan")).toBe(p.otgan);
      expect(yigindi("buOy")).toBe(p.buOy);
      // Eng eski muddati o'tgan asbob ro'yxatda birinchi.
      expect(p.otganlar[0].zavodRaqami).toBe("PN-3");
      expect(p.otganlar.length).toBeLessThanOrEqual(5);
      expect(p.haftadagilar.map((i: any) => i.zavodRaqami)).toContain("PN-1");
      expect(p.haftadagilar.every((i: any) => i.qolganKun >= 0 && i.qolganKun <= 7)).toBe(true);
    });

    it("sahifa sana oralig'i, asbob holati va tartib bo'yicha saralaydi", async () => {
      const bugun = todayInTz();
      const dan = addDays(bugun, 1);
      const gacha = addDays(bugun, 7);
      const hammasi = (await api("/api/instruments", { cookie: adminCookie })).body as any[];
      const kutilgan = hammasi.filter((i) => i.keyingiQiyoslov >= dan && i.keyingiQiyoslov <= gacha);
      const r = await api(`/api/instruments/page?limit=200&offset=0&dan=${dan}&gacha=${gacha}`, { cookie: adminCookie });
      expect(r.status).toBe(200);
      expect(r.body.total).toBe(kutilgan.length);
      expect(r.body.items.map((i: any) => i.zavodRaqami)).toContain("PN-2");
      expect(r.body.items.map((i: any) => i.zavodRaqami)).not.toContain("PN-1");

      const konserv = (await api("/api/instruments/page?limit=200&offset=0&holat=konservatsiyada", { cookie: adminCookie })).body;
      expect(konserv.total).toBe(hammasi.filter((i) => i.holat === "konservatsiyada").length);
      expect(konserv.items.every((i: any) => i.holat === "konservatsiyada")).toBe(true);

      const teskari = (await api("/api/instruments/page?limit=5&offset=0&tartib=-muddat", { cookie: adminCookie })).body;
      const eng = [...hammasi].sort((a, b) => b.keyingiQiyoslov.localeCompare(a.keyingiQiyoslov))[0];
      expect(teskari.items[0].keyingiQiyoslov).toBe(eng.keyingiQiyoslov);

      const nomlar = (await api("/api/instruments/page?limit=50&offset=0&tartib=nomi&search=panel", { cookie: adminCookie })).body;
      const n = nomlar.items.map((i: any) => i.nomi.toLowerCase());
      expect(n).toEqual([...n].sort());

      expect((await api("/api/instruments/page?limit=10&dan=2026-13-01", { cookie: adminCookie })).status).toBe(400);
      expect((await api(`/api/instruments/page?limit=10&dan=${gacha}&gacha=${dan}`, { cookie: adminCookie })).status).toBe(400);
      expect((await api("/api/instruments/page?limit=10&holat=yoq", { cookie: adminCookie })).status).toBe(400);
      expect((await api("/api/instruments/page?limit=10&tartib=narx", { cookie: adminCookie })).status).toBe(400);
    });

    it("Excel eksport jadvaldagi filtrlar bilan bir xil qatorlarni beradi", async () => {
      const bugun = todayInTz();
      const dan = addDays(bugun, 1);
      const gacha = addDays(bugun, 7);
      const sahifa = (await api(`/api/instruments/page?limit=200&offset=0&dan=${dan}&gacha=${gacha}`, { cookie: adminCookie })).body;
      const res = await fetch(`${base}/api/instruments/export?dan=${dan}&gacha=${gacha}`, { headers: { cookie: adminCookie } });
      expect(res.status).toBe(200);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await res.arrayBuffer());
      const ws = wb.worksheets[0];
      expect(ws.rowCount - 1).toBe(sahifa.total);
      expect((await api("/api/instruments/export?holat=yoq", { cookie: adminCookie })).status).toBe(400);
    });
  });

  describe("etalonlar registri", () => {
    const bugun = () => todayInTz();
    let e1 = 0; // muddatlari orasida uzilish bor
    let e2 = 0; // keyin yaroqsiz deb topiladi
    let asbobId = 0;

    function etalon(nomi: string, zavodRaqami: string, sana: string, amalQilishMuddati?: string, qoshimcha: Record<string, unknown> = {}) {
      return { nomi, zavodRaqami, kattalik: "Bosim", sana, amalQilishMuddati, guvohnomaRaqami: `G-${zavodRaqami}`, ...qoshimcha };
    }

    it("etalon qo'shiladi, takror 409, ko'ruvchi qo'sha olmaydi", async () => {
      const r = await api("/api/etalonlar", {
        cookie: adminCookie,
        json: etalon("Bosim kalibratori Метран-517", "E-1", addDays(bugun(), -400), addDays(bugun(), -35)),
      });
      expect(r.status).toBe(201);
      e1 = r.body.id;
      expect(r.body.status).toBe("overdue");
      expect(r.body.oxirgiQiyoslov).toBe(addDays(bugun(), -400));

      const takror = await api("/api/etalonlar", {
        cookie: adminCookie,
        json: etalon("  bosim kalibratori метран-517 ", "e-1", addDays(bugun(), -10), addDays(bugun(), 300)),
      });
      expect(takror.status).toBe(409);

      const c = await kirish("kuzatuvchi", "kuzatuvchi-parol-1");
      expect((await api("/api/etalonlar", { cookie: c })).status).toBe(200);
      expect((await api("/api/etalonlar", { cookie: c, json: etalon("Ruxsatsiz", "E-X", bugun(), addDays(bugun(), 10)) })).status).toBe(403);
    });

    it("muddat berilmasa MPI dan hisoblanadi, ikkalasi ham bo'lmasa 400", async () => {
      const yoq = await api("/api/etalonlar", { cookie: adminCookie, json: etalon("Muddatsiz", "E-0", addDays(bugun(), -5)) });
      expect(yoq.status).toBe(400);
      const sana = addDays(bugun(), -200);
      const r = await api("/api/etalonlar", { cookie: adminCookie, json: etalon("Termometr etaloni", "E-2", sana, undefined, { mpiOy: 12 }) });
      expect(r.status).toBe(201);
      e2 = r.body.id;
      expect(r.body.keyingiQiyoslov).toBe(addMonths(sana, 12));
      expect(r.body.status).toBe("active");
    });

    it("yangi qiyoslash yozuvi kartani yangilaydi; yagona yozuvni o'chirib bo'lmaydi", async () => {
      const q = await api(`/api/etalonlar/${e1}/qiyoslashlar`, {
        cookie: adminCookie,
        json: { sana: addDays(bugun(), -30), amalQilishMuddati: addDays(bugun(), 335), guvohnomaRaqami: "G-E-1-2" },
      });
      expect(q.status).toBe(201);
      expect(q.body.etalon.status).toBe("active");
      expect(q.body.etalon.keyingiQiyoslov).toBe(addDays(bugun(), 335));
      expect(q.body.etalon.guvohnomaRaqami).toBe("G-E-1-2");

      const yozuvlar = (await api(`/api/etalonlar/${e2}/qiyoslashlar`, { cookie: adminCookie })).body;
      expect(yozuvlar).toHaveLength(1);
      const del = await api(`/api/etalonlar/${e2}/qiyoslashlar/${yozuvlar[0].id}`, { method: "DELETE", cookie: adminCookie });
      expect(del.status).toBe(409);
    });

    it("tanlov ro'yxati berilgan kunda yaroqlilikni ko'rsatadi", async () => {
      const uzilishda = (await api(`/api/etalonlar?sana=${addDays(bugun(), -33)}`, { cookie: adminCookie })).body as any[];
      expect(uzilishda.find((e) => e.id === e1).yaroqliEdi).toBe(false);
      expect(uzilishda.find((e) => e.id === e2).yaroqliEdi).toBe(true);
      const bugungi = (await api(`/api/etalonlar?sana=${bugun()}`, { cookie: adminCookie })).body as any[];
      expect(bugungi.find((e) => e.id === e1).yaroqliEdi).toBe(true);
      expect((await api("/api/etalonlar?sana=2026-02-30", { cookie: adminCookie })).status).toBe(400);
    });

    it("asbob yaroqli etalon bilan qiyoslanadi: sana, tarix va bog'lanish saqlanadi", async () => {
      const a = await api("/api/instruments", { cookie: adminCookie, json: { ...asbob("Etalon bilan manometr", "EM-1", addDays(bugun(), 5)), mpiOy: 12 } });
      asbobId = a.body.id;
      const sana = addDays(bugun(), -50);
      const r = await api(`/api/instruments/${asbobId}/qiyoslash`, {
        cookie: adminCookie,
        json: { sana, etalonIds: [e2], guvohnomaRaqami: "Q-77" },
      });
      expect(r.status).toBe(201);
      expect(r.body.keyingiQiyoslov).toBe(addMonths(sana, 12));
      expect(r.body.ogohlantirishlar).toEqual([]);

      const karta = (await api(`/api/instruments/${asbobId}`, { cookie: adminCookie })).body;
      expect(karta.oxirgiQiyoslov).toBe(sana);
      expect(karta.guvohnomaRaqami).toBe("Q-77");
      const tarix = (await api(`/api/instruments/${asbobId}/history`, { cookie: adminCookie })).body;
      expect(tarix).toHaveLength(1);
      expect(tarix[0].yangiSana).toBe(addMonths(sana, 12));
      const bog = (await api(`/api/instruments/${asbobId}/etalonlar`, { cookie: adminCookie })).body;
      expect(bog).toEqual([expect.objectContaining({ historyId: tarix[0].id, etalonId: e2, yaroqliEdi: true })]);
    });

    it("qiyoslash kuni muddati o'tgan etalon: tasdiqsiz 409, sababsiz 400, sabab bilan saqlanadi va belgilanadi", async () => {
      const oldin = await sanoq("calibration_history", sql`instrument_id = ${asbobId}`);
      const sana = addDays(bugun(), -33);
      const yuborish = (tasdiq: boolean, ogohlantirishSababi?: string) =>
        api(`/api/instruments/${asbobId}/qiyoslash`, {
          cookie: adminCookie,
          json: { sana, keyingiQiyoslov: addDays(sana, 365), etalonIds: [e1, e2], ogohlantirishniTasdiqlash: tasdiq, ogohlantirishSababi },
        });
      const r = await yuborish(false);
      expect(r.status).toBe(409);
      expect(r.body.ogohlantirishlar.map((o: any) => o.etalonId)).toEqual([e1]);
      expect(await sanoq("calibration_history", sql`instrument_id = ${asbobId}`)).toBe(oldin);

      // Tasdiq bor, lekin sabab yo'q yoki juda qisqa: saqlanmaydi.
      expect((await yuborish(true)).status).toBe(400);
      expect((await yuborish(true, "  ok  ")).status).toBe(400);
      expect(await sanoq("calibration_history", sql`instrument_id = ${asbobId}`)).toBe(oldin);

      const sabab = "Eski qog'oz jurnaldan kiritildi, 2025-yil";
      const t = await yuborish(true, sabab);
      expect(t.status).toBe(201);
      expect(t.body.ogohlantirishlar).toHaveLength(1);
      expect(t.body.ogohlantirishSababi).toBe(sabab);
      const bog = (await api(`/api/instruments/${asbobId}/etalonlar`, { cookie: adminCookie })).body as any[];
      const bu = bog.filter((b) => b.historyId === t.body.historyId);
      expect(bu.find((b) => b.etalonId === e1).yaroqliEdi).toBe(false);
      expect(bu.find((b) => b.etalonId === e2).yaroqliEdi).toBe(true);
      expect(bu.every((b) => b.ogohlantirishSababi === sabab)).toBe(true);
      // Oldingi oddiy qiyoslash belgilanmagan.
      expect(bog.filter((b) => b.historyId !== t.body.historyId).every((b) => b.ogohlantirishSababi === null)).toBe(true);

      const foyd = (await api(`/api/etalonlar/${e1}/foydalanish`, { cookie: adminCookie })).body;
      expect(foyd.items.find((i: any) => i.historyId === t.body.historyId).ogohlantirishSababi).toBe(sabab);

      // Tekshiruv ro'yxati: faqat sabab bilan saqlangan yozuv, hamma ko'ra oladi.
      const audit = await api("/api/etalonlar/ogohlantirishli", { cookie: await kirish("kuzatuvchi", "kuzatuvchi-parol-1") });
      expect(audit.status).toBe(200);
      expect(audit.body).toEqual([
        expect.objectContaining({ historyId: t.body.historyId, instrumentId: asbobId, qiyoslashSanasi: sana, ogohlantirishSababi: sabab }),
      ]);
      expect(audit.body[0].etalonlar).toContain("E-1");
      expect(audit.body[0].etalonlar).toContain("E-2");
    });

    it("oxirgi qiyoslashdan oldingi sana, kelajak sana va hisobdan chiqarilgan etalon rad etiladi", async () => {
      const eski = await api(`/api/instruments/${asbobId}/qiyoslash`, {
        cookie: adminCookie,
        json: { sana: addDays(bugun(), -60), etalonIds: [] },
      });
      expect(eski.status).toBe(400);
      const kelajak = await api(`/api/instruments/${asbobId}/qiyoslash`, { cookie: adminCookie, json: { sana: addDays(bugun(), 1) } });
      expect(kelajak.status).toBe(400);

      const e3 = (await api("/api/etalonlar", { cookie: adminCookie, json: etalon("Arxiv etaloni", "E-3", addDays(bugun(), -10), addDays(bugun(), 300)) })).body.id;
      expect((await api(`/api/etalonlar/${e3}`, { method: "DELETE", cookie: adminCookie })).status).toBe(204);
      const r = await api(`/api/instruments/${asbobId}/qiyoslash`, { cookie: adminCookie, json: { sana: bugun(), etalonIds: [e3] } });
      expect(r.status).toBe(400);
      expect(r.body.error).toMatch(/hisobdan chiqarilgan/);
      const ro = (await api("/api/etalonlar", { cookie: adminCookie })).body as any[];
      expect(ro.map((e) => e.id)).not.toContain(e3);
      expect((await api("/api/etalonlar?arxiv=1", { cookie: adminCookie })).body.map((e: any) => e.id)).toEqual([e3]);
      expect((await api(`/api/etalonlar/${e3}/restore`, { method: "POST", cookie: adminCookie })).body.holat).toBe("ishlatilmoqda");
    });

    it("yaroqsiz natija etalonni yaroqsiz qiladi va shubhali qiyoslashlar boshlanadigan sanani beradi", async () => {
      const q = await api(`/api/etalonlar/${e2}/qiyoslashlar`, {
        cookie: adminCookie,
        json: { sana: addDays(bugun(), -10), natija: "yaroqsiz", guvohnomaRaqami: "Yaroqsizlik bildirishnomasi 5" },
      });
      expect(q.status).toBe(201);
      expect(q.body.etalon.status).toBe("yaroqsiz");
      expect(q.body.yozuv.amalQilishMuddati).toBeNull();

      // Eski guvohnoma muddati hali tugamagan bo'lsa ham, yaroqsiz natijadan keyin yaroqsiz.
      const keyin = (await api(`/api/etalonlar?sana=${addDays(bugun(), -5)}`, { cookie: adminCookie })).body as any[];
      expect(keyin.find((e) => e.id === e2).yaroqliEdi).toBe(false);

      const f = (await api(`/api/etalonlar/${e2}/foydalanish`, { cookie: adminCookie })).body;
      expect(f.shubhaliDan).toBe(addDays(bugun(), -200));
      expect(f.items).toHaveLength(2);
      expect(f.items.every((i: any) => i.yaroqliEdi === true)).toBe(true);

      const s = (await api("/api/etalonlar/summary", { cookie: adminCookie })).body;
      expect(s).toMatchObject({ total: 3, active: 2, yaroqsiz: 1, overdue: 0 });
    });

    it("qiyoslash yozuvini o'chirsa, karta oldingi yozuvdan qayta hisoblanadi", async () => {
      const yozuvlar = (await api(`/api/etalonlar/${e2}/qiyoslashlar`, { cookie: adminCookie })).body as any[];
      const yaroqsiz = yozuvlar.find((y) => y.natija === "yaroqsiz");
      expect((await api(`/api/etalonlar/${e2}/qiyoslashlar/${yaroqsiz.id}`, { method: "DELETE", cookie: adminCookie })).status).toBe(204);
      const e = (await api(`/api/etalonlar/${e2}`, { cookie: adminCookie })).body;
      expect(e.status).toBe("active");
      expect(e.oxirgiNatija).toBe("yaroqli");
      expect(e.foydalanishSoni).toBe(2);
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
