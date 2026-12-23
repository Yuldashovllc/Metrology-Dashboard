import { useMemo, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "wouter";
import { useGetCalibrationPlan, getGetCalibrationPlanQueryKey } from "@workspace/api-client-react";
import type { Instrument } from "@workspace/api-client-react";
import { Loader2, Download, CalendarRange } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { formatDateUz } from "@/lib/utils";
import { ESKI_NOM, useSexlar } from "@/lib/sexlar";
import { DIAGRAMMA_RANGLARI, DIAGRAMMA_TOOLTIP, useCssRanglar } from "@/lib/theme";
import { MUDDAT_RANGLARI, kunMatni } from "@/lib/muddat";
import { MuddatBelgisi, MuddatSana, muddatChizigi } from "@/components/muddat-belgisi";

const QIZIL = { rang: MUDDAT_RANGLARI.overdue.toq } as const;

const MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];

const OVERDUE = "overdue";

interface Bucket {
  key: string; // "overdue" yoki "YYYY-MM"
  label: string; // diagrammadagi qisqa nom
  title: string; // to'liq nom
  items: Instrument[];
}

// "YYYY-MM-DD" satridan oy kalitini vaqt mintaqasiga bog'lanmasdan olamiz
function monthKey(date: string): string {
  return date.slice(0, 7);
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, rows: Instrument[]) {
  const header = ["Zavod raqami", "Nomi", "Sex", "Keyingi qiyoslov", "Qolgan kun", "Izoh"];
  const lines = [header, ...rows.map((i) => [i.zavodRaqami, i.nomi, i.sex, formatDateUz(i.keyingiQiyoslov), i.qolganKun, i.izoh ?? ""])]
    .map((r) => r.map(csvCell).join(";"));
  // BOM: Excel o'zbek/rus harflarini to'g'ri ochishi uchun
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PlanPage() {
  const rang = useCssRanglar(DIAGRAMMA_RANGLARI);
  const qizil = useCssRanglar(QIZIL);
  const [sex, setSex] = useState("all");
  // Server faqat rejaga kiradigan asboblarni (muddati o'tgan + 12 oy) yuboradi, sex bo'yicha saralangan holda.
  const planParams = sex === "all" ? {} : { sex };
  const { data: plan, isLoading } = useGetCalibrationPlan(planParams, {
    query: { queryKey: getGetCalibrationPlanQueryKey(planParams), placeholderData: keepPreviousData },
  });
  const instruments = plan?.items;
  const [selected, setSelected] = useState<string | null>(null);

  const sexlar = useSexlar();
  // Avval rasmiy sexlar, keyin bazada qolgan eski nomlar (belgi bilan).
  const eskiSexlar = useMemo(
    () =>
      (plan?.sexes ?? [])
        .filter((s) => sexlar.length > 0 && !sexlar.includes(s))
        .sort((a, b) => a.localeCompare(b)),
    [plan?.sexes, sexlar],
  );

  const { buckets, later } = useMemo(() => {
    const now = new Date();
    const list: Bucket[] = [{ key: OVERDUE, label: "O'tgan", title: "Muddati o'tgan", items: [] }];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      list.push({
        key,
        label: `${MONTHS[d.getMonth()].slice(0, 3)} ${String(d.getFullYear()).slice(2)}`,
        title: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
        items: [],
      });
    }
    const byKey = new Map(list.map((b) => [b.key, b]));
    let laterCount = plan?.later ?? 0;
    for (const inst of instruments ?? []) {
      // Konservatsiyadagi asbob rejaga kirmaydi: server ularni yubormaydi, bu ehtiyot uchun.
      if (inst.status === "konservatsiya") continue;
      if (inst.qolganKun < 0) {
        byKey.get(OVERDUE)!.items.push(inst);
        continue;
      }
      const b = byKey.get(monthKey(inst.keyingiQiyoslov));
      if (b) b.items.push(inst);
      else laterCount++;
    }
    for (const b of list) b.items.sort((x, y) => x.keyingiQiyoslov.localeCompare(y.keyingiQiyoslov));
    return { buckets: list, later: laterCount };
  }, [instruments, plan?.later]);

  const current = buckets.find((b) => b.key === (selected ?? buckets[1]?.key)) ?? buckets[0];
  const chartData = buckets.map((b) => ({ key: b.key, label: b.label, count: b.items.length }));
  const planTotal = buckets.reduce((n, b) => n + b.items.length, 0);

  const exportAll = () => {
    const rows = buckets.flatMap((b) => b.items);
    downloadCsv(`qiyoslash-rejasi-12-oy${sex !== "all" ? `-${sex}` : ""}.csv`, rows);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">12 oylik qiyoslash rejasi</h1>
          <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">
            Asboblar keyingi qiyoslash sanasi bo'yicha oylarga bo'lingan. Muddati o'tganlar alohida ustunda.
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={sex}
            onChange={(e) => setSex(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-sm"
            aria-label="Sex bo'yicha saralash"
          >
            <option value="all">Barcha sexlar</option>
            {sexlar.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
            {eskiSexlar.map((s) => (
              <option key={s} value={s}>{s + ESKI_NOM}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportAll}
            disabled={planTotal === 0}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-sm hover:bg-[color:var(--c-f5f5f7)] disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Butun reja (CSV)
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[color:var(--c-6e6e73)]" />
        </div>
      ) : (
        <>
          <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-5 border border-[color:var(--c-e5e5ea)]">
            <div className="flex items-center gap-2 mb-1">
              <CalendarRange className="w-4 h-4 text-[color:var(--c-0071e3)]" />
              <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Har oyda qiyoslanadigan asboblar soni</h2>
            </div>
            <p className="text-xs text-[color:var(--c-6e6e73)] mb-4">
              Ustunni bosing, pastda o'sha oy ro'yxati chiqadi. 12 oydan keyingi muddatli asboblar: {later}.
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barSize={24}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: rang.matn }} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={{ fontSize: 10, fill: rang.matn }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={DIAGRAMMA_TOOLTIP}
                  cursor={{ fill: rang.fon }}
                  formatter={(v: any) => [v, "Asbob"]}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} onClick={(d: any) => setSelected(d?.payload?.key ?? d?.key ?? null)} className="cursor-pointer">
                  {chartData.map((d) => (
                    <Cell
                      key={d.key}
                      fill={d.key === OVERDUE ? qizil.rang : d.key === current.key ? rang.asosiy : rang.och}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden border border-[color:var(--c-e5e5ea)]">
            <div className="px-5 py-4 border-b border-[color:var(--c-f5f5f7)] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">
                {current.title}: {current.items.length} ta asbob
              </h2>
              <button
                type="button"
                onClick={() => downloadCsv(`qiyoslash-${current.key}${sex !== "all" ? `-${sex}` : ""}.csv`, current.items)}
                disabled={current.items.length === 0}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[color:var(--c-0071e3)] text-white text-xs font-medium hover:opacity-90 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Shu oy (CSV)
              </button>
            </div>
            {current.items.length === 0 ? (
              <p className="text-center text-sm text-[color:var(--c-6e6e73)] py-10">Bu oyda qiyoslanadigan asbob yo'q</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs font-semibold text-[color:var(--c-3730a3)] uppercase tracking-wider bg-[color:var(--c-eef2ff)]">
                    <tr>
                      <th className="px-5 py-3 text-left">Zavod raqami</th>
                      <th className="px-5 py-3 text-left">Nomi</th>
                      <th className="px-5 py-3 text-left">Sex</th>
                      <th className="px-5 py-3 text-left">Keyingi qiyoslov</th>
                      <th className="px-5 py-3 text-right">Muddat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                    {current.items.slice(0, 500).map((inst) => (
                      <tr key={inst.id} className="hover:bg-[color:var(--c-f5f5f7)]">
                        <td className="px-5 py-2.5 text-[color:var(--c-6e6e73)]" style={muddatChizigi(inst.status)}>{inst.zavodRaqami}</td>
                        <td className="px-5 py-2.5 font-medium text-[color:var(--c-1d1d1f)]">
                          <Link href={`/instruments/${inst.id}`} className="hover:underline">{inst.nomi}</Link>
                        </td>
                        <td className="px-5 py-2.5 text-[color:var(--c-6e6e73)]">{inst.sex}</td>
                        <td className="px-5 py-2.5"><MuddatSana sana={inst.keyingiQiyoslov} status={inst.status} /></td>
                        <td className="px-5 py-2.5 text-right">
                          <MuddatBelgisi status={inst.status} qolganKun={inst.qolganKun} matn={kunMatni(inst.status, inst.qolganKun)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {current.items.length > 500 && (
                  <p className="px-5 py-3 text-xs text-[color:var(--c-6e6e73)]">
                    Ekranda birinchi 500 tasi ko'rsatildi. To'liq ro'yxat CSV faylda.
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
