// 4–20 mA unifikatsiyalangan tok signali bo'yicha hisoblar.
// Chiziqli bog'lanish: I = Imin + (x − Lo) / (Hi − Lo) · (Imax − Imin).
// NAMUR NE 43 chegaralari: o'lchash signali 3,8 … 20,5 mA, nosozlik signali ≤ 3,6 mA yoki ≥ 21,0 mA.

export const TOK_MIN = 4;
export const TOK_MAX = 20;

export interface Shkala {
  /** Shkala boshi (masalan, 0 MPa) */
  lo: number;
  /** Shkala oxiri (masalan, 1,6 MPa) */
  hi: number;
  /** Signal boshi, mA (odatda 4) */
  imin?: number;
  /** Signal oxiri, mA (odatda 20) */
  imax?: number;
}

function tekshir(s: Shkala) {
  const imin = s.imin ?? TOK_MIN;
  const imax = s.imax ?? TOK_MAX;
  if (!Number.isFinite(s.lo) || !Number.isFinite(s.hi) || s.lo === s.hi) {
    throw new Error("Shkala boshi va oxiri har xil son bo'lishi kerak.");
  }
  if (!(imax > imin)) throw new Error("Signal oxiri boshidan katta bo'lishi kerak.");
  return { imin, imax };
}

/** Tokdan o'lchanayotgan kattalik qiymati. */
export function tokdanQiymat(tok: number, s: Shkala): number {
  const { imin, imax } = tekshir(s);
  return s.lo + ((tok - imin) / (imax - imin)) * (s.hi - s.lo);
}

/** Kattalik qiymatidan kutilgan tok, mA. */
export function qiymatdanTok(x: number, s: Shkala): number {
  const { imin, imax } = tekshir(s);
  return imin + ((x - s.lo) / (s.hi - s.lo)) * (imax - imin);
}

/** Shkala foizi (0 … 100 %). */
export function shkalaFoizi(x: number, s: Shkala): number {
  tekshir(s);
  return ((x - s.lo) / (s.hi - s.lo)) * 100;
}

/**
 * Keltirilgan xatolik (приведённая погрешность), shkala diapazoniga nisbatan, %:
 * γ = (o'lchangan tok − kutilgan tok) / (Imax − Imin) · 100.
 */
export function keltirilganXatolikFoiz(olchanganTok: number, etalonQiymat: number, s: Shkala): number {
  const { imin, imax } = tekshir(s);
  return ((olchanganTok - qiymatdanTok(etalonQiymat, s)) / (imax - imin)) * 100;
}

export type SignalHolati = "nosozlik-past" | "toyingan-past" | "normal" | "toyingan-yuqori" | "nosozlik-yuqori";

/** NAMUR NE 43 bo'yicha signal holati (faqat 4–20 mA uchun). */
export function ne43Holati(tok: number): SignalHolati {
  if (tok <= 3.6) return "nosozlik-past";
  if (tok < 4) return "toyingan-past";
  if (tok <= 20) return "normal";
  if (tok < 21) return "toyingan-yuqori";
  return "nosozlik-yuqori";
}

export const NE43_NOMI: Record<SignalHolati, string> = {
  "nosozlik-past": "Nosozlik signali (≤ 3,6 mA)",
  "toyingan-past": "Shkaladan past (3,6 … 4 mA)",
  normal: "Shkala ichida (4 … 20 mA)",
  "toyingan-yuqori": "Shkaladan yuqori (20 … 21 mA)",
  "nosozlik-yuqori": "Nosozlik signali (≥ 21 mA)",
};
