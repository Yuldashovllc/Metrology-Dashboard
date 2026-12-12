// Zavoddagi sexlar ro'yxati (bitta manba).
// Server shu ro'yxatni "workshops" jadvaliga yozadi va formalarga
// /api/workshops/official orqali beradi. Yangi sex qo'shish yoki nomni
// o'zgartirish faqat shu yerda qilinadi.
export const SEXLAR = [
  "Gaz ajratish zavodi",
  "Etilen ishlab chiqarish zavodi",
  "Polietilen zavodi",
  "Polipropilen zavodi",
  "Energiya resurslari bilan ta'minlash zavodi",
] as const;

export type SexNomi = (typeof SEXLAR)[number];

export function isRasmiySex(name: string): boolean {
  return (SEXLAR as readonly string[]).includes(name);
}

// Excel importda kelgan matnni ro'yxatdagi nomga moslash.
// Faqat aniq kalit so'zlar bo'yicha ishlaydi; "1-sex" kabi kodlarni taxmin qilmaydi.
// Tartib muhim: "polietilen" ichida "etilen" bor, shuning uchun u oldin tekshiriladi.
export function normalizeSex(input: string): SexNomi | null {
  const s = input.trim().toLowerCase().replace(/[‘’ʻʼ`]/g, "'");
  if (!s) return null;
  for (const name of SEXLAR) {
    if (name.toLowerCase() === s) return name;
  }
  if (s.includes("polietilen") || s.includes("полиэтилен")) return "Polietilen zavodi";
  if (s.includes("polipropilen") || s.includes("полипропилен")) return "Polipropilen zavodi";
  if (s.includes("etilen") || s.includes("этилен")) return "Etilen ishlab chiqarish zavodi";
  if (s.includes("gaz ajrat") || s.includes("разделен")) return "Gaz ajratish zavodi";
  if (s.includes("energ") || s.includes("энерг")) return "Energiya resurslari bilan ta'minlash zavodi";
  return null;
}
