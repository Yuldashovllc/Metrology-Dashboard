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
        <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">Sexlar</h1>
        <p className="text-[#6E6E73] mt-1 text-sm">
          Zavoddagi barcha sexlar va ularning qiyoslov holati.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#6E6E73]" />
        </div>
      ) : !workshops?.length ? (
        <div className="flex h-48 flex-col items-center justify-center gap-3 text-center">
          <Wrench className="w-10 h-10 text-[#E5E5EA]" />
          <p className="text-sm text-[#6E6E73]">Hali asboblar qo'shilmagan.</p>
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
                className="bg-white rounded-xl shadow-sm p-5 text-left hover:shadow-md transition-all group relative overflow-hidden"
                style={{ borderTop: `3px solid ${borderColor}` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#1D1D1F] group-hover:text-[#0071E3] transition-colors">
                      {w.sex}
                    </h2>
                    <p className="text-xs text-[#6E6E73] mt-0.5">{w.total} ta asbob</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#E5E5EA] group-hover:text-[#0071E3] transition-colors mt-0.5" />
                </div>

                <div className="w-full bg-[#F5F5F7] rounded-full h-1.5 mb-4">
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
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                    <span className="text-[#6E6E73]">Soz: <strong className="text-[#1D1D1F]">{w.active}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                    <span className="text-[#6E6E73]">Yaqin: <strong className="text-[#1D1D1F]">{w.dueSoon}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
                    <span className="text-[#6E6E73]">O'tgan: <strong className="text-[#1D1D1F]">{w.overdue}</strong></span>
                  </div>
                </div>

                {hasOverdue && (
                  <div className="absolute top-4 right-10 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-[#DC2626]" />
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
