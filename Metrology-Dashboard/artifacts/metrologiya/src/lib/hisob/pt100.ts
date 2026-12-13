// Platina termorezistorlari, IEC 60751:2022.
// Callendar–Van Dusen tenglamasi:
//   t ≥ 0 °C: R(t) = R0 · (1 + A·t + B·t²)
//   t < 0 °C: R(t) = R0 · (1 + A·t + B·t² + C·(t − 100)·t³)

export const CVD = { A: 3.9083e-3, B: -5.775e-7, C: -4.183e-12 } as const;

/** Haroratdan qarshilik, Ω. R0 = 100 (Pt100) yoki 1000 (Pt1000) va h.k. */
export function qarshilik(t: number, r0 = 100): number {
  const { A, B, C } = CVD;
  const asosiy = 1 + A * t + B * t * t;
  return r0 * (t < 0 ? asosiy + C * (t - 100) * t ** 3 : asosiy);
}

/** Qarshilikdan harorat, °C. 0 °C dan yuqorida aniq formula, pastda Nyuton usuli. */
export function harorat(r: number, r0 = 100): number {
  if (!(r > 0) || !(r0 > 0)) throw new Error("Qarshilik musbat bo'lishi kerak.");
  const { A, B } = CVD;
  const nisbat = r / r0;
  if (nisbat >= 1) {
    return (-A + Math.sqrt(A * A - 4 * B * (1 - nisbat))) / (2 * B);
  }
  let t = (nisbat - 1) / A;
  for (let i = 0; i < 50; i++) {
    const f = qarshilik(t, r0) - r;
    const h = 1e-4;
    const df = (qarshilik(t + h, r0) - qarshilik(t - h, r0)) / (2 * h);
    const qadam = f / df;
    t -= qadam;
    if (Math.abs(qadam) < 1e-9) break;
  }
  return t;
}

export type Pt100Sinf = "AA" | "A" | "B" | "C";
export type ElementTuri = "simli" | "plyonkali";

interface SinfMalumot {
  asos: number;
  koef: number;
  diapazon: Record<ElementTuri, [number, number]>;
}

/** IEC 60751:2022 termometr sinflari: ±(asos + koef·|t|) °C va amal qilish diapazonlari. */
export const PT100_SINFLAR: Record<Pt100Sinf, SinfMalumot> = {
  AA: { asos: 0.1, koef: 0.0017, diapazon: { simli: [-50, 250], plyonkali: [0, 150] } },
  A: { asos: 0.15, koef: 0.002, diapazon: { simli: [-100, 450], plyonkali: [-30, 300] } },
  B: { asos: 0.3, koef: 0.005, diapazon: { simli: [-196, 600], plyonkali: [-50, 500] } },
  C: { asos: 0.6, koef: 0.01, diapazon: { simli: [-196, 600], plyonkali: [-50, 600] } },
};

/** Ruxsat etilgan chetlanish, ±°C. */
export function ruxsatChetlanish(t: number, sinf: Pt100Sinf): number {
  const s = PT100_SINFLAR[sinf];
  return s.asos + s.koef * Math.abs(t);
}

/** Harorat sinf diapazoni ichidami. */
export function diapazondami(t: number, sinf: Pt100Sinf, tur: ElementTuri): boolean {
  const [a, b] = PT100_SINFLAR[sinf].diapazon[tur];
  return t >= a && t <= b;
}
