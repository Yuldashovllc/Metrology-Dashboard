// Platina termorezistorlari: Pt100 (IEC 60751:2022) va 100П (ГОСТ 6651-2009, 5.2-band).
// Callendar–Van Dusen tenglamasi, −200 … 850 °C:
//   t ≥ 0 °C: R(t) = R0 · (1 + A·t + B·t²)
//   t < 0 °C: R(t) = R0 · (1 + A·t + B·t² + C·(t − 100)·t³)
//
// Ikki xil egri chiziq bor. Noto'g'risi tanlansa qarshilik normal ko'rinadi, faqat harorat xato
// chiqadi: 100 °C da 1,6 °C, 500 °C da 8,6 °C. Datchikdagi belgiga qarang: Pt100 yoki 100П.
//
// Hisob kipia-signal 0.2.0 (Python, rtd.py) kutubxonasidan ko'chirilgan va uning natijalari bilan
// solishtiriladi: kipia-signal-namuna.json.

export type EgriChiziq = "pt385" | "pt391";

interface EgriMalumot {
  A: number;
  B: number;
  C: number;
  /** Datchikdagi belgi */
  belgi: string;
  standart: string;
  alfa: string;
}

export const EGRI_CHIZIQLAR: Record<EgriChiziq, EgriMalumot> = {
  pt385: { A: 3.9083e-3, B: -5.775e-7, C: -4.183e-12, belgi: "Pt100", standart: "IEC 60751", alfa: "0,00385" },
  pt391: { A: 3.969e-3, B: -5.841e-7, C: -4.33e-12, belgi: "100П", standart: "ГОСТ 6651-2009", alfa: "0,00391" },
};

export const T_MIN = -200;
export const T_MAX = 850;

// Jadvallar 100 Ω datchik uchun 0,01 Ω gacha yaxlitlangan (−200 °C da 18,52 Ω aniq chegaradan
// sal past), shuning uchun oxirgi raqamning yarmiga yo'l qo'yiladi.
const JADVAL_YAXLITLASH = 0.005 / 100;

function nisbat(t: number, e: EgriMalumot): number {
  const asosiy = 1 + e.A * t + e.B * t * t;
  return t < 0 ? asosiy + e.C * (t - 100) * t ** 3 : asosiy;
}

function r0Tekshir(r0: number) {
  if (!Number.isFinite(r0) || r0 <= 0) throw new Error("R0 musbat son bo'lishi kerak.");
}

/** Haroratdan qarshilik, Ω. R0 = 100 (Pt100, 100П), 1000 (Pt1000), 50 (50П) va h.k. */
export function qarshilik(t: number, r0 = 100, egri: EgriChiziq = "pt385"): number {
  r0Tekshir(r0);
  if (!(t >= T_MIN && t <= T_MAX)) throw new Error("Harorat −200 … 850 °C oralig'ida bo'lishi kerak.");
  return r0 * nisbat(t, EGRI_CHIZIQLAR[egri]);
}

/** Egri chiziq amal qiladigan qarshiliklar oralig'i, Ω. */
export function qarshilikChegarasi(r0 = 100, egri: EgriChiziq = "pt385"): [number, number] {
  return [qarshilik(T_MIN, r0, egri), qarshilik(T_MAX, r0, egri)];
}

/** Qarshilikdan harorat, °C. 0 °C dan yuqorida aniq formula, pastda Nyuton usuli. */
export function harorat(r: number, r0 = 100, egri: EgriChiziq = "pt385"): number {
  r0Tekshir(r0);
  const e = EGRI_CHIZIQLAR[egri];
  const past = nisbat(T_MIN, e);
  const yuqori = nisbat(T_MAX, e);
  let w = r / r0;
  if (!(w >= past - JADVAL_YAXLITLASH && w <= yuqori + JADVAL_YAXLITLASH)) {
    throw new Error("Qarshilik −200 … 850 °C oralig'iga to'g'ri kelmaydi: datchik uzilgan yoki qisqa tutashgan bo'lishi mumkin.");
  }
  w = Math.min(Math.max(w, past), yuqori);

  // Kvadrat tenglamaning 0 °C atrofida aniqligini yo'qotmaydigan ko'rinishi (R = R0 da aynan 0).
  const x = w - 1;
  let t = (2 * x) / (e.A + Math.sqrt(e.A * e.A + 4 * e.B * x));
  if (w < 1) {
    for (let i = 0; i < 6; i++) {
      const hosila = e.A + 2 * e.B * t + e.C * (4 * t - 300) * t * t;
      t -= (nisbat(t, e) - w) / hosila;
    }
  }
  return Math.min(Math.max(t, T_MIN), T_MAX);
}

export type Pt100Sinf = "AA" | "A" | "B" | "C";
export type ElementTuri = "simli" | "plyonkali";

interface SinfMalumot {
  asos: number;
  koef: number;
  diapazon: Record<ElementTuri, [number, number]>;
}

/**
 * Termometr sinflari: ±(asos + koef·|t|) °C va amal qilish diapazonlari, IEC 60751:2022.
 * ГОСТ 6651-2009, 2-jadvalda formulalar shu, faqat B va C sinflarning simli elementi 660 °C gacha.
 */
export const PT100_SINFLAR: Record<Pt100Sinf, SinfMalumot> = {
  AA: { asos: 0.1, koef: 0.0017, diapazon: { simli: [-50, 250], plyonkali: [0, 150] } },
  A: { asos: 0.15, koef: 0.002, diapazon: { simli: [-100, 450], plyonkali: [-30, 300] } },
  B: { asos: 0.3, koef: 0.005, diapazon: { simli: [-196, 600], plyonkali: [-50, 500] } },
  C: { asos: 0.6, koef: 0.01, diapazon: { simli: [-196, 600], plyonkali: [-50, 600] } },
};

/** Ruxsat etilgan chetlanish, ±°C. Ikkala standartda bir xil. */
export function ruxsatChetlanish(t: number, sinf: Pt100Sinf): number {
  const s = PT100_SINFLAR[sinf];
  return s.asos + s.koef * Math.abs(t);
}

/** Sinf amal qiladigan harorat diapazoni, °C. */
export function sinfDiapazoni(sinf: Pt100Sinf, tur: ElementTuri, egri: EgriChiziq = "pt385"): [number, number] {
  const [a, b] = PT100_SINFLAR[sinf].diapazon[tur];
  return egri === "pt391" && tur === "simli" && (sinf === "B" || sinf === "C") ? [a, 660] : [a, b];
}

/** Harorat sinf diapazoni ichidami. */
export function diapazondami(t: number, sinf: Pt100Sinf, tur: ElementTuri, egri: EgriChiziq = "pt385"): boolean {
  const [a, b] = sinfDiapazoni(sinf, tur, egri);
  return t >= a && t <= b;
}
