import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, ChevronRight, ClipboardList,
  Loader2, Plus, Printer, Ruler, Table2,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import type { Instrument } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { apiJson, type EtalonSummary } from "@/lib/etalonlar";
import { jadvalHavolasi, type PanelMalumot } from "@/lib/asboblar";
import { MUDDAT_RANGLARI } from "@/lib/muddat";
import { DIAGRAMMA_RANGLARI, DIAGRAMMA_TOOLTIP, useCssRanglar } from "@/lib/theme";
import { formatDateUz } from "@/lib/utils";
import { MuddatBelgisi, muddatChizigi } from "@/components/muddat-belgisi";

const OY_NOMLARI = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];

const HOLAT_RANGLARI = {
  otgan: MUDDAT_RANGLARI.overdue.toq,
  yaqin: MUDDAT_RANGLARI.due_soon.toq,
  soz: MUDDAT_RANGLARI.active.toq,
} as const;

const TUGMA_OQ =
  "flex items-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors";

// Bosh panel: shu oy poverkaga chiqadigan asboblar, sexlar kesimi va bugungi ishlar.
// Asboblarning to'liq ro'yxati /asboblar sahifasida.
export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { isAdmin } = useAuth();
  const rang = useCssRanglar(DIAGRAMMA_RANGLARI);
  const holatRang = useCssRanglar(HOLAT_RANGLARI);

  const { data: p, isLoading, isError } = useQuery({
    // "/api/instruments" bilan boshlanadi: asbob o'zgarganda refreshInstruments buni ham yangilaydi.
    queryKey: ["/api/instruments/panel"],
    queryFn: () => apiJson<PanelMalumot>("/api/instruments/panel"),
    refetchInterval: 5 * 60_000,
  });
  // Layout ham shu kalitlardan foydalanadi, so'rov qayta yuborilmaydi.
  const { data: reqCount } = useQuery({
    queryKey: ["requests-count"],
    queryFn: async () => {
      const res = await fetch("/api/requests/count");
      return res.ok ? ((await res.json()) as { yangi: number }) : { yangi: 0 };
    },
    enabled: isAdmin,
    refetchInterval: 60_000,
  });
  const { data: etalon } = useQuery({
    queryKey: ["etalon-summary"],
    queryFn: () => apiJson<EtalonSummary>("/api/etalonlar/summary"),
    refetchInterval: 5 * 60_000,
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[color:var(--c-6e6e73)]" />
      </div>
    );
  }
  if (isError || !p) {
    return <p className="text-center text-sm text-[color:var(--c-c0392b)] py-16">Bosh panel ma'lumotini yuklab bo'lmadi. Sahifani yangilang.</p>;
  }

  const oyNomi = OY_NOMLARI[Number(p.oy.slice(5, 7)) - 1];
  const yangiSorov = isAdmin ? (reqCount?.yangi ?? 0) : 0;
  const etalonMuammo = (etalon?.overdue ?? 0) + (etalon?.yaroqsiz ?? 0);
  const sexDiagramma = p.sexlar.map((s) => ({ sex: s.sex, "O'tgan": s.otgan, Yaqin: s.yaqin, Soz: s.soz }));
  const ishYoq = p.otgan === 0 && p.hafta === 0 && p.buOyQolgan === 0 && yangiSorov === 0 && etalonMuammo === 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Bosh panel</h1>
          <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">
            Bugun {formatDateUz(p.bugun)}. Poverka (qiyoslash) holati bir qarashda.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/asboblar" className={TUGMA_OQ} data-testid="link-asboblar">
            <Table2 className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Asboblar jadvali
          </Link>
          <button className={TUGMA_OQ} onClick={() => setLocation("/print")} data-testid="button-print-report">
            <Printer className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Hisobot
          </button>
          {isAdmin && (
            <button
              onClick={() => setLocation("/instruments/new")}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
              data-testid="button-add-instrument"
            >
              <Plus className="w-4 h-4" />
              Yangi qo'shish
            </button>
          )}
        </div>
      </div>

      {/* Asosiy raqamlar: har biri jadvalni tegishli filtr bilan ochadi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Korsatkich
          href={jadvalHavolasi({ dan: `${p.oy}-01`, gacha: p.oyOxiri })}
          sarlavha={`Shu oy poverkaga (${oyNomi})`}
          qiymat={p.buOy}
          izoh={`Oy oxirigacha yana ${p.buOyQolgan} ta, keyingi oy ${p.keyingiOy} ta`}
          rang="--c-0071e3"
          testId="kpi-bu-oy"
        />
        <Korsatkich
          href={jadvalHavolasi({ status: "overdue" })}
          sarlavha="Muddati o'tgan"
          qiymat={p.otgan}
          izoh={p.otgan > 0 ? "Poverkaga yuborish yoki konservatsiyaga o'tkazish kerak" : "Muddati o'tgan asbob yo'q"}
          rang={MUDDAT_RANGLARI.overdue.toq}
          testId="kpi-otgan"
        />
        <Korsatkich
          href={jadvalHavolasi({ status: "due_soon" })}
          sarlavha={`${p.yaqinKun} kun ichida`}
          qiymat={p.yaqin}
          izoh={`Shu hafta (7 kun ichida): ${p.hafta} ta`}
          rang={MUDDAT_RANGLARI.due_soon.toq}
          testId="kpi-yaqin"
        />
        <Korsatkich
          href="/asboblar"
          sarlavha="Jami asboblar"
          qiymat={p.jami}
          izoh={`Joyida ${p.soz} ta, konservatsiyada ${p.konservatsiya} ta`}
          rang={MUDDAT_RANGLARI.active.toq}
          testId="kpi-jami"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Bugun nima qilish kerak */}
        <section className="lg:col-span-2 bg-[color:var(--surface)] rounded-xl shadow-sm border border-[color:var(--c-e5e5ea)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[color:var(--c-f5f5f7)] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[color:var(--c-0071e3)]" />
            <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Bugun nima qilish kerak</h2>
          </div>
          <ul className="divide-y divide-[color:var(--c-f5f5f7)]" data-testid="bugungi-ishlar">
            {p.otgan > 0 && (
              <IshQatori
                href={jadvalHavolasi({ status: "overdue" })}
                belgi={<AlertTriangle className="w-4 h-4" style={{ color: `var(${MUDDAT_RANGLARI.overdue.toq})` }} />}
                matn={`${p.otgan} ta asbobning muddati o'tgan`}
                izoh="Eng eskilaridan boshlab poverkaga yuboring"
                asboblar={p.otganlar}
              />
            )}
            {p.hafta > 0 && (
              <IshQatori
                href={jadvalHavolasi({ dan: p.bugun, gacha: p.haftaOxiri })}
                belgi={<CalendarClock className="w-4 h-4" style={{ color: `var(${MUDDAT_RANGLARI.due_soon.toq})` }} />}
                matn={`${p.hafta} ta asbobning muddati 7 kun ichida tugaydi`}
                izoh={`${formatDateUz(p.haftaOxiri)} gacha`}
                asboblar={p.haftadagilar}
              />
            )}
            {p.buOyQolgan > p.hafta && (
              <IshQatori
                href={jadvalHavolasi({ dan: p.bugun, gacha: p.oyOxiri })}
                belgi={<CalendarDays className="w-4 h-4 text-[color:var(--c-0071e3)]" />}
                matn={`Oy oxirigacha ${p.buOyQolgan} ta asbob poverkaga chiqadi`}
                izoh="Yuborish ro'yxatini oldindan tayyorlash mumkin"
              />
            )}
            {yangiSorov > 0 && (
              <IshQatori
                href="/requests"
                belgi={<ClipboardList className="w-4 h-4 text-[color:var(--c-0071e3)]" />}
                matn={`${yangiSorov} ta yangi so'rov ko'rib chiqilmagan`}
                izoh="Sexlardan kelgan so'rovlar"
              />
            )}
            {etalonMuammo > 0 && (
              <IshQatori
                href="/etalonlar"
                belgi={<Ruler className="w-4 h-4" style={{ color: `var(${MUDDAT_RANGLARI.overdue.toq})` }} />}
                matn={`${etalonMuammo} ta etalon muddati o'tgan yoki yaroqsiz`}
                izoh="Bunday etalon bilan qiyoslash natijasi kuzatuvchan bo'lmaydi"
              />
            )}
            {ishYoq && (
              <li className="flex items-center gap-2 px-5 py-8 text-sm text-[color:var(--c-6e6e73)] justify-center">
                <CheckCircle2 className="w-4 h-4" style={{ color: `var(${MUDDAT_RANGLARI.active.toq})` }} />
                Bugun shoshilinch ish yo'q
              </li>
            )}
          </ul>
        </section>

        {/* Sexlar kesimi */}
        <section className="lg:col-span-3 bg-[color:var(--surface)] rounded-xl shadow-sm border border-[color:var(--c-e5e5ea)] p-5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Sexlar kesimida</h2>
            <Link href="/workshops" className="text-xs text-[color:var(--c-0071e3)] hover:underline">Sexlar sahifasi</Link>
          </div>
          <p className="text-xs text-[color:var(--c-6e6e73)] mb-4">Ustunni bosing: shu sex asboblari jadvalda ochiladi.</p>
          {sexDiagramma.length === 0 ? (
            <p className="text-center text-sm text-[color:var(--c-6e6e73)] py-12">Hali asboblar qo'shilmagan</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={Math.max(180, sexDiagramma.length * 52)}>
                <BarChart data={sexDiagramma} layout="vertical" barSize={18} margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: rang.matn }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="sex" width={150} tick={{ fontSize: 11, fill: rang.matn }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={DIAGRAMMA_TOOLTIP} cursor={{ fill: rang.fon }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="O'tgan" stackId="holat" fill={holatRang.otgan} className="cursor-pointer" onClick={(d: any) => sexniOch(d)} />
                  <Bar dataKey="Yaqin" stackId="holat" fill={holatRang.yaqin} className="cursor-pointer" onClick={(d: any) => sexniOch(d)} />
                  <Bar dataKey="Soz" stackId="holat" fill={holatRang.soz} className="cursor-pointer" onClick={(d: any) => sexniOch(d)} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-[color:var(--c-6e6e73)]">
                    <tr className="text-left">
                      <th className="py-1.5 pr-3 font-medium">Sex</th>
                      <th className="py-1.5 px-2 font-medium text-right">Jami</th>
                      <th className="py-1.5 px-2 font-medium text-right">Shu oy</th>
                      <th className="py-1.5 px-2 font-medium text-right">O'tgan</th>
                      <th className="py-1.5 pl-2 font-medium text-right">{p.yaqinKun} kun ichida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                    {p.sexlar.map((s) => (
                      <tr key={s.sex}>
                        <td className="py-1.5 pr-3">
                          <Link href={jadvalHavolasi({ sex: s.sex })} className="text-[color:var(--c-1d1d1f)] hover:underline">{s.sex}</Link>
                        </td>
                        <td className="py-1.5 px-2 text-right tabular-nums text-[color:var(--c-1d1d1f)]">{s.jami}</td>
                        <td className="py-1.5 px-2 text-right tabular-nums text-[color:var(--c-1d1d1f)]">{s.buOy}</td>
                        <td
                          className="py-1.5 px-2 text-right tabular-nums font-semibold text-[color:var(--c-1d1d1f)]"
                          style={s.otgan > 0 ? { color: `var(${MUDDAT_RANGLARI.overdue.matn})` } : undefined}
                        >
                          {s.otgan}
                        </td>
                        <td
                          className="py-1.5 pl-2 text-right tabular-nums text-[color:var(--c-1d1d1f)]"
                          style={s.yaqin > 0 ? { color: `var(${MUDDAT_RANGLARI.due_soon.matn})` } : undefined}
                        >
                          {s.yaqin}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );

  function sexniOch(d: any) {
    const sex = d?.payload?.sex ?? d?.sex;
    if (typeof sex === "string") setLocation(jadvalHavolasi({ sex }));
  }
}

function Korsatkich({
  href, sarlavha, qiymat, izoh, rang, testId,
}: { href: string; sarlavha: string; qiymat: number; izoh: string; rang: string; testId: string }) {
  return (
    <Link
      href={href}
      className="group block bg-[color:var(--surface)] rounded-xl p-5 shadow-sm border border-[color:var(--c-e5e5ea)] relative overflow-hidden hover:shadow-md transition-shadow"
      data-testid={testId}
    >
      <div className="absolute top-0 left-0 w-full h-[3px]" style={{ background: `var(${rang})` }} />
      <h3 className="text-sm text-[color:var(--c-6e6e73)] font-medium mb-2 flex items-center justify-between">
        {sarlavha}
        <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
      </h3>
      <div className="text-3xl font-semibold tabular-nums text-[color:var(--c-1d1d1f)]">{qiymat}</div>
      <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">{izoh}</p>
    </Link>
  );
}

function IshQatori({
  href, belgi, matn, izoh, asboblar,
}: { href: string; belgi: React.ReactNode; matn: string; izoh: string; asboblar?: Instrument[] }) {
  return (
    <li className="px-5 py-3">
      <Link href={href} className="group flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{belgi}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium text-[color:var(--c-1d1d1f)] group-hover:underline">{matn}</span>
          <span className="block text-xs text-[color:var(--c-6e6e73)]">{izoh}</span>
        </span>
        <ChevronRight className="w-4 h-4 mt-0.5 text-[color:var(--c-6e6e73)]" />
      </Link>
      {asboblar && asboblar.length > 0 && (
        <ul className="mt-2 ml-7 space-y-1">
          {asboblar.map((a) => (
            <li key={a.id} className="pl-2" style={muddatChizigi(a.status)}>
              <Link href={`/instruments/${a.id}`} className="flex items-center justify-between gap-2 text-xs hover:underline">
                <span className="truncate text-[color:var(--c-1d1d1f)]">
                  {a.nomi} <span className="text-[color:var(--c-6e6e73)] font-mono">{a.zavodRaqami}</span>
                </span>
                <MuddatBelgisi status={a.status} qolganKun={a.qolganKun} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
