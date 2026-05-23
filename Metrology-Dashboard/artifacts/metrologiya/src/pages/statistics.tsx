import { useMemo } from "react";
import { useListInstruments, useListWorkshops } from "@workspace/api-client-react";
import { Loader2, TrendingUp, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const STATUS_COLORS = {
  active: "#16A34A",
  due_soon: "#D97706",
  overdue: "#DC2626",
};

const MONTH_NAMES = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];

export default function Statistics() {
  const { data: instruments, isLoading: instrLoading } = useListInstruments({});
  const { data: workshops, isLoading: wsLoading } = useListWorkshops();
  const isLoading = instrLoading || wsLoading;

  const statusPie = useMemo(() => {
    if (!instruments) return [];
    const active = instruments.filter((i) => i.status === "active").length;
    const dueSoon = instruments.filter((i) => i.status === "due_soon").length;
    const overdue = instruments.filter((i) => i.status === "overdue").length;
    return [
      { name: "Soz", value: active, color: STATUS_COLORS.active },
      { name: "Yaqinlashmoqda", value: dueSoon, color: STATUS_COLORS.due_soon },
      { name: "Muddati o'tgan", value: overdue, color: STATUS_COLORS.overdue },
    ].filter((d) => d.value > 0);
  }, [instruments]);

  const workshopBar = useMemo(() => {
    if (!workshops) return [];
    return workshops.map((w) => ({
      name: w.sex,
      Soz: w.active,
      Yaqin: w.dueSoon,
      "O'tgan": w.overdue,
    }));
  }, [workshops]);

  const creationTrend = useMemo(() => {
    if (!instruments) return [];
    const map = new Map<string, number>();
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, 0);
    }
    for (const inst of instruments) {
      const d = new Date((inst as any).createdAt || "");
      if (isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (map.has(key)) map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([key, count]) => {
      const [, m] = key.split("-");
      return { month: MONTH_NAMES[parseInt(m, 10) - 1], count };
    });
  }, [instruments]);

  const upcoming = useMemo(() => {
    if (!instruments) return [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const in30 = new Date(now);
    in30.setDate(in30.getDate() + 30);
    return instruments
      .filter((i) => i.status === "due_soon" || i.status === "overdue")
      .sort((a, b) => a.qolganKun - b.qolganKun)
      .slice(0, 10);
  }, [instruments]);

  const total = instruments?.length ?? 0;
  const overdue = instruments?.filter((i) => i.status === "overdue").length ?? 0;
  const dueSoon = instruments?.filter((i) => i.status === "due_soon").length ?? 0;
  const healthPct = total > 0 ? Math.round(((total - overdue) / total) * 100) : 100;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">Statistika</h1>
        <p className="text-[#6E6E73] mt-1 text-sm">
          Barcha asboblar va sexlar bo'yicha holat tahlili.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#6E6E73]" />
        </div>
      ) : (
        <>
          {/* Top KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] rounded-xl p-5 shadow-sm border border-[#BFDBFE] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#2563EB]" />
              <p className="text-xs text-[#1E40AF]/80 font-medium mb-1">Jami asboblar</p>
              <p className="text-3xl font-semibold text-[#1E40AF]">{total}</p>
            </div>
            <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl p-5 shadow-sm border border-[#A7F3D0] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#16A34A]" />
              <p className="text-xs text-[#15803D]/80 font-medium mb-1">Sog'lomlik</p>
              <p className="text-3xl font-semibold text-[#15803D]">{healthPct}%</p>
            </div>
            <div className="bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] rounded-xl p-5 shadow-sm border border-[#FDE68A] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#D97706]" />
              <p className="text-xs text-[#B45309]/80 font-medium mb-1">Yaqinlashmoqda</p>
              <p className="text-3xl font-semibold text-[#B45309]">{dueSoon}</p>
            </div>
            <div className="bg-gradient-to-br from-[#FFF1F2] to-[#FEE2E2] rounded-xl p-5 shadow-sm border border-[#FECACA] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#DC2626]" />
              <p className="text-xs text-[#B91C1C]/80 font-medium mb-1">Muddati o'tgan</p>
              <p className="text-3xl font-semibold text-[#B91C1C]">{overdue}</p>
            </div>
          </div>

          {/* Workshop bar chart + Status pie */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 bg-white rounded-xl shadow-sm p-5 border border-[#E5E5EA]">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-[#0071E3]" />
                <h2 className="text-sm font-semibold text-[#1D1D1F]">Sex bo'yicha holat</h2>
              </div>
              {workshopBar.length === 0 ? (
                <p className="text-center text-sm text-[#6E6E73] py-10">Ma'lumot yo'q</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={workshopBar} barGap={2} barSize={14}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#6E6E73" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#6E6E73" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: "1px solid #E5E5EA", fontSize: 12 }}
                      cursor={{ fill: "#F5F5F7" }}
                    />
                    <Bar dataKey="Soz" fill={STATUS_COLORS.active} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Yaqin" fill={STATUS_COLORS.due_soon} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="O'tgan" fill={STATUS_COLORS.overdue} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
              <div className="flex justify-center gap-5 mt-1">
                {[
                  { label: "Soz", color: STATUS_COLORS.active },
                  { label: "Yaqin", color: STATUS_COLORS.due_soon },
                  { label: "O'tgan", color: STATUS_COLORS.overdue },
                ].map((l) => (
                  <div key={l.label} className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                    <span className="text-xs text-[#6E6E73]">{l.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-5 border border-[#E5E5EA]">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4 text-[#0071E3]" />
                <h2 className="text-sm font-semibold text-[#1D1D1F]">Holat taqsimoti</h2>
              </div>
              {statusPie.length === 0 ? (
                <div className="flex h-40 items-center justify-center">
                  <p className="text-sm text-[#6E6E73]">Asboblar yo'q</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusPie}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusPie.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: "1px solid #E5E5EA", fontSize: 12 }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Creation trend */}
          <div className="bg-white rounded-xl shadow-sm p-5 border border-[#E5E5EA]">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-[#0071E3]" />
              <h2 className="text-sm font-semibold text-[#1D1D1F]">Oylik asbob qo'shilishi (so'nggi 12 oy)</h2>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={creationTrend} barSize={22}>
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#6E6E73" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#6E6E73" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #E5E5EA", fontSize: 12 }}
                  cursor={{ fill: "#F5F5F7" }}
                  formatter={(v: any) => [v, "Asbob"]}
                />
                <Bar dataKey="count" fill="#0071E3" radius={[4, 4, 0, 0]} name="Asbob" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Upcoming / overdue table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-[#E5E5EA]">
            <div className="px-5 py-4 border-b border-[#F5F5F7] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#D97706]" />
              <h2 className="text-sm font-semibold text-[#1D1D1F]">E'tibor talab qiluvchi asboblar</h2>
            </div>
            {upcoming.length === 0 ? (
              <div className="flex h-28 items-center justify-center gap-2 text-[#6E6E73] text-sm">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                Barcha asboblar soz holda
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-xs font-semibold text-[#3730A3] uppercase tracking-wider bg-[#EEF2FF]">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Nomi</th>
                    <th className="px-5 py-3 text-left font-semibold">Sex</th>
                    <th className="px-5 py-3 text-left font-semibold">Keyingi qiyoslov</th>
                    <th className="px-5 py-3 text-right font-semibold">Holat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F5F7]">
                  {upcoming.map((inst) => (
                    <tr key={inst.id} className="hover:bg-[#F5F5F7] transition-colors">
                      <td className="px-5 py-3 font-medium text-[#1D1D1F]">{inst.nomi}</td>
                      <td className="px-5 py-3 text-[#6E6E73]">{inst.sex}</td>
                      <td className="px-5 py-3 text-[#1D1D1F]">
                        {new Date(inst.keyingiQiyoslov).toLocaleDateString("uz-UZ", {
                          day: "2-digit", month: "2-digit", year: "numeric"
                        })}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {inst.status === "overdue" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#C0392B]">
                            <Clock className="w-3 h-3" />
                            {Math.abs(inst.qolganKun)} kun o'tdi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#B45309]">
                            <Clock className="w-3 h-3" />
                            {inst.qolganKun} kun qoldi
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
