// Birliklarni o'zgartirish. Koeffitsientlar: NIST SP 811 (2008), B ilova.

export type BosimBirligi = "Pa" | "kPa" | "MPa" | "bar" | "mbar" | "kgf/cm²" | "atm" | "mmHg" | "mmH₂O" | "psi";

/** 1 birlik necha paskal. */
export const BOSIM_PA: Record<BosimBirligi, number> = {
  Pa: 1,
  kPa: 1e3,
  MPa: 1e6,
  bar: 1e5,
  mbar: 100,
  "kgf/cm²": 98066.5,
  atm: 101325,
  mmHg: 133.322387415,
  "mmH₂O": 9.80665,
  psi: 6894.757293168,
};

export function bosimniOzgartir(qiymat: number, dan: BosimBirligi, ga: BosimBirligi): number {
  return (qiymat * BOSIM_PA[dan]) / BOSIM_PA[ga];
}

export type HaroratBirligi = "°C" | "K" | "°F";

export function haroratniOzgartir(qiymat: number, dan: HaroratBirligi, ga: HaroratBirligi): number {
  const c = dan === "°C" ? qiymat : dan === "K" ? qiymat - 273.15 : ((qiymat - 32) * 5) / 9;
  return ga === "°C" ? c : ga === "K" ? c + 273.15 : (c * 9) / 5 + 32;
}

/** Natijani o'qish uchun: ortiqcha raqamlarsiz, 7 ta muhim raqamgacha. */
export function chiroyli(x: number, muhim = 7): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const s = Number(x.toPrecision(muhim));
  return String(s).replace(".", ",");
}
