import { db, hujjatlarTable } from "@workspace/db";
import { BOSHLANGICH_HUJJATLAR } from "./hujjatlar-boshlangich";

/**
 * Boshlang'ich hujjatlarni bazaga qo'shadi. Kaliti bazada bor yozuvlarga tegmaydi
 * (xodim tahrirlagan yoki arxivlagan bo'lsa ham). Qo'shilgan yozuvlar sonini qaytaradi.
 */
export async function ensureHujjatlar(): Promise<number> {
  const rows = await db
    .insert(hujjatlarTable)
    .values(
      BOSHLANGICH_HUJJATLAR.map((h) => ({
        nomi: h.nomi,
        raqami: h.raqami,
        turi: h.turi,
        holati: h.holati,
        nashr: h.nashr,
        qollanilishi: h.qollanilishi,
        havola: h.havola,
        izoh: h.izoh,
        tekshirilganSana: h.tekshirilganSana,
        tizimKaliti: h.kalit,
      })),
    )
    .onConflictDoNothing({ target: hujjatlarTable.tizimKaliti })
    .returning({ id: hujjatlarTable.id });
  return rows.length;
}

// Server jarayonida bir marta: birinchi so'rovda ishga tushadi (xato bo'lsa keyingi so'rovda qayta urinadi).
let tayyor: Promise<unknown> | null = null;
export function hujjatlarTayyor(): Promise<unknown> {
  if (!tayyor) {
    tayyor = ensureHujjatlar().catch((e) => {
      tayyor = null;
      throw e;
    });
  }
  return tayyor;
}
