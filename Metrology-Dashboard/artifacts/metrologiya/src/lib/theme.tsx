import { createContext, useContext, useEffect, useState } from "react";
import "@/uslublar/toza/uslub.css";

// Saytda bitta uslub bor: "Toza" (src/uslublar/toza/). Uslub menyusi va qorong'i rejim
// olib tashlangan: har bir yangi sahifani bir nechta uslubda tekshirish shart emas.
// Uslub ranglari src/uslublar/toza/uslub.css da, asos (va chop etish) ranglari theme.css da.
export const ASOSIY_USLUB = "toza";

// Eski uslub tanlovlari brauzerda qolgan bo'lsa, tozalanadi.
const ESKI_KALITLAR = ["metro-theme", "metro-mode", "metro-olchov-qollandi"];

function apply() {
  const root = document.documentElement;
  root.dataset.theme = ASOSIY_USLUB;
  root.classList.remove("dark");
  try {
    for (const k of ESKI_KALITLAR) localStorage.removeItem(k);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith("metro-uslub-")) localStorage.removeItem(k);
    }
  } catch {
    // localStorage yopiq bo'lsa (maxfiy rejim), muhim emas.
  }
}

interface ThemeState {
  theme: string;
  isDark: boolean;
}

const HOLAT: ThemeState = { theme: ASOSIY_USLUB, isDark: false };
const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(apply, []);
  return <ThemeContext.Provider value={HOLAT}>{children}</ThemeContext.Provider>;
}

// Recharts kabi SVG chizmalar uchun: CSS o'zgaruvchining hozirgi qiymati (hex).
// SVG atributlariga var(...) yozib bo'lmaydi, shuning uchun qiymat uslub o'zgarganda qayta o'qiladi.
export function useCssRanglar<K extends string>(nomlar: Record<K, string>): Record<K, string> {
  const { theme, isDark } = useTheme();
  const [qiymat, setQiymat] = useState<Record<K, string>>(() => oqi(nomlar));
  useEffect(() => {
    setQiymat(oqi(nomlar));
    // nomlar odatda o'zgarmas obyekt; faqat uslub almashganda qayta o'qiymiz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, isDark]);
  return qiymat;
}

// Diagrammalar (Recharts) uchun umumiy ranglar va maslahat oynasi (tooltip) uslubi.
export const DIAGRAMMA_RANGLARI = {
  matn: "--c-6e6e73",
  fon: "--c-f5f5f7",
  asosiy: "--c-0071e3",
  och: "--diagramma-och",
} as const;

export const DIAGRAMMA_TOOLTIP: React.CSSProperties = {
  borderRadius: 8,
  border: "1px solid var(--c-e5e5ea)",
  background: "var(--surface)",
  color: "var(--c-1d1d1f)",
  fontSize: 12,
};

function oqi<K extends string>(nomlar: Record<K, string>): Record<K, string> {
  const css = getComputedStyle(document.documentElement);
  const natija = {} as Record<K, string>;
  for (const k of Object.keys(nomlar) as K[]) {
    natija[k] = css.getPropertyValue(nomlar[k]).trim() || "#888888";
  }
  return natija;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme ThemeProvider ichida ishlatilishi kerak");
  return ctx;
}
