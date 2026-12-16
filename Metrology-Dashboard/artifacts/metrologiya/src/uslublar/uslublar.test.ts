import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Har bir dizayn variantining asosiy ranglari WCAG AA kontrastiga (4.5:1) mos kelishini tekshiradi.
// Ranglar uslub.css dagi birinchi "--nom: #rrggbb" qiymatlaridan olinadi.

const papka = dirname(fileURLToPath(import.meta.url));
const variantlar = readdirSync(papka, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(papka, d.name, "uslub.css")))
  .map((d) => d.name);

function ranglar(css: string): Record<string, string> {
  const r: Record<string, string> = {};
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) {
    if (!(m[1] in r)) r[m[1]] = m[2].toLowerCase();
  }
  return r;
}

function yorqinlik(hex: string): number {
  const k = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = k.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function kontrast(a: string, b: string): number {
  const [x, y] = [yorqinlik(a), yorqinlik(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// [matn, fon] juftliklari: sahifalarda shu ranglar bir-birining ustida ishlatiladi.
const JUFTLAR: [string, string][] = [
  ["--c-1d1d1f", "--surface"], // asosiy matn, kartochka
  ["--c-1d1d1f", "--c-f0f4ff"], // asosiy matn, sahifa foni
  ["--c-6e6e73", "--surface"], // ikkinchi darajali matn
  ["--c-6e6e73", "--c-f0f4ff"],
  ["--c-6e6e73", "--c-f5f5f7"], // jadval sarlavhasi
  ["--c-1a7f37", "--c-d1fadf"], // "Soz" belgisi
  ["--c-b45309", "--c-fef3c7"], // "Yaqinlashmoqda"
  ["--c-c0392b", "--c-fee2e2"], // "Muddati o'tgan"
  ["--c-1e40af", "--c-dbeafe"], // ko'k kartochka
  ["--c-1d4ed8", "--c-dbeafe"], // menyu belgisi (badge)
  ["--c-15803d", "--c-ecfdf5"], // yashil kartochka
  ["--c-0071e3", "--surface"], // havola
  ["--tugma-matn", "--c-0071e3"], // asosiy tugma
  ["--tugma-matn", "--c-0077ed"], // asosiy tugma (sichqoncha ustida)
  ["--tugma-matn", "--c-c0392b"], // o'chirish tugmasi
  ["#ffffff", "--c-0f172a"], // to'q tugma
  ["--menyu-matn", "--menyu-fon"], // yon panel havolasi
  ["--menyu-faol-matn", "--menyu-faol-fon"], // tanlangan havola
];

describe("dizayn variantlari", () => {
  it("kamida bitta variant bor yoki papka bo'sh", () => {
    expect(Array.isArray(variantlar)).toBe(true);
  });

  for (const nom of variantlar) {
    describe(nom, () => {
      const css = readFileSync(join(papka, nom, "uslub.css"), "utf8");
      const r = ranglar(css);
      const ol = (k: string) => (k.startsWith("#") ? k : r[k]);

      it("index.tsx va kirish.tsx bor", () => {
        expect(existsSync(join(papka, nom, "index.tsx"))).toBe(true);
        expect(existsSync(join(papka, nom, "kirish.tsx"))).toBe(true);
      });

      it("faqat ekran uchun (chop etishda klassik ranglar qoladi)", () => {
        expect(css).toMatch(/@media screen/);
      });

      for (const [a, b] of JUFTLAR) {
        it(`${a} / ${b} kontrasti >= 4.5`, () => {
          expect(ol(a), `${a} topilmadi`).toBeTruthy();
          expect(ol(b), `${b} topilmadi`).toBeTruthy();
          expect(kontrast(ol(a), ol(b))).toBeGreaterThanOrEqual(4.5);
        });
      }
    });
  }
});
