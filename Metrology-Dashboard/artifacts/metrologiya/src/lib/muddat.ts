// Poverka (qiyoslash) muddatining rangi va matni. Bitta manba: hamma ro'yxat,
// kartochka va jadvallar shu yerdan oladi, shunda rang hamma joyda bir xil.
//
//   qizil   — muddati o'tgan (overdue)
//   sariq   — muddat yaqin, server sozlamasi DUE_SOON_DAYS ichida (standart 30 kun)
//   yashil  — joyida (active)
//   kulrang — konservatsiyada, davriy qiyoslanmaydi
//
// Holatni server hisoblaydi (api-server/src/lib/status.ts), bu yerda faqat ko'rinish.

export type MuddatHolati = "active" | "due_soon" | "overdue" | "konservatsiya";

export interface MuddatRangi {
  /** Qisqa nomi: "Muddati o'tgan", "Yaqinlashmoqda", "Soz", "Konservatsiyada". */
  nomi: string;
  /** Belgi (badge) matni va foni. Juftlar uslublar.test.ts da kontrastga tekshiriladi. */
  matn: string;
  fon: string;
  /** To'q rang: nuqta, qator chetidagi chiziq, diagramma. */
  toq: string;
}

export const MUDDAT_RANGLARI: Record<MuddatHolati, MuddatRangi> = {
  overdue: { nomi: "Muddati o'tgan", matn: "--c-c0392b", fon: "--c-fee2e2", toq: "--c-dc2626" },
  due_soon: { nomi: "Yaqinlashmoqda", matn: "--c-b45309", fon: "--c-fef3c7", toq: "--c-d97706" },
  active: { nomi: "Soz", matn: "--c-1a7f37", fon: "--c-d1fadf", toq: "--c-16a34a" },
  konservatsiya: { nomi: "Konservatsiyada", matn: "--c-6e6e73", fon: "--c-f5f5f7", toq: "--c-6e6e73" },
};

export function muddatRangi(status: string): MuddatRangi {
  return MUDDAT_RANGLARI[status as MuddatHolati] ?? MUDDAT_RANGLARI.konservatsiya;
}

/** Kunlar bilan matn: "Muddati o'tgan, 12 kun", "Yaqinlashmoqda, 5 kun qoldi", "Bugun". */
export function muddatMatni(status: string, qolganKun: number): string {
  const r = muddatRangi(status);
  if (status === "konservatsiya") return r.nomi;
  if (status === "overdue") return `${r.nomi}, ${Math.abs(qolganKun)} kun`;
  if (qolganKun === 0) return `${r.nomi}, bugun`;
  return `${r.nomi}, ${qolganKun} kun qoldi`;
}

/** Qisqa kun matni (jadval ustuni uchun): "12 kun o'tdi", "bugun", "5 kun qoldi". */
export function kunMatni(status: string, qolganKun: number): string {
  if (status === "konservatsiya") return "—";
  if (qolganKun < 0) return `${Math.abs(qolganKun)} kun o'tdi`;
  if (qolganKun === 0) return "bugun";
  return `${qolganKun} kun qoldi`;
}

/** Tartib: avval eng xavflisi. Saralash va legenda uchun. */
export const MUDDAT_TARTIBI: MuddatHolati[] = ["overdue", "due_soon", "active", "konservatsiya"];
