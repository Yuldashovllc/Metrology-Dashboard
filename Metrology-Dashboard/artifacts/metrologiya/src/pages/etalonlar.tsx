import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Plus, Ruler, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { formatDateUz, HOLAT_NOMI } from "@/lib/utils";
import {
  apiJson,
  EtalonStatusBadge,
  INPUT,
  KARTA,
  TUGMA,
  type Etalon,
  type EtalonStatus,
  type EtalonSummary,
  type OgohlantirishliQiyoslash,
} from "@/lib/etalonlar";

const FILTRLAR: { qiymat: "" | EtalonStatus; nomi: string }[] = [
  { qiymat: "", nomi: "Hammasi" },
  { qiymat: "overdue", nomi: "Muddati o'tgan" },
  { qiymat: "yaroqsiz", nomi: "Yaroqsiz" },
  { qiymat: "due_soon", nomi: "Yaqinlashmoqda" },
  { qiymat: "active", nomi: "Yaroqli" },
  { qiymat: "konservatsiya", nomi: "Konservatsiyada" },
];

// Bo'lim etalonlari ro'yxati. Etalonlar soni odatda o'nlab, shuning uchun
// holat bo'yicha saralash brauzerda qilinadi.
export default function EtalonlarPage() {
  const { isAdmin } = useAuth();
  const [qidiruv, setQidiruv] = useState("");
  const [filtr, setFiltr] = useState<"" | EtalonStatus>("");
  const [arxiv, setArxiv] = useState(false);

  const { data: summary } = useQuery({
    queryKey: ["etalon-summary"],
    queryFn: () => apiJson<EtalonSummary>("/api/etalonlar/summary"),
  });
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["etalonlar", qidiruv.trim(), arxiv],
    queryFn: () =>
      apiJson<Etalon[]>(`/api/etalonlar?search=${encodeURIComponent(qidiruv.trim())}${arxiv ? "&arxiv=1" : ""}`),
    placeholderData: (oldingi) => oldingi,
  });
  const korinadi = filtr ? rows.filter((r) => r.status === filtr) : rows;
  const { data: ogohlantirishli = [] } = useQuery({
    queryKey: ["etalon-ogohlantirishli"],
    queryFn: () => apiJson<OgohlantirishliQiyoslash[]>("/api/etalonlar/ogohlantirishli"),
  });

  const kartalar = summary
    ? [
        { nomi: "Jami", son: summary.total, rang: "text-[color:var(--c-1d1d1f)]" },
        { nomi: "Muddati o'tgan", son: summary.overdue, rang: "text-[color:var(--c-c0392b)]" },
        { nomi: "Yaroqsiz", son: summary.yaroqsiz, rang: "text-[color:var(--c-c0392b)]" },
        { nomi: "Yaqinlashmoqda", son: summary.dueSoon, rang: "text-[color:var(--c-b45309)]" },
      ]
    : [];

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)] flex items-center gap-2">
            <Ruler className="w-6 h-6" /> Etalonlar
          </h1>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
            Bo'lim etalonlari, ularning qiyoslash muddati va qaysi asboblar ular bilan qiyoslangani.
          </p>
        </div>
        {isAdmin && !arxiv && (
          <Link href="/etalonlar/yangi" className={TUGMA}>
            <Plus className="w-4 h-4" /> Yangi etalon
          </Link>
        )}
      </div>

      {!arxiv && kartalar.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {kartalar.map((k) => (
            <div key={k.nomi} className={`${KARTA} px-5 py-4`}>
              <p className="text-xs text-[color:var(--c-6e6e73)]">{k.nomi}</p>
              <p className={`text-2xl font-semibold mt-1 ${k.rang}`}>{k.son}</p>
            </div>
          ))}
        </div>
      )}

      <div className={`${KARTA} p-4 flex flex-col md:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--c-6e6e73)]" />
          <input
            type="search"
            value={qidiruv}
            onChange={(e) => setQidiruv(e.target.value)}
            placeholder="Nomi, zavod raqami, kattalik yoki guvohnoma"
            className={`${INPUT} pl-9`}
          />
        </div>
        {!arxiv && (
          <select value={filtr} onChange={(e) => setFiltr(e.target.value as "" | EtalonStatus)} className={`${INPUT} md:w-56`} aria-label="Holat">
            {FILTRLAR.map((f) => (
              <option key={f.qiymat} value={f.qiymat}>
                {f.nomi}
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2 text-sm text-[color:var(--c-1d1d1f)] whitespace-nowrap px-1">
          <input type="checkbox" checked={arxiv} onChange={(e) => setArxiv(e.target.checked)} />
          Hisobdan chiqarilganlar
        </label>
      </div>

      <div className={`${KARTA} overflow-hidden`}>
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[color:var(--c-6e6e73)]" />
          </div>
        ) : korinadi.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[color:var(--c-6e6e73)]">
            {rows.length === 0 && !qidiruv && !arxiv
              ? isAdmin
                ? "Hali etalon qo'shilmagan. \"Yangi etalon\" tugmasi bilan boshlang."
                : "Hali etalon qo'shilmagan."
              : "Mos etalon topilmadi."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-[color:var(--c-6e6e73)] border-b border-[color:var(--c-f5f5f7)]">
                  <th className="px-5 py-3 font-medium">Etalon</th>
                  <th className="px-5 py-3 font-medium">Kattalik va diapazon</th>
                  <th className="px-5 py-3 font-medium">Aniqlik</th>
                  <th className="px-5 py-3 font-medium">Amal qiladi</th>
                  <th className="px-5 py-3 font-medium">Holat</th>
                  <th className="px-5 py-3 font-medium text-right">Qiyoslangan asboblar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                {korinadi.map((e) => (
                  <tr key={e.id}>
                    <td className="px-5 py-3">
                      <Link href={`/etalonlar/${e.id}`} className="font-medium text-[color:var(--c-0071e3)] hover:underline">
                        {e.nomi}
                      </Link>
                      <p className="text-xs font-mono text-[color:var(--c-6e6e73)] mt-0.5">SN: {e.zavodRaqami}</p>
                    </td>
                    <td className="px-5 py-3 text-[color:var(--c-1d1d1f)]">
                      {e.kattalik ?? "—"}
                      {e.diapazon && <p className="text-xs text-[color:var(--c-6e6e73)]">{e.diapazon}</p>}
                    </td>
                    <td className="px-5 py-3 text-[color:var(--c-1d1d1f)]">{e.aniqlik ?? "—"}</td>
                    <td className="px-5 py-3 font-mono text-[color:var(--c-1d1d1f)] whitespace-nowrap">{formatDateUz(e.keyingiQiyoslov)}</td>
                    <td className="px-5 py-3 space-y-1">
                      {arxiv ? (
                        <span className="text-xs text-[color:var(--c-6e6e73)]">Hisobdan chiqarilgan</span>
                      ) : (
                        <>
                          <EtalonStatusBadge status={e.status} qolganKun={e.qolganKun} />
                          {e.holat === "tamirda" && <p className="text-xs text-[color:var(--c-b45309)]">{HOLAT_NOMI.tamirda}</p>}
                        </>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-[color:var(--c-1d1d1f)]">{e.foydalanishSoni ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {ogohlantirishli.length > 0 && (
        <section className={`${KARTA} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[color:var(--c-f5f5f7)]">
            <h2 className="font-semibold text-[color:var(--c-c0392b)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Yaroqsiz etalon bilan saqlangan qiyoslashlar ({ogohlantirishli.length})
            </h2>
            <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
              Qiyoslash kuni etalon yaroqli bo'lmagan, lekin sabab yozilib saqlangan. Ichki tekshiruv va audit uchun (ISO/IEC 17025:2017, 7.10).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-[color:var(--c-6e6e73)] border-b border-[color:var(--c-f5f5f7)]">
                  <th className="px-5 py-3 font-medium">Sana</th>
                  <th className="px-5 py-3 font-medium">Asbob</th>
                  <th className="px-5 py-3 font-medium">Etalonlar</th>
                  <th className="px-5 py-3 font-medium">Sabab</th>
                  <th className="px-5 py-3 font-medium">Kim</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                {ogohlantirishli.map((q) => (
                  <tr key={q.historyId}>
                    <td className="px-5 py-3 font-mono whitespace-nowrap">{formatDateUz(q.qiyoslashSanasi)}</td>
                    <td className="px-5 py-3">
                      <Link href={`/instruments/${q.instrumentId}`} className="text-[color:var(--c-0071e3)] hover:underline">
                        {q.nomi}
                      </Link>
                      <p className="text-xs font-mono text-[color:var(--c-6e6e73)]">
                        SN: {q.zavodRaqami} · {q.sex}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-[color:var(--c-1d1d1f)]">{q.etalonlar}</td>
                    <td className="px-5 py-3 text-[color:var(--c-1d1d1f)]">{q.ogohlantirishSababi}</td>
                    <td className="px-5 py-3 text-[color:var(--c-6e6e73)]">{q.changedBy ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
