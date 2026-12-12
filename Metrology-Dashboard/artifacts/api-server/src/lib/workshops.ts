import { sql } from "drizzle-orm";
import { db, workshopsTable, SEXLAR } from "@workspace/db";

// Rasmiy sexlarni "workshops" jadvaliga yozadi (bo'lsa, faqat tartibini yangilaydi).
// Jadvaldagi boshqa eski yozuvlarga tegmaydi.
export async function ensureWorkshops(): Promise<void> {
  await db
    .insert(workshopsTable)
    .values(SEXLAR.map((name, i) => ({ name, sortOrder: i + 1 })))
    .onConflictDoUpdate({ target: workshopsTable.name, set: { sortOrder: sql`excluded.sort_order` } });
}
