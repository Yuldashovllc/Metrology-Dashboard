import { and, asc, desc, eq, ne, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import { instrumentsTable, HOLAT_HISOBDAN_CHIQARILGAN, HOLAT_KONSERVATSIYADA } from "@workspace/db";
import { DUE_SOON_DAYS, todayInTz, type InstrumentStatus } from "./status";

// Ro'yxat filtrlari endi bazada bajariladi: server butun jadvalni xotiraga
// yuklab, keyin saralamaydi. Holat qoidasi lib/status.ts dagi computeStatus
// bilan bir xil bo'lishi shart.

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// Kirill harflarining katta-kichik juftlari (rus, o'zbek, qoraqalpoq/qozoq).
// Bazaning tili (locale) "C" bo'lsa, PostgreSQL lower() kirill harflarini
// kichraytirmaydi. Shuning uchun ularni translate() bilan o'zimiz almashtiramiz,
// lotin harflarini esa lower() har qanday tilda to'g'ri kichraytiradi.
export const KATTA_KIRILL = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯЎҚҒҲӘӨҮҰҢҺІ";
export const KICHIK_KIRILL = "абвгдеёжзийклмнопрстуфхцчшщъыьэюяўқғҳәөүұңһі";

export function kichik(col: SQLWrapper) {
  return sql`lower(translate(${col}, ${KATTA_KIRILL}, ${KICHIK_KIRILL}))`;
}

// LIKE uchun naqsh: %, _ va \ belgilari oddiy belgi sifatida qidiriladi.
export function likeNaqsh(search: string): string {
  return `%${search.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export type Filtr = {
  status?: InstrumentStatus;
  search?: string;
  sex?: string;
  // Keyingi qiyoslash sanasi oralig'i (YYYY-MM-DD, ikkala chegara ham kiradi).
  dan?: string;
  gacha?: string;
  // Asbobning o'z holati: ishlatilmoqda, tamirda, konservatsiyada.
  holat?: string;
};

// Asboblar jadvali uchun qo'shimcha filtrlar va tartib (OpenAPI dagi asosiy
// parametrlardan tashqari). Noto'g'ri qiymat bo'lsa xato matni qaytadi.
export const ASBOB_HOLATLARI = ["ishlatilmoqda", "tamirda", "konservatsiyada"] as const;
export const TARTIBLAR = ["muddat", "-muddat", "nomi", "-nomi", "sex", "-sex", "zavod", "-zavod"] as const;
export type Tartib = (typeof TARTIBLAR)[number];

function sanami(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function qoshimchaFiltr(
  q: Record<string, unknown>,
): { error: string } | { filtr: Pick<Filtr, "dan" | "gacha" | "holat">; tartib: Tartib } {
  const matn = (k: string) => (typeof q[k] === "string" ? (q[k] as string).trim() : "");
  const dan = matn("dan");
  const gacha = matn("gacha");
  const holat = matn("holat");
  const tartib = matn("tartib") || "muddat";
  if (dan && !sanami(dan)) return { error: "\"dan\" sanasi YYYY-MM-DD formatida bo'lishi kerak." };
  if (gacha && !sanami(gacha)) return { error: "\"gacha\" sanasi YYYY-MM-DD formatida bo'lishi kerak." };
  if (dan && gacha && dan > gacha) return { error: "\"dan\" sanasi \"gacha\" sanasidan keyin bo'lmasin." };
  if (holat && !(ASBOB_HOLATLARI as readonly string[]).includes(holat)) return { error: "Asbob holati noto'g'ri." };
  if (!(TARTIBLAR as readonly string[]).includes(tartib)) return { error: "Tartib noto'g'ri." };
  return {
    filtr: { dan: dan || undefined, gacha: gacha || undefined, holat: holat || undefined },
    tartib: tartib as Tartib,
  };
}

function statusSharti(status: InstrumentStatus, today: string): SQL {
  const k = instrumentsTable.keyingiQiyoslov;
  const chegara = addDays(today, DUE_SOON_DAYS);
  const konservda = eq(instrumentsTable.holat, HOLAT_KONSERVATSIYADA);
  const ishda = ne(instrumentsTable.holat, HOLAT_KONSERVATSIYADA);
  switch (status) {
    case "konservatsiya":
      return konservda;
    case "overdue":
      return and(ishda, sql`${k} < ${today}::date`)!;
    case "due_soon":
      return and(ishda, sql`${k} >= ${today}::date`, sql`${k} <= ${chegara}::date`)!;
    case "active":
      return and(ishda, sql`${k} > ${chegara}::date`)!;
  }
}

// Hisobdan chiqarilmagan asboblar + tanlangan filtrlar.
export function filtrSharti(f: Filtr, today: string = todayInTz()): SQL {
  const shartlar: SQL[] = [ne(instrumentsTable.holat, HOLAT_HISOBDAN_CHIQARILGAN)];
  if (f.sex) shartlar.push(eq(instrumentsTable.sex, f.sex));
  if (f.holat) shartlar.push(eq(instrumentsTable.holat, f.holat));
  if (f.dan) shartlar.push(sql`${instrumentsTable.keyingiQiyoslov} >= ${f.dan}::date`);
  if (f.gacha) shartlar.push(sql`${instrumentsTable.keyingiQiyoslov} <= ${f.gacha}::date`);
  if (f.status) shartlar.push(statusSharti(f.status, today));
  const s = f.search?.trim();
  if (s) {
    const n = likeNaqsh(s);
    const t = instrumentsTable;
    shartlar.push(sql`(
      ${kichik(t.nomi)} like ${n} escape '\\'
      or ${kichik(t.zavodRaqami)} like ${n} escape '\\'
      or ${kichik(sql`coalesce(${t.turi}, '')`)} like ${n} escape '\\'
      or ${kichik(sql`coalesce(${t.guvohnomaRaqami}, '')`)} like ${n} escape '\\'
    )`);
  }
  return and(...shartlar)!;
}

// Muddati eng yaqin asbob birinchi. id — teng sanalarda tartib o'zgarmasligi uchun.
export const TARTIB = [asc(instrumentsTable.keyingiQiyoslov), asc(instrumentsTable.id)];

// Jadvaldagi ustun bo'yicha tartib. Oxirida doim id, shunda sahifalar orasida
// bir asbob ikki marta chiqmaydi yoki tushib qolmaydi.
export function tartibIfoda(t: Tartib): SQL[] {
  const i = instrumentsTable;
  const yon = t.startsWith("-") ? desc : asc;
  switch (t.replace(/^-/, "")) {
    case "nomi":
      return [yon(kichik(i.nomi)), asc(i.id)];
    case "sex":
      return [yon(i.sex), asc(i.keyingiQiyoslov), asc(i.id)];
    case "zavod":
      return [yon(kichik(i.zavodRaqami)), asc(i.id)];
    default:
      return [yon(i.keyingiQiyoslov), asc(i.id)];
  }
}

// Holatlar bo'yicha sanoq, bitta so'rovda (summary va sexlar uchun).
export function holatSanoqlari(today: string = todayInTz()) {
  const k = instrumentsTable.keyingiQiyoslov;
  const h = instrumentsTable.holat;
  const chegara = addDays(today, DUE_SOON_DAYS);
  return {
    total: sql<number>`count(*)::int`,
    active: sql<number>`(count(*) filter (where ${h} <> ${HOLAT_KONSERVATSIYADA} and ${k} > ${chegara}::date))::int`,
    dueSoon: sql<number>`(count(*) filter (where ${h} <> ${HOLAT_KONSERVATSIYADA} and ${k} >= ${today}::date and ${k} <= ${chegara}::date))::int`,
    overdue: sql<number>`(count(*) filter (where ${h} <> ${HOLAT_KONSERVATSIYADA} and ${k} < ${today}::date))::int`,
  };
}
