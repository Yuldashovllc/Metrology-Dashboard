import type { Instrument } from "@workspace/api-client-react";

// Bosh panel (/api/instruments/panel) javobi.
export interface PanelSex {
  sex: string;
  jami: number;
  soz: number;
  yaqin: number;
  otgan: number;
  konservatsiya: number;
  buOy: number;
}

export interface PanelMalumot {
  bugun: string;
  oy: string;
  oyOxiri: string;
  haftaOxiri: string;
  yaqinKun: number;
  jami: number;
  soz: number;
  yaqin: number;
  otgan: number;
  konservatsiya: number;
  buOy: number;
  buOyQolgan: number;
  keyingiOy: number;
  hafta: number;
  sexlar: PanelSex[];
  otganlar: Instrument[];
  haftadagilar: Instrument[];
}

// Asboblar jadvalining filtrlari. URL dagi so'rov qatori bilan bir xil nomlar,
// shunda bosh paneldagi havola jadvalni kerakli filtr bilan ochadi
// (masalan /asboblar?status=overdue yoki /asboblar?dan=...&gacha=...).
export interface JadvalFiltri {
  search: string;
  sex: string;
  status: string; // active | due_soon | overdue | konservatsiya | ""
  holat: string; // ishlatilmoqda | tamirda | konservatsiyada | ""
  dan: string;
  gacha: string;
  tartib: string;
  hajm: number;
  sahifa: number;
}

export const HAJMLAR = [25, 50, 100, 200] as const;
export const BOSH_FILTR: JadvalFiltri = {
  search: "",
  sex: "",
  status: "",
  holat: "",
  dan: "",
  gacha: "",
  tartib: "muddat",
  hajm: 50,
  sahifa: 0,
};

const MATN_KALITLAR = ["search", "sex", "status", "holat", "dan", "gacha", "tartib"] as const;

export function filtrniOqi(qator: string): JadvalFiltri {
  const p = new URLSearchParams(qator);
  const f: JadvalFiltri = { ...BOSH_FILTR };
  for (const k of MATN_KALITLAR) {
    const v = p.get(k);
    if (v) f[k] = v;
  }
  const hajm = Number(p.get("hajm"));
  if ((HAJMLAR as readonly number[]).includes(hajm)) f.hajm = hajm;
  const sahifa = Number(p.get("sahifa"));
  if (Number.isInteger(sahifa) && sahifa > 1) f.sahifa = sahifa - 1;
  return f;
}

// Faqat standartdan farq qiladigan qiymatlar yoziladi, manzil qisqa bo'ladi.
export function filtrniYoz(f: JadvalFiltri): string {
  const p = new URLSearchParams();
  for (const k of MATN_KALITLAR) {
    if (f[k] && f[k] !== BOSH_FILTR[k]) p.set(k, f[k]);
  }
  if (f.hajm !== BOSH_FILTR.hajm) p.set("hajm", String(f.hajm));
  if (f.sahifa > 0) p.set("sahifa", String(f.sahifa + 1));
  return p.toString();
}

// Server so'rovi uchun parametrlar (sahifa va hajmsiz — ular alohida qo'shiladi).
export function serverParametrlari(f: Omit<JadvalFiltri, "hajm" | "sahifa">): URLSearchParams {
  const p = new URLSearchParams();
  if (f.search.trim()) p.set("search", f.search.trim());
  if (f.sex) p.set("sex", f.sex);
  if (f.status) p.set("status", f.status);
  if (f.holat) p.set("holat", f.holat);
  if (f.dan) p.set("dan", f.dan);
  if (f.gacha) p.set("gacha", f.gacha);
  if (f.tartib && f.tartib !== "muddat") p.set("tartib", f.tartib);
  return p;
}

/** Bosh paneldan jadvalga havola. */
export function jadvalHavolasi(f: Partial<JadvalFiltri>): string {
  const q = filtrniYoz({ ...BOSH_FILTR, ...f });
  return q ? `/asboblar?${q}` : "/asboblar";
}
