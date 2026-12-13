import { pgTable, serial, integer, date, timestamp, text, index } from "drizzle-orm/pg-core";
import { instrumentsTable } from "./instruments";

export const calibrationHistoryTable = pgTable("calibration_history", {
  id: serial("id").primaryKey(),
  instrumentId: integer("instrument_id")
    .notNull()
    .references(() => instrumentsTable.id, { onDelete: "cascade" }),
  eskiSana: date("eski_sana").notNull(),
  yangiSana: date("yangi_sana").notNull(),
  izoh: text("izoh"),
  // Ishchi asbob qiyoslangan kun ("Qiyoslashni qayd etish" orqali). Oddiy sana
  // o'zgartirishlarida bo'sh. Qaysi etalonlar ishlatilgani: qiyoslash_etalonlari.
  qiyoslashSanasi: date("qiyoslash_sanasi"),
  // Qiyoslash kuni yaroqli bo'lmagan etalon bilan saqlangan bo'lsa, foydalanuvchi
  // yozgan sabab (majburiy). Bo'sh emasligi yozuvni "ogohlantirish bilan" belgilaydi.
  ogohlantirishSababi: text("ogohlantirish_sababi"),
  // Kim o'zgartirgan (login). Eski yozuvlarda bo'sh.
  changedBy: text("changed_by"),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("calibration_history_instrument_idx").on(t.instrumentId)]);

export type CalibrationHistory = typeof calibrationHistoryTable.$inferSelect;
