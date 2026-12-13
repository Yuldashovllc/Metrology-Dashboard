import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// Bilim bazasi: bo'lim xodimlari uchun o'quv va ma'lumot maqolalari
// hamda atamalar lug'ati (o'zbekcha, ruscha, inglizcha).
//
// Yozish faqat admin (bo'lim xodimi), o'qish har bir kirgan foydalanuvchiga.
// O'chirish "yumshoq": arxivlangan_at to'ldiriladi, yozuv bazada qoladi va
// arxivdan qaytarish mumkin. Shu sababli tayyor (dasturga kiritilgan) maqolalar
// o'chirilgandan keyin qayta paydo bo'lmaydi.
//
// tizim_kaliti: dastur bilan birga keladigan boshlang'ich yozuvlar uchun
// doimiy kalit (masalan "qiyoslash-va-kalibrlash"). Xodim qo'shgan yozuvlarda bo'sh.
// Server ishga tushganda kaliti bazada yo'q yozuvlarni qo'shadi, borlariga tegmaydi.

export const BILIM_KATEGORIYALAR = [
  { kalit: "umumiy", nomi: "Umumiy metrologiya va SI" },
  { kalit: "qiyoslash-kalibrlash", nomi: "Qiyoslash va kalibrlash" },
  { kalit: "normativ", nomi: "O'zbekiston normativ hujjatlari" },
  { kalit: "iso-17025", nomi: "ISO/IEC 17025" },
  { kalit: "noaniqlik", nomi: "O'lchash noaniqligi" },
  { kalit: "kipia", nomi: "KIPiA asboblari" },
] as const;

export type BilimKategoriya = (typeof BILIM_KATEGORIYALAR)[number]["kalit"];
export const BILIM_KATEGORIYA_KALITLARI = BILIM_KATEGORIYALAR.map((k) => k.kalit) as readonly string[];

export const maqolalarTable = pgTable("bilim_maqolalar", {
  id: serial("id").primaryKey(),
  sarlavha: text("sarlavha").notNull(),
  kategoriya: text("kategoriya").notNull(),
  // Ro'yxatda ko'rinadigan 1-2 gaplik qisqacha mazmun.
  qisqacha: text("qisqacha"),
  // Asosiy matn: oddiy belgilash (## sarlavha, - ro'yxat, **qalin**, `kod`, | jadval |).
  matn: text("matn").notNull(),
  // Manbalar: har bir qatorda bittadan (hujjat nomi, bandi, havola).
  manbalar: text("manbalar"),
  // Qidiruv uchun kalit so'zlar, vergul bilan.
  teglar: text("teglar"),
  tizimKaliti: text("tizim_kaliti").unique(),
  createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedBy: integer("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  arxivlanganAt: timestamp("arxivlangan_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const atamalarTable = pgTable("bilim_atamalar", {
  id: serial("id").primaryKey(),
  // O'zbekcha atama (lotin yozuvida).
  atama: text("atama").notNull(),
  ruscha: text("ruscha"),
  inglizcha: text("inglizcha"),
  tarif: text("tarif").notNull(),
  manba: text("manba"),
  tizimKaliti: text("tizim_kaliti").unique(),
  createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedBy: integer("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  arxivlanganAt: timestamp("arxivlangan_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Maqola = typeof maqolalarTable.$inferSelect;
export type Atama = typeof atamalarTable.$inferSelect;
