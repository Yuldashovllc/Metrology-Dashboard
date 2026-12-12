import { useLocation } from "wouter";
import { useListWorkshops } from "@workspace/api-client-react";
import { Loader2, ChevronRight, Wrench, AlertCircle } from "lucide-react";

export default function Workshops() {
  const [, setLocation] = useLocation();
  const { data: workshops, isLoading } = useListWorkshops();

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
            const borderColor = hasOverdue
              ? "#DC2626"
              : hasDueSoon
              ? "#D97706"
              : "#16A34A";

            return (
              <button
                key={w.sex}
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
            );
          })}
        </div>
      )}
    </div>
  );
}
