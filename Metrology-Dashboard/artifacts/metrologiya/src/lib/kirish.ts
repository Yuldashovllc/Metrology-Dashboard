// Kirish sahifasi (landing) uchun yordamchi funksiyalar.

export interface OchiqKorsatkichlar {
  asboblar: number;
  yaqinQiyoslov: number;
  yaqinKunlar: number;
  etalonlar: number;
  maqolalar: number;
  hujjatlar: number;
  sexlar: number;
}

// 15000 -> "15 000" (o'zbekcha yozuvda minglar bo'shliq bilan ajratiladi).
export function sonniFormatla(n: number): string {
  const butun = Math.max(0, Math.round(n));
  return String(butun).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// Sanash animatsiyasi uchun: 0..1 oraliqdagi vaqtni sekinlashuvchi egri chiziqqa o'tkazadi.
export function sekinlash(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

export async function korsatkichlarniOl(
  signal?: AbortSignal,
): Promise<OchiqKorsatkichlar> {
  const res = await fetch("/api/ochiq/korsatkichlar", { signal });
  if (!res.ok) throw new Error(`Ko'rsatkichlar olinmadi (${res.status})`);
  return (await res.json()) as OchiqKorsatkichlar;
}
