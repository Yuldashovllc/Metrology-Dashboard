import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";

// Foydalanuvchilar.
// role: "admin"  — metrologiya bo'limi xodimi, barcha amallar (qo'shish, tahrirlash, o'chirish, import).
//       "viewer" — sex vakili, faqat ko'rish.
export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  fullName: text("full_name"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("viewer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Kirish sessiyalari. Tokenning o'zi emas, faqat SHA-256 xeshi saqlanadi.
export const sessionsTable = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type Session = typeof sessionsTable.$inferSelect;
export type UserRole = "admin" | "viewer";
