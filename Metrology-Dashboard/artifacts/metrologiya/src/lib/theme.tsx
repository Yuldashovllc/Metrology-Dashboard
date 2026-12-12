import { createContext, useContext, useEffect, useState } from "react";

// Uslub (тема) va rejim tanlovi brauzerda saqlanadi, serverga yuborilmaydi.
export type ThemeName = "klassik" | "sanoat" | "korxona";
export type Mode = "light" | "dark" | "system";

export const THEMES: { value: ThemeName; label: string }[] = [
  { value: "klassik", label: "Klassik" },
  { value: "sanoat", label: "Sanoat" },
  { value: "korxona", label: "Korxona" },
];

const THEME_KEY = "metro-theme";
const MODE_KEY = "metro-mode";

function readTheme(): ThemeName {
  const v = localStorage.getItem(THEME_KEY);
  return THEMES.some((t) => t.value === v) ? (v as ThemeName) : "klassik";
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
  root.classList.toggle("dark", mode === "dark" || (mode === "system" && systemDark()));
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

  const isDark = mode === "dark" || (mode === "system" && sysDark);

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

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme ThemeProvider ichida ishlatilishi kerak");
  return ctx;
}
