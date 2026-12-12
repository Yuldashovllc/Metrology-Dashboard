import { Link, useLocation } from "wouter";
import { Activity, Wrench, Bell, FileUp, Factory, ScanLine, BarChart2, Users, LogOut, ClipboardList, BookOpen, CalendarRange } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetInstrumentSummary } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: summary } = useGetInstrumentSummary();
  const overdueCount = summary?.overdue ?? 0;
  const { user, isAdmin, logout } = useAuth();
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

  const navItems: { href: string; icon: typeof Activity; label: string; badge?: number }[] = [
    { href: "/", icon: Activity, label: "Bosh sahifa" },
    { href: "/workshops", icon: Factory, label: "Sexlar" },
    { href: "/statistics", icon: BarChart2, label: "Statistika" },
    { href: "/plan", icon: CalendarRange, label: "Yillik reja" },
    { href: "/qr-scan", icon: ScanLine, label: "QR Skaner" },
    { href: "/requests", icon: ClipboardList, label: "So'rovlar", badge: newRequests },
    { href: "/about", icon: BookOpen, label: "Bo'lim haqida" },
    // Ma'lumotni o'zgartirish faqat bo'lim xodimiga (admin).
    ...(isAdmin
      ? [
          { href: "/instruments/new", icon: Wrench, label: "Yangi qo'shish" },
          { href: "/import", icon: FileUp, label: "Excel import" },
          { href: "/users", icon: Users, label: "Foydalanuvchilar" },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-screen w-full bg-[#F0F4FF] flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-gradient-to-b from-[#0F172A] to-[#1E3A5F] flex-shrink-0 flex flex-col hidden md:flex">
        <div className="p-5 h-16 flex items-center">
          <div className="flex items-center gap-2 font-semibold text-sm text-white">
            <Activity className="w-5 h-5 text-[#60A5FA]" />
            <span className="truncate">Metrologiya</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map(({ href, icon: Icon, label, badge }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                location === href
                  ? "bg-white/10 text-white"
                  : "text-[#94A3B8] hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="flex-1">{label}</span>
              {!!badge && (
                <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold">
                  {badge}
                </span>
              )}
            </Link>
          ))}

          <Link
            href="/notifications"
            className={cn(
              "flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              location === "/notifications"
                ? "bg-white/10 text-white"
                : "text-[#94A3B8] hover:bg-white/5 hover:text-white"
            )}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4" />
              Bildirishnomalar
            </div>
            {overdueCount > 0 && (
              <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#FEE2E2] text-[#C0392B] text-xs font-semibold">
                {overdueCount}
              </span>
            )}
          </Link>
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="px-3 pb-2 text-xs text-[#94A3B8] truncate">
            {user?.fullName || user?.username}
            <span className="block text-[11px] opacity-70">{isAdmin ? "Bo'lim xodimi" : "Faqat ko'rish"}</span>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-[#94A3B8] hover:bg-white/5 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Chiqish
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-[#E5E5EA] bg-white flex items-center justify-between px-5 md:hidden">
          <div className="flex items-center gap-2 font-semibold text-sm text-[#1D1D1F]">
            <Activity className="w-5 h-5 text-[#0071E3]" />
            <span>Metrologiya</span>
          </div>
          <div className="flex gap-1">
            <Link href="/" className="p-2 text-[#6E6E73] hover:text-[#1D1D1F]">
              <Activity className="w-5 h-5" />
            </Link>
            {isAdmin && (
              <Link href="/instruments/new" className="p-2 text-[#6E6E73] hover:text-[#1D1D1F]">
                <Wrench className="w-5 h-5" />
              </Link>
            )}
            <Link href="/notifications" className="relative p-2 text-[#6E6E73] hover:text-[#1D1D1F]">
              <Bell className="w-5 h-5" />
              {overdueCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#C0392B]" />
              )}
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="p-2 text-[#6E6E73] hover:text-[#1D1D1F]"
              aria-label="Chiqish"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
