import { cn, formatDateUz } from "@/lib/utils";
import { MUDDAT_RANGLARI, MUDDAT_TARTIBI, muddatMatni, muddatRangi } from "@/lib/muddat";

// Poverka muddati belgisi. Rang bilan birga nuqta va matn bor, shunda oq-qora
// chop etishda yoki rangni yaxshi ajratmaydigan odam uchun ham tushunarli.
export function MuddatBelgisi({
  status,
  qolganKun,
  matn,
  className,
}: {
  status: string;
  qolganKun: number;
  /** Matnni o'zgartirish kerak bo'lsa (masalan etalon uchun "Yaroqli"). */
  matn?: string;
  className?: string;
}) {
  const r = muddatRangi(status);
  return (
    <span
      className={cn(
        "muddat-belgisi inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap",
        className,
      )}
      style={{ background: `var(${r.fon})`, color: `var(${r.matn})` }}
      data-muddat={status}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: `var(${r.toq})` }} aria-hidden />
      {matn ?? muddatMatni(status, qolganKun)}
    </span>
  );
}

// Jadval qatorining chap chetidagi rangli chiziq (birinchi katakka qo'yiladi).
export function muddatChizigi(status: string): React.CSSProperties {
  return { boxShadow: `inset 3px 0 0 var(${muddatRangi(status).toq})` };
}

// Keyingi qiyoslash sanasi, holat rangida. Muddati o'tganda qalin.
export function MuddatSana({ sana, status }: { sana: string; status: string }) {
  const r = muddatRangi(status);
  const rangli = status === "overdue" || status === "due_soon";
  return (
    <span
      className={cn("tabular-nums", status === "overdue" && "font-semibold")}
      style={rangli ? { color: `var(${r.matn})` } : undefined}
    >
      {formatDateUz(sana)}
    </span>
  );
}

// Ranglar izohi: qizil, sariq, yashil nimani bildiradi.
export function MuddatLegendasi({ kun = 30, className }: { kun?: number; className?: string }) {
  const izoh: Record<string, string> = {
    overdue: "muddati o'tgan",
    due_soon: `${kun} kun ichida`,
    active: "joyida",
    konservatsiya: "konservatsiyada",
  };
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[color:var(--c-6e6e73)]", className)}>
      {MUDDAT_TARTIBI.map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: `var(${MUDDAT_RANGLARI[s].toq})` }} aria-hidden />
          {izoh[s]}
        </span>
      ))}
    </div>
  );
}
