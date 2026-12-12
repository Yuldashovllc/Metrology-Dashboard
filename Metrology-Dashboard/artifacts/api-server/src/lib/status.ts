import { ne } from "drizzle-orm";
import { db, instrumentsTable, HOLAT_HISOBDAN_CHIQARILGAN, HOLAT_KONSERVATSIYADA } from "@workspace/db";

// Zavod vaqt mintaqasi. Server qayerda ishlashidan qat'i nazar (Replit — UTC),
// "bugun" va xat yuborish soati shu mintaqa bo'yicha hisoblanadi.
export const APP_TIMEZONE = process.env.APP_TIMEZONE?.trim() || "Asia/Tashkent";

// "Muddati yaqin" chegarasi, kun. Standart 30.
const rawDays = Number(process.env.DUE_SOON_DAYS ?? "30");
export const DUE_SOON_DAYS = Number.isInteger(rawDays) && rawDays >= 1 && rawDays <= 365 ? rawDays : 30;

// Berilgan vaqt mintaqasidagi bugungi sana, YYYY-MM-DD.
export function todayInTz(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function dayNumber(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export type InstrumentStatus = "active" | "due_soon" | "overdue" | "konservatsiya";

// Konservatsiyadagi asbob davriy qiyoslanmaydi: muddat sanaladi, lekin
// "muddati o'tgan" yoki "yaqinlashmoqda" deb hisoblanmaydi va xatga tushmaydi.
export function computeStatus(keyingiQiyoslov: string, holat?: string | null): { status: InstrumentStatus; qolganKun: number } {
  const qolganKun = Math.round(dayNumber(keyingiQiyoslov) - dayNumber(todayInTz()));
  if (holat === HOLAT_KONSERVATSIYADA) return { status: "konservatsiya", qolganKun };
  const status = qolganKun < 0 ? "overdue" : qolganKun <= DUE_SOON_DAYS ? "due_soon" : "active";
  return { status, qolganKun };
}

export function addMonths(ymd: string, months: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

// Hisobdan chiqarilmagan (ishlatilayotgan) asboblar.
export function activeInstruments() {
  return db.select().from(instrumentsTable).where(ne(instrumentsTable.holat, HOLAT_HISOBDAN_CHIQARILGAN));
}
