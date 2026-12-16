import { createContext, useContext, useEffect, useState } from "react";
import { VARIANTLAR, variantTop } from "@/lib/uslublar";

// Uslub (тема) va rejim tanlovi brauzerda saqlanadi, serverga yuborilmaydi.
// Asosiy uslublar shu yerda; qo'shimcha dizayn variantlari src/uslublar/ papkasidan olinadi.
export type ThemeName = string;
export type Mode = "light" | "dark" | "system";

export const THEMES: { value: ThemeName; label: string }[] = [
  ...VARIANTLAR.map((v) => ({ value: v.nom, label: v.label })),
  { value: "olchov", label: "O'lchov (qorong'i)" },
  { value: "klassik", label: "Klassik" },
  { value: "sanoat", label: "Sanoat" },
  { value: "korxona", label: "Korxona" },
];

const THEME_KEY = "metro-theme";
const MODE_KEY = "metro-mode";
// "O'lchov" uslubi kirish sahifasi bilan bir xil qorong'i ko'rinish. U chiqqanda har bir
// brauzerda bir marta shu uslubga o'tkaziladi; keyin foydalanuvchi "Uslub" menyusidan
// boshqasini tanlasa, tanlovi saqlanib qoladi.
const OLCHOV_KEY = "metro-olchov-qollandi";

// Qorong'i rejim o'chirib-yoqilmaydigan uslublar (doim qorong'i).
export function doimQorongi(theme: ThemeName): boolean {
  return theme === "olchov" || variantTop(theme)?.rejim === "qorongi";
}

// Rejimi qat'iy uslublar: yorug'/qorong'i tugmasi ko'rsatilmaydi.
export function rejimQatiy(theme: ThemeName): boolean {
  return doimQorongi(theme) || variantTop(theme)?.rejim === "yorug";
}

function qorongimi(theme: ThemeName, mode: Mode, sysDark: boolean): boolean {
  if (doimQorongi(theme)) return true;
  if (variantTop(theme)?.rejim === "yorug") return false;
  return mode === "dark" || (mode === "system" && sysDark);
}

function readTheme(): ThemeName {
  // Yangi dizayn varianti birlashtirilganda har bir brauzerda bir marta shu variantga o'tiladi.
  // Bir nechta variant "standart" bo'lsa, ro'yxatdagi oxirgisi tanlanadi.
  const standartlar = VARIANTLAR.filter((v) => v.standart);
  const yangilar = standartlar.filter((v) => !localStorage.getItem(`metro-uslub-${v.nom}-qollandi`));
  if (yangilar.length > 0) {
    for (const v of standartlar) localStorage.setItem(`metro-uslub-${v.nom}-qollandi`, "1");
    localStorage.setItem(OLCHOV_KEY, "1");
    const tanlangan = yangilar[yangilar.length - 1].nom;
    localStorage.setItem(THEME_KEY, tanlangan);
    return tanlangan;
  }
  if (!localStorage.getItem(OLCHOV_KEY)) {
    localStorage.setItem(OLCHOV_KEY, "1");
    localStorage.setItem(THEME_KEY, "olchov");
    return "olchov";
  }
  const v = localStorage.getItem(THEME_KEY);
  return THEMES.some((t) => t.value === v) ? (v as ThemeName) : "olchov";
}

function readMode(): Mode {
  const v = localStorage.getItem(MODE_KEY);
  return v === "light" || v === "dark" ? v : "system";
}

function systemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function apply(theme: ThemeName, mode: Mode) {
  const root = document.documentElement;
  if (theme === "klassik") delete root.dataset.theme;
  else root.dataset.theme = theme;
  root.classList.toggle("dark", qorongimi(theme, mode, systemDark()));
}

interface ThemeState {
  theme: ThemeName;
  mode: Mode;
  isDark: boolean;
  setTheme: (t: ThemeName) => void;
  toggleDark: () => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(readTheme);
  const [mode, setMode] = useState<Mode>(readMode);
  const [sysDark, setSysDark] = useState(systemDark);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSysDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    apply(theme, mode);
  }, [theme, mode, sysDark]);

  const isDark = qorongimi(theme, mode, sysDark);

  const setTheme = (t: ThemeName) => {
    localStorage.setItem(THEME_KEY, t);
    setThemeState(t);
  };

  const toggleDark = () => {
    const next: Mode = isDark ? "light" : "dark";
    localStorage.setItem(MODE_KEY, next);
    setMode(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, mode, isDark, setTheme, toggleDark }}>{children}</ThemeContext.Provider>
  );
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
