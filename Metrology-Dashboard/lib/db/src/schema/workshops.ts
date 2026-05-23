import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

export const workshopsTable = pgTable("workshops", {
  name: text("name").primaryKey(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Workshop = typeof workshopsTable.$inferSelect;
