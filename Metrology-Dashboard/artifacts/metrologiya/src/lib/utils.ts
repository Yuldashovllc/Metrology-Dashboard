import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { z } from "zod";
import { format, parseISO } from "date-fns";
import type { QueryClient } from "@tanstack/react-query";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Asbob o'zgarganda unga bog'liq hamma ro'yxatlarni yangilaydi:
// ro'yxat, sahifa, sexlar, umumiy sonlar, arxiv va karta.
export function refreshInstruments(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("/api/instruments"),
  });
}

export const instrumentSchema = z.object({
  nomi: z.string().min(1, "Asbob nomi kiritilishi shart"),
  zavodRaqami: z.string().min(1, "Zavod raqami kiritilishi shart"),
  sex: z.string().min(1, "Sex/Bo'lim kiritilishi shart"),
  keyingiQiyoslov: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Sanani YYYY-MM-DD formatida kiriting"),
  izoh: z.string().optional(),
  turi: z.string().max(200, "200 belgidan oshmasin").optional(),
  diapazon: z.string().max(200, "200 belgidan oshmasin").optional(),
  aniqlikSinfi: z.string().max(200, "200 belgidan oshmasin").optional(),
  oxirgiQiyoslov: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Sanani YYYY-MM-DD formatida kiriting")
    .optional(),
  mpiOy: z
    .string()
    .regex(/^(\d{1,3})?$/, "Oylar sonini butun son bilan kiriting")
    .refine((v) => !v || (Number(v) >= 1 && Number(v) <= 240), "1 dan 240 oygacha")
    .optional(),
  guvohnomaRaqami: z.string().max(200, "200 belgidan oshmasin").optional(),
  tashkilot: z.string().max(200, "200 belgidan oshmasin").optional(),
  holat: z.enum(["ishlatilmoqda", "tamirda", "konservatsiyada"]).optional(),
}).refine(
  (v) => !v.oxirgiQiyoslov || !v.keyingiQiyoslov || v.oxirgiQiyoslov < v.keyingiQiyoslov,
  { path: ["keyingiQiyoslov"], message: "Keyingi sana oxirgi qiyoslashdan keyin bo'lishi kerak" },
);

export type InstrumentFormValues = z.infer<typeof instrumentSchema>;

export const BOSH_FORMA: InstrumentFormValues = {
  nomi: "",
  zavodRaqami: "",
  sex: "",
  keyingiQiyoslov: "",
  izoh: "",
  turi: "",
  diapazon: "",
  aniqlikSinfi: "",
  oxirgiQiyoslov: "",
  mpiOy: "",
  guvohnomaRaqami: "",
  tashkilot: "",
  holat: "ishlatilmoqda",
};

type KartaApi = {
  turi: string | null;
  diapazon: string | null;
  aniqlikSinfi: string | null;
  oxirgiQiyoslov: string | null;
  mpiOy: number | null;
  guvohnomaRaqami: string | null;
  tashkilot: string | null;
};

/** Forma qiymatlarini API ga: bo'sh matn -> null, MPI -> son. */
export function formaToApi(v: InstrumentFormValues) {
  const bosh = (s?: string) => (s && s.trim() ? s.trim() : null);
  const karta: KartaApi = {
    turi: bosh(v.turi),
    diapazon: bosh(v.diapazon),
    aniqlikSinfi: bosh(v.aniqlikSinfi),
    oxirgiQiyoslov: bosh(v.oxirgiQiyoslov),
    mpiOy: v.mpiOy ? Number(v.mpiOy) : null,
    guvohnomaRaqami: bosh(v.guvohnomaRaqami),
    tashkilot: bosh(v.tashkilot),
  };
  return {
    nomi: v.nomi,
    zavodRaqami: v.zavodRaqami,
    sex: v.sex,
    keyingiQiyoslov: v.keyingiQiyoslov,
    izoh: v.izoh ?? "",
    ...karta,
    holat: v.holat ?? "ishlatilmoqda",
  };
}

type ApiAsbob = { [K in keyof KartaApi]?: KartaApi[K] } & {
  nomi: string;
  zavodRaqami: string;
  sex: string;
  keyingiQiyoslov: string;
  izoh?: string | null;
  holat: string;
};

/** API dagi asbobni forma qiymatlariga. */
export function apiToForma(a: ApiAsbob): InstrumentFormValues {
  const holat = a.holat === "tamirda" || a.holat === "konservatsiyada" ? a.holat : "ishlatilmoqda";
  return {
    nomi: a.nomi,
    zavodRaqami: a.zavodRaqami,
    sex: a.sex,
    keyingiQiyoslov: a.keyingiQiyoslov,
    izoh: a.izoh ?? "",
    turi: a.turi ?? "",
    diapazon: a.diapazon ?? "",
    aniqlikSinfi: a.aniqlikSinfi ?? "",
    oxirgiQiyoslov: a.oxirgiQiyoslov ?? "",
    mpiOy: a.mpiOy ? String(a.mpiOy) : "",
    guvohnomaRaqami: a.guvohnomaRaqami ?? "",
    tashkilot: a.tashkilot ?? "",
    holat,
  };
}

/** YYYY-MM-DD ga oy qo'shish (31-yanvar + 1 oy = 28/29-fevral). */
export function addMonthsYmd(ymd: string, months: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

export const HOLAT_NOMI: Record<string, string> = {
  ishlatilmoqda: "Ishlatilmoqda",
  tamirda: "Ta'mirda",
  konservatsiyada: "Konservatsiyada",
  hisobdan_chiqarilgan: "Hisobdan chiqarilgan",
};

export function formatDateUz(dateString: string): string {
  try {
    return format(parseISO(dateString), "dd.MM.yyyy");
  } catch (e) {
    return dateString;
  }
}

/** Server qaytargan xato matnini (`{ error: "..." }`) oladi, bo'lmasa zaxira matnni. */
export function apiErrorText(err: unknown, fallback: string): string {
  const data = (err as { data?: unknown } | null)?.data;
  if (data && typeof data === "object" && typeof (data as { error?: unknown }).error === "string") {
    return (data as { error: string }).error;
  }
  return fallback;
}
