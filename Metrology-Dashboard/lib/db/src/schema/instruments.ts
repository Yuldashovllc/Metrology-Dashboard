import { pgTable, text, serial, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const instrumentsTable = pgTable("instruments", {
  id: serial("id").primaryKey(),
  nomi: text("nomi").notNull(),
  zavodRaqami: text("zavod_raqami").notNull(),
  keyingiQiyoslov: date("keyingi_qiyoslov").notNull(),
  sex: text("sex").notNull(),
  izoh: text("izoh"),
  // Holat: "ishlatilmoqda" yoki "hisobdan_chiqarilgan". O'chirish o'rniga
  // asbob hisobdan chiqariladi, tarixi saqlanadi.
  holat: text("holat").notNull().default("ishlatilmoqda"),
  hisobdanChiqarilganAt: timestamp("hisobdan_chiqarilgan_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const HOLAT_ISHLATILMOQDA = "ishlatilmoqda";
export const HOLAT_HISOBDAN_CHIQARILGAN = "hisobdan_chiqarilgan";

export const insertInstrumentSchema = createInsertSchema(instrumentsTable).omit({
  id: true,
  holat: true,
  hisobdanChiqarilganAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInstrument = z.infer<typeof insertInstrumentSchema>;
export type Instrument = typeof instrumentsTable.$inferSelect;
