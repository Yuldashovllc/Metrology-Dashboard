import { ne } from "drizzle-orm";
import { db, instrumentsTable, HOLAT_HISOBDAN_CHIQARILGAN } from "@workspace/db";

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

export function computeStatus(keyingiQiyoslov: string): { status: "active" | "due_soon" | "overdue"; qolganKun: number } {
  const qolganKun = Math.round(dayNumber(keyingiQiyoslov) - dayNumber(todayInTz()));
  const status = qolganKun < 0 ? "overdue" : qolganKun <= DUE_SOON_DAYS ? "due_soon" : "active";
  return { status, qolganKun };
}

// Hisobdan chiqarilmagan (ishlatilayotgan) asboblar.
export function activeInstruments() {
  return db.select().from(instrumentsTable).where(ne(instrumentsTable.holat, HOLAT_HISOBDAN_CHIQARILGAN));
}
