import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { z } from "zod";
import { format, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const instrumentSchema = z.object({
  nomi: z.string().min(1, "Asbob nomi kiritilishi shart"),
  zavodRaqami: z.string().min(1, "Zavod raqami kiritilishi shart"),
  sex: z.string().min(1, "Sex/Bo'lim kiritilishi shart"),
  keyingiQiyoslov: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Sanani YYYY-MM-DD formatida kiriting"),
  izoh: z.string().optional(),
});

export type InstrumentFormValues = z.infer<typeof instrumentSchema>;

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
