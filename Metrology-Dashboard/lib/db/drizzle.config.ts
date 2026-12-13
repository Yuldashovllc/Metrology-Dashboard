import { defineConfig } from "drizzle-kit";
import path from "path";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  // drizzle-kit yo'lni glob bilan qidiradi, glob esa Windows'dagi teskari slash'ni
  // (C:\Users\...) tushunmaydi. Shuning uchun yo'l har doim "/" bilan beriladi.
  schema: path
    .join(__dirname, "./src/schema/index.ts")
    .split(path.sep)
    .join("/"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
