import { defineConfig } from "vitest/config";

// Testlar uchun alohida baza: TEST_DATABASE_URL. Ishchi bazaning manzilini
// bermang — API testlari jadvallarni tozalaydi. Baza nomida "test" bo'lmasa,
// testlar ishlamay to'xtaydi (tests/api.test.ts dagi tekshiruv).
// TEST_DATABASE_URL bo'lmasa, faqat hisob-kitob testlari ishlaydi.
const testDb = process.env.TEST_DATABASE_URL ?? "";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // API testlari bitta bazani ishlatadi, shuning uchun fayllar ketma-ket.
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    env: {
      // @workspace/db import paytida DATABASE_URL ni talab qiladi. Baza
      // berilmaganda ulanish ochilmaydi, shuning uchun soxta manzil yetarli.
      DATABASE_URL: testDb || "postgresql://localhost:1/ulanmaydi",
      ADMIN_USERNAME: "testadmin",
      ADMIN_PASSWORD: "test-parol-12345",
      APP_TIMEZONE: "Asia/Tashkent",
      DUE_SOON_DAYS: "30",
      COOKIE_SECURE: "false",
      LOG_LEVEL: "silent",
      NODE_ENV: "test",
    },
  },
});
