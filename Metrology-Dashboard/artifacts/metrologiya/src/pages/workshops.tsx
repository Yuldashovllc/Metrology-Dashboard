import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListWorkshops } from "@workspace/api-client-react";
import { Loader2, ChevronRight, Wrench, AlertCircle, ArrowRight } from "lucide-react";
import { useAuth, readError } from "@/lib/auth";
import { useSexlar } from "@/lib/sexlar";
import { muddatRangi } from "@/lib/muddat";
import { useToast } from "@/hooks/use-toast";

// Ro'yxatda yo'q eski nomdagi asboblarni rasmiy sexga ko'chirish (faqat admin).
function EskiNomKochirish({ from, count }: { from: string; count: number }) {
  const sexlar = useSexlar();
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  async function kochir() {
    if (!to) return;
    if (!window.confirm(`"${from}" nomidagi ${count} ta asbob "${to}" sexiga o'tkazilsinmi?`)) return;
    setBusy(true);
    const res = await fetch("/api/workshops/rename", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, to }),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "Ko'chirib bo'lmadi", description: await readError(res), variant: "destructive" });
      return;
    }
    const r = (await res.json()) as { asboblar: number; sorovlar: number };
    toast({ title: "Ko'chirildi", description: `${r.asboblar} ta asbob va ${r.sorovlar} ta so'rov "${to}" sexiga o'tkazildi.` });
    void queryClient.invalidateQueries();
  }

  return (
    <div className="flex items-center gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
      <select
        value={to}
        onChange={(e) => setTo(e.target.value)}
        className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-xs"
        aria-label="Qaysi sexga ko'chirish"
      >
        <option value="">Qaysi sexga?</option>
        {sexlar.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button
        type="button"
        onClick={kochir}
        disabled={!to || busy}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[color:var(--c-0071e3)] text-white text-xs disabled:opacity-50"
      >
        {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ArrowRight className="w-3 h-3" />}
        Ko'chirish
      </button>
    </div>
  );
}

export default function Workshops() {
  const [, setLocation] = useLocation();
  const { data: workshops, isLoading } = useListWorkshops();
  const sexlar = useSexlar();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const healthScore = (w: { active: number; total: number; overdue: number }) => {
    if (w.total === 0) return 100;
    return Math.round(((w.total - w.overdue) / w.total) * 100);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Sexlar</h1>
        <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">
          Zavoddagi barcha sexlar va ularning qiyoslov holati.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[color:var(--c-6e6e73)]" />
        </div>
      ) : !workshops?.length ? (
        <div className="flex h-48 flex-col items-center justify-center gap-3 text-center">
          <Wrench className="w-10 h-10 text-[color:var(--c-e5e5ea)]" />
          <p className="text-sm text-[color:var(--c-6e6e73)]">Hali asboblar qo'shilmagan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {workshops.map((w) => {
            const score = healthScore(w);
            const hasOverdue = w.overdue > 0;
            const hasDueSoon = w.dueSoon > 0;
            // Kartochka rangi eng xavfli holat bo'yicha (lib/muddat.ts).
            const borderColor = `var(${muddatRangi(hasOverdue ? "overdue" : hasDueSoon ? "due_soon" : "active").toq})`;

            const eski = sexlar.length > 0 && !sexlar.includes(w.sex);

            return (
              <div key={w.sex} className="flex flex-col">
              <button
                onClick={() => setLocation(`/workshops/${encodeURIComponent(w.sex)}`)}
                className="bg-[color:var(--surface)] rounded-xl shadow-sm p-5 text-left hover:shadow-md transition-all group relative overflow-hidden"
                style={{ borderTop: `3px solid ${borderColor}` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-[color:var(--c-1d1d1f)] group-hover:text-[color:var(--c-0071e3)] transition-colors">
                      {w.sex}
                    </h2>
                    <p className="text-xs text-[color:var(--c-6e6e73)] mt-0.5">{w.total} ta asbob</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[color:var(--c-e5e5ea)] group-hover:text-[color:var(--c-0071e3)] transition-colors mt-0.5" />
                </div>

                <div className="w-full bg-[color:var(--c-f5f5f7)] rounded-full h-1.5 mb-4">
                  <div
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: `${score}%`,
                      backgroundColor: borderColor,
                    }}
                  />
                </div>

                <div className="flex gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[color:var(--c-16a34a)]" />
                    <span className="text-[color:var(--c-6e6e73)]">Soz: <strong className="text-[color:var(--c-1d1d1f)]">{w.active}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[color:var(--c-d97706)]" />
                    <span className="text-[color:var(--c-6e6e73)]">Yaqin: <strong className="text-[color:var(--c-1d1d1f)]">{w.dueSoon}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[color:var(--c-dc2626)]" />
                    <span className="text-[color:var(--c-6e6e73)]">O'tgan: <strong className="text-[color:var(--c-1d1d1f)]">{w.overdue}</strong></span>
                  </div>
                </div>

                {hasOverdue && (
                  <div className="absolute top-4 right-10 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-[color:var(--c-dc2626)]" />
                  </div>
                )}
              </button>
              {eski && (
                <div className="rounded-b-xl border border-t-0 border-[color:var(--c-e5e5ea)] px-4 py-3 text-xs bg-[color:var(--surface)]">
                  <p className="text-[color:var(--c-b45309)] font-medium">Bu nom sexlar ro'yxatida yo'q.</p>
                  {isAdmin ? (
                    <EskiNomKochirish from={w.sex} count={w.total} />
                  ) : (
                    <p className="text-[color:var(--c-6e6e73)] mt-1">Bo'lim xodimi uni to'g'ri sexga o'tkazadi.</p>
                  )}
                </div>
              )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
