// O'lchash noaniqligi byudjeti, JCGM 100:2008 (GUM) asosida.
// u_i = |c_i| · a_i / bo'luvchi; u_c = √(Σ u_i²) (GUM 5.1.2, korrelyatsiyasiz); U = k · u_c (GUM 6.2.1).

export type Taqsimot = "normal" | "tekis" | "uchburchak" | "u-shakl";

export interface BudjetQatori {
  nomi: string;
  /** normal: kengaytirilgan noaniqlik yoki standart og'ish; boshqalar: yarim kenglik a */
  qiymat: number;
  taqsimot: Taqsimot;
  /** Faqat "normal" uchun: sertifikatdagi qamrov koeffitsienti (standart og'ish bo'lsa 1) */
  k?: number;
  /** Sezgirlik koeffitsienti c_i (odatda 1) */
  sezgirlik?: number;
}

/** Taqsimot bo'yicha bo'luvchi. */
export function boluvchi(q: Pick<BudjetQatori, "taqsimot" | "k">): number {
  switch (q.taqsimot) {
    case "normal":
      return q.k && q.k > 0 ? q.k : 1;
    case "tekis":
      return Math.sqrt(3); // GUM 4.3.7
    case "uchburchak":
      return Math.sqrt(6); // GUM 4.3.9
    case "u-shakl":
      return Math.sqrt(2); // EA-4/02 M, arksinus taqsimot
  }
}

export const TAQSIMOT_NOMI: Record<Taqsimot, string> = {
  normal: "Normal (sertifikatdan, k bilan)",
  tekis: "To'g'ri burchakli (√3)",
  uchburchak: "Uchburchak (√6)",
  "u-shakl": "U-shakl / arksinus (√2)",
};

export interface BudjetNatija {
  qatorlar: { nomi: string; u: number; ulush: number }[];
  uc: number;
  U: number;
  k: number;
}

export function budjet(qatorlar: BudjetQatori[], k = 2): BudjetNatija {
  if (!(k > 0)) throw new Error("Qamrov koeffitsienti musbat bo'lishi kerak.");
  const u = qatorlar.map((q) => {
    if (!Number.isFinite(q.qiymat) || q.qiymat < 0) throw new Error(`"${q.nomi}": qiymat manfiy bo'lmagan son bo'lishi kerak.`);
    return (Math.abs(q.sezgirlik ?? 1) * q.qiymat) / boluvchi(q);
  });
  const yigindi = u.reduce((s, x) => s + x * x, 0);
  const uc = Math.sqrt(yigindi);
  return {
    qatorlar: qatorlar.map((q, i) => ({ nomi: q.nomi, u: u[i], ulush: yigindi > 0 ? (u[i] * u[i]) / yigindi * 100 : 0 })),
    uc,
    U: k * uc,
    k,
  };
}

/** A turi: takroriy o'lchashlar o'rtachasining standart noaniqligi s/√n (GUM 4.2.3). */
export function aTuri(qiymatlar: number[]): { ortacha: number; s: number; u: number; n: number } {
  const n = qiymatlar.length;
  if (n < 2) throw new Error("A turi uchun kamida 2 ta o'lchash kerak.");
  const ortacha = qiymatlar.reduce((a, b) => a + b, 0) / n;
  const s = Math.sqrt(qiymatlar.reduce((a, x) => a + (x - ortacha) ** 2, 0) / (n - 1));
  return { ortacha, s, u: s / Math.sqrt(n), n };
}
