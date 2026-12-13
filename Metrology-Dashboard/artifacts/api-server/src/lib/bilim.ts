import { db, maqolalarTable, atamalarTable } from "@workspace/db";
import { BOSHLANGICH_ATAMALAR, BOSHLANGICH_MAQOLALAR } from "./bilim-boshlangich";

// Boshlang'ich maqola va atamalarni bazaga qo'shadi. Kaliti (tizim_kaliti)
// bazada bor yozuvlarga tegmaydi: xodim tahrirlagan yoki arxivlagan yozuv
// o'zgarmaydi va qayta paydo bo'lmaydi. Har safar ishga tushganda xavfsiz.
export async function ensureBilimBazasi(): Promise<{ maqolalar: number; atamalar: number }> {
  const m = await db
    .insert(maqolalarTable)
    .values(
      BOSHLANGICH_MAQOLALAR.map((q) => ({
        sarlavha: q.sarlavha,
        kategoriya: q.kategoriya,
        qisqacha: q.qisqacha,
        matn: q.matn,
        manbalar: q.manbalar,
        teglar: q.teglar,
        tizimKaliti: q.kalit,
      })),
    )
    .onConflictDoNothing({ target: maqolalarTable.tizimKaliti })
    .returning({ id: maqolalarTable.id });
  const a = await db
    .insert(atamalarTable)
    .values(
      BOSHLANGICH_ATAMALAR.map((t) => ({
        atama: t.atama,
        ruscha: t.ruscha,
        inglizcha: t.inglizcha,
        tarif: t.tarif,
        manba: t.manba,
        tizimKaliti: t.kalit,
      })),
    )
    .onConflictDoNothing({ target: atamalarTable.tizimKaliti })
    .returning({ id: atamalarTable.id });
  return { maqolalar: m.length, atamalar: a.length };
}
