import { useQuery } from "@tanstack/react-query";
import type { SelectHTMLAttributes } from "react";

// Rasmiy sexlar ro'yxati serverdan keladi (bitta manba: lib/db/src/sexlar.ts).
export function useSexlar(): string[] {
  const { data } = useQuery({
    queryKey: ["workshops-official"],
    queryFn: async () => {
      const res = await fetch("/api/workshops/official");
      if (!res.ok) throw new Error("Sexlar ro'yxatini yuklab bo'lmadi");
      return ((await res.json()) as { names: string[] }).names;
    },
    staleTime: Infinity,
  });
  return data ?? [];
}

export const ESKI_NOM = " (ro'yxatda yo'q)";

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> & {
  value: string;
  onChange: (value: string) => void;
  /** Bo'sh qiymat uchun matn, masalan "Sexni tanlang" yoki "Barcha sexlar". */
  placeholder?: string;
};

// Sex tanlash ro'yxati. Joriy qiymat ro'yxatda bo'lmasa (eski yozuv), u ham
// belgi bilan ko'rsatiladi, shunda asbobning boshqa maydonlarini saqlash mumkin.
export function SexSelect({ value, onChange, placeholder = "Sexni tanlang", ...rest }: Props) {
  const sexlar = useSexlar();
  const eski = value && sexlar.length > 0 && !sexlar.includes(value);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      <option value="">{placeholder}</option>
      {sexlar.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
      {eski && <option value={value}>{value + ESKI_NOM}</option>}
    </select>
  );
}
