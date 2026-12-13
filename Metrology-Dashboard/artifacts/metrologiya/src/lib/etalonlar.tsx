import type { ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { readError } from "@/lib/auth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// Etalonlar registri: turlar, API chaqiruvlari va umumiy ko'rinish qismlari.

export type EtalonStatus = "active" | "due_soon" | "overdue" | "konservatsiya" | "yaroqsiz";

export interface Etalon {
  id: number;
  nomi: string;
  zavodRaqami: string;
  turi: string | null;
  kattalik: string | null;
  diapazon: string | null;
  aniqlik: string | null;
  inventarRaqami: string | null;
  reestrRaqami: string | null;
  joylashuv: string | null;
  masul: string | null;
  mpiOy: number | null;
  oxirgiQiyoslov: string | null;
  keyingiQiyoslov: string;
  guvohnomaRaqami: string | null;
  tashkilot: string | null;
  oxirgiNatija: "yaroqli" | "yaroqsiz";
  holat: string;
  hisobdanChiqarilganAt: string | null;
  izoh: string | null;
  status: EtalonStatus;
  qolganKun: number;
  foydalanishSoni?: number;
  yaroqliEdi?: boolean;
}

export interface EtalonQiyoslash {
  id: number;
  etalonId: number;
  sana: string;
  amalQilishMuddati: string | null;
  natija: "yaroqli" | "yaroqsiz";
  guvohnomaRaqami: string | null;
  tashkilot: string | null;
  izoh: string | null;
  changedBy: string | null;
  createdAt: string;
}

export interface EtalonFoydalanish {
  shubhaliDan: string | null;
  items: {
    historyId: number;
    instrumentId: number;
    nomi: string;
    zavodRaqami: string;
    sex: string;
    holat: string;
    qiyoslashSanasi: string;
    changedBy: string | null;
    ogohlantirishSababi: string | null;
    yaroqliEdi: boolean;
  }[];
}

export interface AsbobEtaloni {
  historyId: number;
  etalonId: number;
  nomi: string;
  zavodRaqami: string;
  ogohlantirishSababi: string | null;
  yaroqliEdi: boolean;
}

/** Qiyoslash kuni yaroqli bo'lmagan etalon bilan, sabab yozilib saqlangan qiyoslash. */
export interface OgohlantirishliQiyoslash {
  historyId: number;
  instrumentId: number;
  nomi: string;
  zavodRaqami: string;
  sex: string;
  qiyoslashSanasi: string;
  ogohlantirishSababi: string;
  changedBy: string | null;
  etalonlar: string;
}

/** Yaroqsiz etalon bilan saqlash sababining eng kam uzunligi (server bilan bir xil). */
export const MIN_SABAB = 10;

export interface EtalonSummary {
  total: number;
  active: number;
  dueSoon: number;
  overdue: number;
  yaroqsiz: number;
  konservatsiya: number;
}

/** Server xatosi: matn va (bo'lsa) javobning o'zi. */
export class ApiXato extends Error {
  constructor(message: string, public status: number, public body: unknown) {
    super(message);
  }
}

export async function apiJson<T>(url: string, init?: { method?: string; json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? (init?.json !== undefined ? "POST" : "GET"),
    headers: init?.json !== undefined ? { "content-type": "application/json" } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
  });
  if (!res.ok) {
    const nusxa = res.clone();
    let body: unknown = null;
    try {
      body = await nusxa.json();
    } catch {
      /* JSON emas */
    }
    throw new ApiXato(await readError(res), res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Etalonlarga bog'liq hamma ro'yxatlarni yangilaydi. */
export function refreshEtalonlar(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("etalon"),
  });
}

export const LABEL = "text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide";
export const INPUT =
  "w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all disabled:opacity-90";
export const TUGMA =
  "inline-flex items-center justify-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white rounded-lg text-sm font-medium hover:bg-[color:var(--c-0071e3)]/90 transition-colors disabled:opacity-50";
export const TUGMA_OQ =
  "inline-flex items-center justify-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors disabled:opacity-50";
export const KARTA = "bg-[color:var(--surface)] rounded-xl shadow-sm";

const BADGE = "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap";

export function EtalonStatusBadge({ status, qolganKun }: { status: EtalonStatus; qolganKun: number }) {
  switch (status) {
    case "active":
      return <span className={`${BADGE} bg-[color:var(--c-d1fadf)] text-[color:var(--c-1a7f37)]`}>Yaroqli ({qolganKun} kun)</span>;
    case "due_soon":
      return <span className={`${BADGE} bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]`}>Yaqinlashmoqda ({qolganKun} kun)</span>;
    case "overdue":
      return <span className={`${BADGE} bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]`}>Muddati o'tgan ({Math.abs(qolganKun)} kun)</span>;
    case "yaroqsiz":
      return <span className={`${BADGE} bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]`}>Yaroqsiz deb topilgan</span>;
    case "konservatsiya":
      return <span className={`${BADGE} bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]`}>Konservatsiyada</span>;
  }
}

export function YaroqlilikBelgisi({ yaroqli }: { yaroqli: boolean }) {
  return yaroqli ? (
    <span className={`${BADGE} bg-[color:var(--c-d1fadf)] text-[color:var(--c-1a7f37)]`}>Yaroqli edi</span>
  ) : (
    <span className={`${BADGE} bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]`}>Yaroqsiz edi</span>
  );
}

/** Etalon kartasi maydonlari (yangi etalon va tahrirlash formasida bir xil). */
export const KARTA_MAYDONLARI: { name: keyof EtalonKartaForma; label: string; placeholder: string; majburiy?: boolean }[] = [
  { name: "nomi", label: "Etalon nomi", placeholder: "Masalan: Bosim kalibratori Metran-517", majburiy: true },
  { name: "zavodRaqami", label: "Zavod raqami", placeholder: "Seriya raqami", majburiy: true },
  { name: "turi", label: "Turi / razryadi", placeholder: "Masalan: 1-razryad ishchi etalon" },
  { name: "kattalik", label: "O'lchanadigan kattalik", placeholder: "Masalan: Bosim" },
  { name: "diapazon", label: "O'lchash diapazoni", placeholder: "Masalan: 0–25 MPa" },
  { name: "aniqlik", label: "Aniqlik", placeholder: "Sinf, xatolik yoki noaniqlik: ±0,02 %" },
  { name: "inventarRaqami", label: "Inventar raqami", placeholder: "" },
  { name: "reestrRaqami", label: "Davlat reestri raqami", placeholder: "O'lchash vositasi turi raqami" },
  { name: "joylashuv", label: "Saqlash joyi", placeholder: "Masalan: bosim laboratoriyasi" },
  { name: "masul", label: "Mas'ul shaxs", placeholder: "F.I.Sh." },
];

export const KATTALIKLAR = ["Bosim", "Harorat", "Sarf", "Sath", "Massa", "Elektr kattaliklar", "Gaz tarkibi", "Uzunlik", "Vaqt va chastota"];

export interface EtalonKartaForma {
  nomi: string;
  zavodRaqami: string;
  turi: string;
  kattalik: string;
  diapazon: string;
  aniqlik: string;
  inventarRaqami: string;
  reestrRaqami: string;
  joylashuv: string;
  masul: string;
  mpiOy: string;
  holat: string;
  izoh: string;
}

export function etalonniFormaga(e?: Etalon): EtalonKartaForma {
  return {
    nomi: e?.nomi ?? "",
    zavodRaqami: e?.zavodRaqami ?? "",
    turi: e?.turi ?? "",
    kattalik: e?.kattalik ?? "",
    diapazon: e?.diapazon ?? "",
    aniqlik: e?.aniqlik ?? "",
    inventarRaqami: e?.inventarRaqami ?? "",
    reestrRaqami: e?.reestrRaqami ?? "",
    joylashuv: e?.joylashuv ?? "",
    masul: e?.masul ?? "",
    mpiOy: e?.mpiOy ? String(e.mpiOy) : "",
    holat: e && e.holat !== "hisobdan_chiqarilgan" ? e.holat : "ishlatilmoqda",
    izoh: e?.izoh ?? "",
  };
}

/** Forma -> API: bo'sh matn null, MPI son. */
export function formaniApiga(f: EtalonKartaForma) {
  const b = (s: string) => (s.trim() ? s.trim() : null);
  return {
    nomi: f.nomi.trim(),
    zavodRaqami: f.zavodRaqami.trim(),
    turi: b(f.turi),
    kattalik: b(f.kattalik),
    diapazon: b(f.diapazon),
    aniqlik: b(f.aniqlik),
    inventarRaqami: b(f.inventarRaqami),
    reestrRaqami: b(f.reestrRaqami),
    joylashuv: b(f.joylashuv),
    masul: b(f.masul),
    mpiOy: f.mpiOy.trim() ? Number(f.mpiOy) : null,
    holat: f.holat,
    izoh: b(f.izoh),
  };
}

/** Etalon kartasi maydonlari (boshqariladigan forma). */
export function EtalonKartaMaydonlari({
  qiymat,
  ozgartir,
  disabled,
}: {
  qiymat: EtalonKartaForma;
  ozgartir: (v: EtalonKartaForma) => void;
  disabled?: boolean;
}) {
  const set = (k: keyof EtalonKartaForma) => (e: { target: { value: string } }) => ozgartir({ ...qiymat, [k]: e.target.value });
  return (
    <fieldset disabled={disabled} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {KARTA_MAYDONLARI.map((m) => (
          <label key={m.name} className="space-y-2 block">
            <span className={LABEL}>
              {m.label}
              {m.majburiy && " *"}
            </span>
            <input
              type="text"
              value={qiymat[m.name]}
              onChange={set(m.name)}
              placeholder={m.placeholder}
              required={m.majburiy}
              maxLength={200}
              list={m.name === "kattalik" ? "etalon-kattaliklar" : undefined}
              className={`${INPUT} ${m.name === "zavodRaqami" ? "font-mono" : ""}`}
            />
          </label>
        ))}
        <datalist id="etalon-kattaliklar">
          {KATTALIKLAR.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
        <label className="space-y-2 block">
          <span className={LABEL}>Qiyoslashlararo interval (MPI), oy</span>
          <input type="number" min={1} max={240} step={1} value={qiymat.mpiOy} onChange={set("mpiOy")} placeholder="Masalan: 12" className={INPUT} />
        </label>
        <label className="space-y-2 block">
          <span className={LABEL}>Holati</span>
          <select value={qiymat.holat} onChange={set("holat")} className={INPUT}>
            <option value="ishlatilmoqda">Ishlatilmoqda</option>
            <option value="tamirda">Ta'mirda</option>
            <option value="konservatsiyada">Konservatsiyada</option>
          </select>
        </label>
      </div>
      <label className="space-y-2 block">
        <span className={LABEL}>Izoh</span>
        <textarea value={qiymat.izoh} onChange={set("izoh")} maxLength={1000} className={`${INPUT} resize-none h-20 py-3`} />
      </label>
    </fieldset>
  );
}

/** Qaytarib bo'lmaydigan yoki muhim amal oldidan tasdiq oynasi. */
export function Tasdiq({
  tugma,
  sarlavha,
  matn,
  ha,
  onHa,
}: {
  tugma: ReactNode;
  sarlavha: string;
  matn: string;
  ha: string;
  onHa: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{tugma}</AlertDialogTrigger>
      <AlertDialogContent className="rounded-xl border-none shadow-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[color:var(--c-1d1d1f)]">{sarlavha}</AlertDialogTitle>
          <AlertDialogDescription className="text-[color:var(--c-6e6e73)]">{matn}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-lg text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] border-[color:var(--c-e5e5ea)]">
            Bekor qilish
          </AlertDialogCancel>
          <AlertDialogAction onClick={onHa} className="bg-[color:var(--c-c0392b)] hover:bg-[color:var(--c-c0392b)]/90 text-white rounded-lg border-none">
            {ha}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
