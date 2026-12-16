import { Link, useLocation } from "wouter";
import { Activity, Wrench, Bell, FileUp, Factory, ScanLine, BarChart2, Users, LogOut, ClipboardList, BookOpen, CalendarRange, Moon, Sun, Archive, Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetInstrumentSummary } from "@workspace/api-client-react";
import { GraduationCap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Calculator } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Library } from "lucide-react";
import { THEMES, rejimQatiy, useTheme, type ThemeName } from "@/lib/theme";
import { apiJson, type EtalonSummary } from "@/lib/etalonlar";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: summary } = useGetInstrumentSummary();
  const overdueCount = summary?.overdue ?? 0;
  const { user, isAdmin, logout } = useAuth();
  const { theme, setTheme, isDark, toggleDark } = useTheme();
  // Rejimi qat'iy uslublarda (masalan "O'lchov" doim qorong'i) yorug'/qorong'i tugmasi kerak emas.
  const rejimTugmasi = !rejimQatiy(theme);
  // Admin uchun: ko'rib chiqilmagan (yangi) so'rovlar soni
  const { data: reqCount } = useQuery({
    queryKey: ["requests-count"],
    queryFn: async () => {
      const res = await fetch("/api/requests/count");
      return res.ok ? ((await res.json()) as { yangi: number }) : { yangi: 0 };
    },
    enabled: isAdmin,
    refetchInterval: 60_000,
  });
  const newRequests = isAdmin ? (reqCount?.yangi ?? 0) : 0;
  // Muddati o'tgan yoki yaroqsiz deb topilgan etalonlar soni
  const { data: etalonSummary } = useQuery({
    queryKey: ["etalon-summary"],
    queryFn: () => apiJson<EtalonSummary>("/api/etalonlar/summary"),
    refetchInterval: 5 * 60_000,
  });
  const etalonMuammo = (etalonSummary?.overdue ?? 0) + (etalonSummary?.yaroqsiz ?? 0);

  const navItems: { href: string; icon: typeof Activity; label: string; badge?: number }[] = [
    { href: "/", icon: Activity, label: "Bosh sahifa" },
    { href: "/workshops", icon: Factory, label: "Sexlar" },
    { href: "/hujjatlar", icon: Library, label: "Hujjatlar" },
    { href: "/statistics", icon: BarChart2, label: "Statistika" },
    { href: "/plan", icon: CalendarRange, label: "Yillik reja" },
    { href: "/etalonlar", icon: Ruler, label: "Etalonlar", badge: etalonMuammo },
    { href: "/qr-scan", icon: ScanLine, label: "QR Skaner" },
    { href: "/requests", icon: ClipboardList, label: "So'rovlar", badge: newRequests },
    { href: "/hisoblagichlar", icon: Calculator, label: "Hisoblagichlar" },
    { href: "/about", icon: BookOpen, label: "Bo'lim haqida" },
    { href: "/bilim", icon: GraduationCap, label: "Bilim bazasi" },
    // Ma'lumotni o'zgartirish faqat bo'lim xodimiga (admin).
    ...(isAdmin
      ? [
          { href: "/instruments/new", icon: Wrench, label: "Yangi qo'shish" },
          { href: "/import", icon: FileUp, label: "Excel import" },
          { href: "/archive", icon: Archive, label: "Arxiv" },
          { href: "/users", icon: Users, label: "Foydalanuvchilar" },
        ]
      : []),
  ];

  return (
    <div className="ilova-fon flex min-h-screen w-full bg-[color:var(--c-f0f4ff)] flex-col md:flex-row font-sans">
      <aside className="ilova-yon-panel w-full md:w-64 bg-gradient-to-b from-[var(--nav-from)] to-[var(--nav-to)] flex-shrink-0 flex flex-col hidden md:flex md:sticky md:top-0 md:h-screen">
        {theme === "korxona" ? (
          <div className="ilova-logo p-4">
            <div className="rounded-lg bg-white px-3 py-2">
              <img src={`${import.meta.env.BASE_URL}logo-korxona.png`} alt="Korxona logotipi" className="h-10 w-auto mx-auto" />
            </div>
            <div className="mt-2 text-center text-xs font-semibold text-white">Metrologiya bo'limi</div>
          </div>
        ) : (
          <div className="ilova-logo p-5 h-16 flex items-center">
            <div className="flex items-center gap-2 font-semibold text-sm text-white min-w-0">
              <Activity className="w-5 h-5 shrink-0 text-[color:var(--c-60a5fa)]" />
              <span className="truncate">Metrologiya bo'limi</span>
            </div>
          </div>
        )}

        <nav className="ilova-nav flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map(({ href, icon: Icon, label, badge }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "ilova-nav-havola flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                location === href
                  ? "nav-faol bg-white/10 text-white"
                  : "text-[color:var(--c-94a3b8)] hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="flex-1">{label}</span>
              {!!badge && (
                <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[color:var(--c-dbeafe)] text-[color:var(--c-1d4ed8)] text-xs font-semibold">
                  {badge}
                </span>
              )}
            </Link>
          ))}

          <Link
            href="/notifications"
            className={cn(
              "ilova-nav-havola flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              location === "/notifications"
                ? "nav-faol bg-white/10 text-white"
                : "text-[color:var(--c-94a3b8)] hover:bg-white/5 hover:text-white"
            )}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4" />
              Bildirishnomalar
            </div>
            {overdueCount > 0 && (
              <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)] text-xs font-semibold">
                {overdueCount}
              </span>
            )}
          </Link>
        </nav>

        <div className="ilova-pastki p-3 border-t border-white/10">
          <div className="flex items-center gap-2 px-3 pb-3">
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeName)}
              aria-label="Uslub"
              className="ilova-uslub-tanlov flex-1 min-w-0 rounded-md bg-white/10 text-white text-xs px-2 py-1.5 border border-white/10 [&>option]:text-black"
            >
              {THEMES.map((t) => (
                <option key={t.value} value={t.value}>Uslub: {t.label}</option>
              ))}
            </select>
            {rejimTugmasi && (
              <button
                type="button"
                onClick={toggleDark}
                aria-label={isDark ? "Yorug' rejim" : "Qorong'i rejim"}
                title={isDark ? "Yorug' rejim" : "Qorong'i rejim"}
                className="ilova-pastki-tugma p-1.5 rounded-md text-[color:var(--c-94a3b8)] hover:bg-white/10 hover:text-white"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
          </div>
          <div className="ilova-foydalanuvchi px-3 pb-2 text-xs text-[color:var(--c-94a3b8)] truncate">
            {user?.fullName || user?.username}
            <span className="block text-[11px] opacity-70">{isAdmin ? "Bo'lim xodimi" : "Faqat ko'rish"}</span>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="ilova-pastki-tugma w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[color:var(--c-94a3b8)] hover:bg-white/5 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Chiqish
          </button>
        </div>
      </aside>

      <main className="ilova-asosiy flex-1 flex flex-col min-w-0">
        <header className="ilova-mobil-sarlavha sticky top-0 z-20 h-16 border-b border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)]/90 backdrop-blur-md flex items-center justify-between px-5 md:hidden">
          <div className="flex items-center gap-2 font-semibold text-sm text-[color:var(--c-1d1d1f)]">
            <Activity className="w-5 h-5 text-[color:var(--c-0071e3)]" />
            <span>Metrologiya</span>
          </div>
          <div className="flex gap-1">
            {rejimTugmasi && (
              <button
                type="button"
                onClick={toggleDark}
                aria-label={isDark ? "Yorug' rejim" : "Qorong'i rejim"}
                className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            )}
            <Link href="/" className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]">
              <Activity className="w-5 h-5" />
            </Link>
            {isAdmin && (
              <Link href="/instruments/new" className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]">
                <Wrench className="w-5 h-5" />
              </Link>
            )}
            <Link href="/notifications" className="relative p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]">
              <Bell className="w-5 h-5" />
              {overdueCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[color:var(--c-c0392b)]" />
              )}
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]"
              aria-label="Chiqish"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="ilova-kontent flex-1 p-6 lg:p-8 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
