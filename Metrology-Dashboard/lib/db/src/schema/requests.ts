import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { instrumentsTable } from "./instruments";

// So'rovlar (zayavkalar): sex vakili qiyoslov, kalibrlash yoki ta'mir uchun
// so'rov yuboradi, bo'lim xodimi holatini o'zgartiradi.
//
// turi:   "qiyoslov" | "kalibrlash" | "tamir" | "boshqa"
// holati: "yangi" | "qabul" | "bajarildi" | "rad"
export const requestsTable = pgTable("requests", {
  id: serial("id").primaryKey(),
  turi: text("turi").notNull(),
  asbobNomi: text("asbob_nomi").notNull(),
  zavodRaqami: text("zavod_raqami"),
  instrumentId: integer("instrument_id").references(() => instrumentsTable.id, { onDelete: "set null" }),
  sex: text("sex").notNull(),
  aloqa: text("aloqa"),
  izoh: text("izoh"),
  holati: text("holati").notNull().default("yangi"),
  javob: text("javob"),
  createdBy: integer("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type ServiceRequest = typeof requestsTable.$inferSelect;
export const REQUEST_TYPES = ["qiyoslov", "kalibrlash", "tamir", "boshqa"] as const;
export const REQUEST_STATUSES = ["yangi", "qabul", "bajarildi", "rad"] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
