import { defineConfig } from "vitest/config";

// Faqat sof hisob funksiyalari uchun testlar (brauzer va server kerak emas).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
