import { useQuery } from "@tanstack/react-query";

// Bilim bazasi uchun turlar va so'rovlar.

export interface Kategoriya {
  kalit: string;
  nomi: string;
  soni: number;
}

export interface MaqolaQator {
  id: number;
  sarlavha: string;
  kategoriya: string;
  qisqacha: string | null;
  teglar: string | null;
  tayyor: boolean;
  arxivlanganAt: string | null;
  updatedAt: string;
}

export interface Maqola extends MaqolaQator {
  matn: string;
  manbalar: string | null;
  createdAt: string;
  muallif: string | null;
  tahrirchi: string | null;
}

export interface Atama {
  id: number;
  atama: string;
  ruscha: string | null;
  inglizcha: string | null;
  tarif: string;
  manba: string | null;
  tayyor: boolean;
  arxivlanganAt: string | null;
  updatedAt: string;
}

export class ApiXato extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function bilimApi<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(path, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...(rest.headers ?? {}) } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (!res.ok) {
    let text = `Xato: ${res.status}`;
    try {
      const b = await res.json();
      if (b && typeof b.error === "string") text = b.error;
    } catch {
      /* JSON emas */
    }
    throw new ApiXato(res.status, text);
  }
  return (await res.json()) as T;
}

export const BILIM_KALIT = "/api/bilim";

export function useKategoriyalar() {
  return useQuery({
    queryKey: [BILIM_KALIT, "kategoriyalar"],
    queryFn: () => bilimApi<{ kategoriyalar: Kategoriya[]; atamalar: number }>("/api/bilim/kategoriyalar"),
    staleTime: 60_000,
  });
}

export function kategoriyaNomi(kategoriyalar: Kategoriya[] | undefined, kalit: string): string {
  return kategoriyalar?.find((k) => k.kalit === kalit)?.nomi ?? kalit;
}

/** "Manbalar" maydonini qatorlarga ajratadi (bo'sh qatorlarsiz). */
export function manbaQatorlari(manbalar: string | null): string[] {
  return (manbalar ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}
