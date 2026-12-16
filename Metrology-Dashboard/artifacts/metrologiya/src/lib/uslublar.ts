import type { UslubVarianti } from "@/uslublar/turi";

// src/uslublar/*/index.tsx dagi barcha dizayn variantlarini yig'adi.
// Vite ularni build vaqtida topadi; papka bo'lmasa ro'yxat bo'sh bo'ladi.
const modullar = import.meta.glob<{ default: UslubVarianti }>("../uslublar/*/index.tsx", {
  eager: true,
});
// Variantlarning CSS fayllari (ranglar va ko'rinish qoidalari).
import.meta.glob("../uslublar/*/uslub.css", { eager: true });

export const VARIANTLAR: UslubVarianti[] = Object.values(modullar)
  .map((m) => m.default)
  .sort((a, b) => (a.tartib ?? 0) - (b.tartib ?? 0) || a.nom.localeCompare(b.nom));

export function variantTop(nom: string): UslubVarianti | undefined {
  return VARIANTLAR.find((v) => v.nom === nom);
}
