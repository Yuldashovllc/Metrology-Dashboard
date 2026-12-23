import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Download, Loader2, Plus, Search, X,
} from "lucide-react";
import type { Instrument } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { apiJson } from "@/lib/etalonlar";
import { SexSelect } from "@/lib/sexlar";
import { HOLAT_NOMI, addMonthsYmd, formatDateUz } from "@/lib/utils";
import {
  BOSH_FILTR, HAJMLAR, filtrniOqi, filtrniYoz, serverParametrlari, type JadvalFiltri,
} from "@/lib/asboblar";
import { MuddatBelgisi, MuddatLegendasi, MuddatSana, muddatChizigi } from "@/components/muddat-belgisi";

type Sahifa = { items: Instrument[]; total: number; limit: number; offset: number };

const MAYDON =
  "w-full px-3 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border border-transparent focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all";
const TUGMA_OQ =
  "inline-flex items-center gap-2 px-3 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const BELGI = "text-xs font-medium text-[color:var(--c-6e6e73)]";

// Kompyuter vaqt mintaqasidagi bugungi sana (zavod Asia/Tashkent; filtr tugmalari uchun yetarli).
function bugungiSana(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function kunQosh(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function oyOxiri(ymd: string): string {
  return kunQosh(`${addMonthsYmd(`${ymd.slice(0, 7)}-01`, 1)}`, -1);
}

// Tezkor filtrlar: bir bosishda keng tarqalgan ro'yxatlar.
function tezkorFiltrlar(bugun: string): { nomi: string; f: Partial<JadvalFiltri> }[] {
  return [
    { nomi: "Muddati o'tgan", f: { status: "overdue" } },
    { nomi: "Shu hafta", f: { dan: bugun, gacha: kunQosh(bugun, 7) } },
    { nomi: "Shu oy", f: { dan: `${bugun.slice(0, 7)}-01`, gacha: oyOxiri(bugun) } },
    { nomi: "30 kun ichida", f: { status: "due_soon" } },
    { nomi: "Konservatsiyada", f: { status: "konservatsiya" } },
  ];
}

const USTUNLAR: { nomi: string; tartib?: string; sinf?: string }[] = [
  { nomi: "Nomi", tartib: "nomi" },
  { nomi: "Zavod raqami", tartib: "zavod" },
  { nomi: "Turi" },
  { nomi: "Sex", tartib: "sex" },
  { nomi: "Oxirgi qiyoslov" },
  { nomi: "Keyingi qiyoslov", tartib: "muddat" },
  { nomi: "Muddat", sinf: "text-right" },
];

// Asboblar jadvali: 15 000 qatorgacha. Qidiruv, filtr, tartib va sahifalash serverda,
// Excel fayl ekrandagi filtr bilan bir xil ro'yxatni beradi. Filtr manzilda saqlanadi,
// shuning uchun havolani boshqa xodimga yuborsa, u ham shu ro'yxatni ko'radi.
export default function AsboblarPage() {
  const [, setLocation] = useLocation();
  const { isAdmin } = useAuth();
  const [f, setF] = useState<JadvalFiltri>(() => filtrniOqi(window.location.search));
  const [qidiruv, setQidiruv] = useState(f.search);
  const bugun = useMemo(bugungiSana, []);

  // Qidiruv maydoni yozib bo'lingandan keyin (0,4 s) filtrga o'tadi.
  useEffect(() => {
    const t = setTimeout(() => {
      setF((eski) => (eski.search === qidiruv ? eski : { ...eski, search: qidiruv, sahifa: 0 }));
    }, 400);
    return () => clearTimeout(t);
  }, [qidiruv]);

  // Filtr manzil qatoriga yoziladi (tarixga yangi qadam qo'shmasdan).
  useEffect(() => {
    const q = filtrniYoz(f);
    const yangi = `${window.location.pathname}${q ? `?${q}` : ""}`;
    if (yangi !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", yangi);
    }
  }, [f]);

  const ozgartir = (o: Partial<JadvalFiltri>) => setF((eski) => ({ ...eski, ...o, sahifa: "sahifa" in o ? o.sahifa! : 0 }));

  const serverQ = serverParametrlari(f);
  const sorov = new URLSearchParams(serverQ);
  sorov.set("limit", String(f.hajm));
  sorov.set("offset", String(f.sahifa * f.hajm));
  const url = `/api/instruments/page?${sorov.toString()}`;

  const { data, isLoading, isFetching, isError, error } = useQuery({
    // "/api/instruments" bilan boshlanadi: asbob o'zgarganda refreshInstruments buni ham yangilaydi.
    queryKey: [url],
    queryFn: () => apiJson<Sahifa>(url),
    placeholderData: keepPreviousData,
  });
  const jami = data?.total ?? 0;
  const sahifalar = Math.max(1, Math.ceil(jami / f.hajm));

  // Oxirgi sahifadagi asboblar o'chirilsa yoki filtr toraysa, mavjud sahifaga qaytamiz.
  useEffect(() => {
    if (data && f.sahifa > 0 && f.sahifa >= sahifalar) ozgartir({ sahifa: sahifalar - 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, f.sahifa, sahifalar]);

  const filtrBor = filtrniYoz({ ...f, tartib: BOSH_FILTR.tartib, hajm: BOSH_FILTR.hajm, sahifa: 0 }) !== "";
  const tozala = () => {
    setQidiruv("");
    setF({ ...BOSH_FILTR, hajm: f.hajm, tartib: f.tartib });
  };

  const exportUrl = `/api/instruments/export${serverQ.toString() ? `?${serverQ.toString()}` : ""}`;

  const ustunniBos = (t: string) => ozgartir({ tartib: f.tartib === t ? `-${t}` : t });

  return (
    <div className="space-y-5 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Asboblar</h1>
          <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">
            Hamma asboblar: qidiruv, filtr va Excelga eksport bir joyda.
          </p>
        </div>
        <div className="flex gap-3">
          <a className={TUGMA_OQ} href={exportUrl} target="_blank" rel="noreferrer" data-testid="button-export-excel">
            <Download className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Excel ({jami})
          </a>
          {isAdmin && (
            <button
              onClick={() => setLocation("/instruments/new")}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
              data-testid="button-add-instrument"
            >
              <Plus className="w-4 h-4" />
              Yangi qo'shish
            </button>
          )}
        </div>
      </div>

      {/* Filtrlar */}
      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm border border-[color:var(--c-e5e5ea)] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <label className="lg:col-span-2 space-y-1">
            <span className={BELGI}>Qidiruv</span>
            <span className="relative block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[color:var(--c-6e6e73)]" />
              <input
                type="text"
                value={qidiruv}
                onChange={(e) => setQidiruv(e.target.value)}
                placeholder="Nomi, zavod raqami, turi yoki guvohnoma raqami"
                className={`${MAYDON} pl-9`}
                data-testid="input-search"
              />
            </span>
          </label>
          <label className="space-y-1">
            <span className={BELGI}>Sex</span>
            <SexSelect value={f.sex} onChange={(sex) => ozgartir({ sex })} placeholder="Barcha sexlar" className={MAYDON} />
          </label>
          <label className="space-y-1">
            <span className={BELGI}>Muddat holati</span>
            <select value={f.status} onChange={(e) => ozgartir({ status: e.target.value })} className={MAYDON} data-testid="select-status">
              <option value="">Barchasi</option>
              <option value="overdue">Muddati o'tgan</option>
              <option value="due_soon">30 kun ichida</option>
              <option value="active">Joyida (soz)</option>
              <option value="konservatsiya">Konservatsiyada</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className={BELGI}>Keyingi qiyoslov, dan</span>
            <input type="date" value={f.dan} max={f.gacha || undefined} onChange={(e) => ozgartir({ dan: e.target.value })} className={MAYDON} />
          </label>
          <label className="space-y-1">
            <span className={BELGI}>gacha</span>
            <input type="date" value={f.gacha} min={f.dan || undefined} onChange={(e) => ozgartir({ gacha: e.target.value })} className={MAYDON} />
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-3 justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tezkor filtrlar">
            {tezkorFiltrlar(bugun).map((t) => {
              const faol = Object.entries(t.f).every(([k, v]) => f[k as keyof JadvalFiltri] === v);
              return (
                <button
                  key={t.nomi}
                  type="button"
                  onClick={() => ozgartir({ status: "", dan: "", gacha: "", ...t.f })}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    faol
                      ? "bg-[color:var(--c-0071e3)] text-white border-transparent"
                      : "bg-[color:var(--surface)] text-[color:var(--c-1d1d1f)] border-[color:var(--c-e5e5ea)] hover:bg-[color:var(--c-f5f5f7)]"
                  }`}
                >
                  {t.nomi}
                </button>
              );
            })}
            {filtrBor && (
              <button type="button" onClick={tozala} className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]">
                <X className="w-3.5 h-3.5" />
                Filtrni tozalash
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="space-y-1">
              <span className={BELGI}>Asbob holati</span>
              <select value={f.holat} onChange={(e) => ozgartir({ holat: e.target.value })} className={MAYDON}>
                <option value="">Barchasi</option>
                <option value="ishlatilmoqda">{HOLAT_NOMI.ishlatilmoqda}</option>
                <option value="tamirda">{HOLAT_NOMI.tamirda}</option>
                <option value="konservatsiyada">{HOLAT_NOMI.konservatsiyada}</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className={BELGI}>Sahifada</span>
              <select value={f.hajm} onChange={(e) => ozgartir({ hajm: Number(e.target.value) })} className={MAYDON}>
                {HAJMLAR.map((h) => (
                  <option key={h} value={h}>{h} ta</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-sm text-[color:var(--c-1d1d1f)]" data-testid="text-total">
          {isLoading ? "Yuklanmoqda..." : `${jami} ta asbob topildi`}
        </p>
        <MuddatLegendasi />
      </div>

      <div className={`bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden transition-opacity ${isFetching && !isLoading ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-semibold text-[color:var(--c-3730a3)] uppercase tracking-wider bg-[color:var(--c-eef2ff)]">
              <tr>
                {USTUNLAR.map((u) => {
                  const faol = u.tartib && f.tartib.replace(/^-/, "") === u.tartib;
                  const teskari = f.tartib.startsWith("-");
                  return (
                    <th key={u.nomi} className={`px-4 py-3 font-semibold whitespace-nowrap ${u.sinf ?? ""}`} aria-sort={faol ? (teskari ? "descending" : "ascending") : undefined}>
                      {u.tartib ? (
                        <button type="button" onClick={() => ustunniBos(u.tartib!)} className="inline-flex items-center gap-1 uppercase hover:underline">
                          {u.nomi}
                          {faol && (teskari ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />)}
                        </button>
                      ) : (
                        u.nomi
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--c-e5e5ea)]">
              {isLoading ? (
                <tr>
                  <td colSpan={USTUNLAR.length} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[color:var(--c-6e6e73)]" />
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={USTUNLAR.length} className="h-32 text-center text-[color:var(--c-c0392b)]">
                    {error instanceof Error ? error.message : "Ro'yxatni yuklab bo'lmadi"}
                  </td>
                </tr>
              ) : data?.items.length === 0 ? (
                <tr>
                  <td colSpan={USTUNLAR.length} className="h-32 text-center text-[color:var(--c-6e6e73)]">
                    {filtrBor ? "Bu filtr bo'yicha asbob topilmadi" : "Ma'lumot topilmadi"}
                  </td>
                </tr>
              ) : (
                data?.items.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-[color:var(--c-f5f5f7)] transition-colors cursor-pointer"
                    onClick={() => setLocation(`/instruments/${a.id}`)}
                  >
                    <td className="px-4 py-3 font-medium text-[color:var(--c-1d1d1f)]" style={muddatChizigi(a.status)}>{a.nomi}</td>
                    <td className="px-4 py-3 text-[color:var(--c-6e6e73)] font-mono text-xs">{a.zavodRaqami}</td>
                    <td className="px-4 py-3 text-[color:var(--c-6e6e73)]">{a.turi ?? "—"}</td>
                    <td className="px-4 py-3 text-[color:var(--c-1d1d1f)]">{a.sex}</td>
                    <td className="px-4 py-3 text-[color:var(--c-6e6e73)] tabular-nums">{a.oxirgiQiyoslov ? formatDateUz(a.oxirgiQiyoslov) : "—"}</td>
                    <td className="px-4 py-3"><MuddatSana sana={a.keyingiQiyoslov} status={a.status} /></td>
                    <td className="px-4 py-3 text-right"><MuddatBelgisi status={a.status} qolganKun={a.qolganKun} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {jami > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[color:var(--c-e5e5ea)] text-sm text-[color:var(--c-6e6e73)]">
            <span data-testid="text-page-range">
              {f.sahifa * f.hajm + 1}–{Math.min((f.sahifa + 1) * f.hajm, jami)} / {jami} ta asbob
            </span>
            {sahifalar > 1 && (
              <div className="flex items-center gap-1.5">
                <button type="button" className={TUGMA_OQ} onClick={() => ozgartir({ sahifa: 0 })} disabled={f.sahifa === 0} aria-label="Birinchi sahifa">
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button type="button" className={TUGMA_OQ} onClick={() => ozgartir({ sahifa: f.sahifa - 1 })} disabled={f.sahifa === 0} data-testid="button-page-prev">
                  <ChevronLeft className="w-4 h-4" />
                  Oldingi
                </button>
                <span className="tabular-nums px-2">{f.sahifa + 1} / {sahifalar}</span>
                <button type="button" className={TUGMA_OQ} onClick={() => ozgartir({ sahifa: f.sahifa + 1 })} disabled={f.sahifa >= sahifalar - 1} data-testid="button-page-next">
                  Keyingi
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button type="button" className={TUGMA_OQ} onClick={() => ozgartir({ sahifa: sahifalar - 1 })} disabled={f.sahifa >= sahifalar - 1} aria-label="Oxirgi sahifa">
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
