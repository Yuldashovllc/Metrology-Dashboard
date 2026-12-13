import { pgTable, text, serial, timestamp, date, integer, index, primaryKey } from "drizzle-orm/pg-core";
import { calibrationHistoryTable } from "./history";

// Bo'limning etalonlari (эталоны): ishchi asboblarni qiyoslashda ishlatiladigan
// o'lchash vositalari. Har bir etalonning o'z qiyoslash yozuvlari bor (guvohnomalar),
// shuning uchun "shu kuni etalon yaroqli edimi" degan savolga tarixdan javob beriladi.
// ISO/IEC 17025:2017, 6.4.13: jihoz yozuvlarida qiyoslash sanasi, natijasi va
// keyingi muddati saqlanadi; 6.5: o'lchash natijasining kuzatuvchanligi (traceability).
export const etalonlarTable = pgTable("etalonlar", {
  id: serial("id").primaryKey(),
  nomi: text("nomi").notNull(),
  zavodRaqami: text("zavod_raqami").notNull(),
  // Masalan: "1-razryad ishchi etalon", "standart namuna (GSO)".
  turi: text("turi"),
  // O'lchanadigan kattalik: bosim, harorat, sarf, elektr va h.k.
  kattalik: text("kattalik"),
  diapazon: text("diapazon"),
  // Aniqlik sinfi, ruxsat etilgan xatolik yoki kengaytirilgan noaniqlik (U, k=2), matn ko'rinishida.
  aniqlik: text("aniqlik"),
  inventarRaqami: text("inventar_raqami"),
  // O'lchash vositalari davlat reestridagi tur raqami.
  reestrRaqami: text("reestr_raqami"),
  joylashuv: text("joylashuv"),
  masul: text("masul"),
  mpiOy: integer("mpi_oy"),
  // Quyidagi to'rt maydon eng oxirgi yaroqli qiyoslash yozuvidan olinadi.
  oxirgiQiyoslov: date("oxirgi_qiyoslov"),
  keyingiQiyoslov: date("keyingi_qiyoslov").notNull(),
  guvohnomaRaqami: text("guvohnoma_raqami"),
  tashkilot: text("tashkilot"),
  // Eng so'nggi qiyoslash natijasi: "yaroqli" yoki "yaroqsiz".
  oxirgiNatija: text("oxirgi_natija").notNull().default("yaroqli"),
  // "ishlatilmoqda", "tamirda", "konservatsiyada" yoki "hisobdan_chiqarilgan".
  holat: text("holat").notNull().default("ishlatilmoqda"),
  hisobdanChiqarilganAt: timestamp("hisobdan_chiqarilgan_at", { withTimezone: true }),
  izoh: text("izoh"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [index("etalonlar_holat_keyingi_idx").on(t.holat, t.keyingiQiyoslov)]);

// Etalonning qiyoslash yozuvlari. Yaroqli yozuv [sana; amalQilishMuddati] oralig'ida
// etalonni yaroqli qiladi (oxirgi kun ham kiradi). Yaroqsiz yozuvda muddat bo'lmaydi.
export const etalonQiyoslashlariTable = pgTable("etalon_qiyoslashlari", {
  id: serial("id").primaryKey(),
  etalonId: integer("etalon_id")
    .notNull()
    .references(() => etalonlarTable.id, { onDelete: "cascade" }),
  sana: date("sana").notNull(),
  amalQilishMuddati: date("amal_qilish_muddati"),
  natija: text("natija").notNull().default("yaroqli"),
  guvohnomaRaqami: text("guvohnoma_raqami"),
  tashkilot: text("tashkilot"),
  izoh: text("izoh"),
  changedBy: text("changed_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("etalon_qiyoslashlari_etalon_idx").on(t.etalonId, t.sana)]);

// Ishchi asbob qiyoslanganda qaysi etalonlar ishlatilgani.
// Bitta qiyoslashda bir nechta etalon bo'lishi mumkin (masalan, bosim kalibratori va termometr).
// Etalon o'chirilmaydi (hisobdan chiqariladi), shuning uchun bog'lanish "restrict".
export const qiyoslashEtalonlariTable = pgTable("qiyoslash_etalonlari", {
  historyId: integer("history_id")
    .notNull()
    .references(() => calibrationHistoryTable.id, { onDelete: "cascade" }),
  etalonId: integer("etalon_id")
    .notNull()
    .references(() => etalonlarTable.id, { onDelete: "restrict" }),
}, (t) => [
  primaryKey({ columns: [t.historyId, t.etalonId] }),
  index("qiyoslash_etalonlari_etalon_idx").on(t.etalonId),
]);

export const ETALON_NATIJALARI = ["yaroqli", "yaroqsiz"] as const;
export type EtalonNatija = (typeof ETALON_NATIJALARI)[number];

export type Etalon = typeof etalonlarTable.$inferSelect;
export type EtalonQiyoslash = typeof etalonQiyoslashlariTable.$inferSelect;
