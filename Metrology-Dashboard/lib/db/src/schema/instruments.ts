import { pgTable, text, serial, timestamp, date, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const instrumentsTable = pgTable("instruments", {
  id: serial("id").primaryKey(),
  nomi: text("nomi").notNull(),
  zavodRaqami: text("zavod_raqami").notNull(),
  keyingiQiyoslov: date("keyingi_qiyoslov").notNull(),
  sex: text("sex").notNull(),
  izoh: text("izoh"),
  // Asbob kartasi (hammasi ixtiyoriy).
  turi: text("turi"),
  diapazon: text("diapazon"),
  aniqlikSinfi: text("aniqlik_sinfi"),
  oxirgiQiyoslov: date("oxirgi_qiyoslov"),
  mpiOy: integer("mpi_oy"),
  guvohnomaRaqami: text("guvohnoma_raqami"),
  tashkilot: text("tashkilot"),
  // Holat: "ishlatilmoqda", "tamirda", "konservatsiyada" yoki "hisobdan_chiqarilgan".
  // O'chirish o'rniga asbob hisobdan chiqariladi, tarixi saqlanadi.
  holat: text("holat").notNull().default("ishlatilmoqda"),
  hisobdanChiqarilganAt: timestamp("hisobdan_chiqarilgan_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [
  // Ro'yxat holat bo'yicha ajratiladi va keyingi qiyoslov sanasi bo'yicha tartiblanadi.
  index("instruments_holat_keyingi_idx").on(t.holat, t.keyingiQiyoslov),
  index("instruments_sex_idx").on(t.sex),
]);

export const HOLAT_ISHLATILMOQDA = "ishlatilmoqda";
export const HOLAT_TAMIRDA = "tamirda";
export const HOLAT_KONSERVATSIYADA = "konservatsiyada";
export const HOLAT_HISOBDAN_CHIQARILGAN = "hisobdan_chiqarilgan";
// Foydalanuvchi formada tanlay oladigan holatlar. Hisobdan chiqarish alohida amal.
export const TANLANADIGAN_HOLATLAR = [HOLAT_ISHLATILMOQDA, HOLAT_TAMIRDA, HOLAT_KONSERVATSIYADA] as const;

export const insertInstrumentSchema = createInsertSchema(instrumentsTable).omit({
  id: true,
  holat: true,
  hisobdanChiqarilganAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInstrument = z.infer<typeof insertInstrumentSchema>;
export type Instrument = typeof instrumentsTable.$inferSelect;
