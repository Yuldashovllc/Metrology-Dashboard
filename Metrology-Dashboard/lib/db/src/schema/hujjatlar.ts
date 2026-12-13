import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// Hujjatlar kutubxonasi: bo'lim ishlatadigan normativ va texnik hujjatlar ro'yxati
// (qonunlar, qarorlar, standartlar, xalqaro qo'llanmalar, ichki yo'riqnomalar).
// Har bir hujjat uchun turi, holati, nashri va rasmiy manbada qachon tekshirilgani saqlanadi.
// Hujjat matnining o'zi saqlanmaydi: faqat havola (rasmiy manba).
//
// Yozish faqat admin (bo'lim xodimi), o'qish har bir kirgan foydalanuvchiga.
// O'chirish "yumshoq" (arxivlangan_at). tizim_kaliti: dastur bilan keladigan
// boshlang'ich yozuvlar kaliti; arxivlangan boshlang'ich yozuv qayta qo'shilmaydi.

export const HUJJAT_TURLARI = [
  { kalit: "qonun", nomi: "Qonun" },
  { kalit: "qaror", nomi: "Hukumat qarori" },
  { kalit: "buyruq", nomi: "Agentlik buyrug'i, nizom" },
  { kalit: "ozdst", nomi: "O'z DSt standarti" },
  { kalit: "xalqaro-standart", nomi: "Xalqaro standart (ISO, IEC)" },
  { kalit: "davlatlararo", nomi: "GOST, RMG, MI" },
  { kalit: "qollanma", nomi: "Xalqaro qo'llanma (JCGM, ILAC, OIML, EURAMET)" },
  { kalit: "metodika", nomi: "Qiyoslash yoki o'lchash metodikasi" },
  { kalit: "ichki", nomi: "Korxona ichki hujjati" },
  { kalit: "boshqa", nomi: "Boshqa" },
] as const;

export const HUJJAT_HOLATLARI = [
  { kalit: "amalda", nomi: "Amalda" },
  { kalit: "tekshirilmagan", nomi: "Tekshirilmagan" },
  { kalit: "loyiha", nomi: "Loyiha" },
  { kalit: "bekor", nomi: "Kuchini yo'qotgan" },
] as const;

export const HUJJAT_TURI_KALITLARI = HUJJAT_TURLARI.map((t) => t.kalit) as readonly string[];
export const HUJJAT_HOLATI_KALITLARI = HUJJAT_HOLATLARI.map((t) => t.kalit) as readonly string[];

export const hujjatlarTable = pgTable("hujjatlar", {
  id: serial("id").primaryKey(),
  nomi: text("nomi").notNull(),
  // Raqami va sanasi, masalan "O'RQ-614, 07.04.2020" yoki "ISO/IEC 17025:2017".
  raqami: text("raqami"),
  turi: text("turi").notNull(),
  holati: text("holati").notNull().default("amalda"),
  // Nashr yoki tahrir: "3.0-nashr (2022)", "2024-yil 28-yanvar tahriri" va h.k.
  nashr: text("nashr"),
  // Bo'limda nima uchun ishlatiladi.
  qollanilishi: text("qollanilishi"),
  // Rasmiy manba havolasi (lex.uz, gov.uz, bipm.org ...).
  havola: text("havola"),
  izoh: text("izoh"),
  // Rasmiy manbada oxirgi marta qachon tekshirilgan.
  tekshirilganSana: date("tekshirilgan_sana"),
  tizimKaliti: text("tizim_kaliti").unique(),
  createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedBy: integer("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  arxivlanganAt: timestamp("arxivlangan_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Hujjat = typeof hujjatlarTable.$inferSelect;
