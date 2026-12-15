import { Router, type IRouter } from "express";
import { isNull, ne, sql } from "drizzle-orm";
import {
  db,
  instrumentsTable,
  etalonlarTable,
  maqolalarTable,
  hujjatlarTable,
  SEXLAR,
  HOLAT_HISOBDAN_CHIQARILGAN,
} from "@workspace/db";
import { filtrSharti, holatSanoqlari } from "../lib/instrument-query";
import { DUE_SOON_DAYS } from "../lib/status";

const router: IRouter = Router();

// Kirish sahifasi uchun ochiq ko'rsatkichlar (kirmagan foydalanuvchi ham ko'radi).
// Faqat umumiy sonlar qaytadi: asbob nomi, zavod raqami, sex yoki muddati o'tganlar
// soni bu yerda YO'Q. Batafsil ma'lumot faqat tizimga kirgandan keyin ko'rinadi.
router.get("/ochiq/korsatkichlar", async (_req, res): Promise<void> => {
  const [[asbob], [etalon], [maqola], [hujjat]] = await Promise.all([
    db.select(holatSanoqlari()).from(instrumentsTable).where(filtrSharti({})),
    db
      .select({ soni: sql<number>`count(*)::int` })
      .from(etalonlarTable)
      .where(ne(etalonlarTable.holat, HOLAT_HISOBDAN_CHIQARILGAN)),
    db
      .select({ soni: sql<number>`count(*)::int` })
      .from(maqolalarTable)
      .where(isNull(maqolalarTable.arxivlanganAt)),
    db
      .select({ soni: sql<number>`count(*)::int` })
      .from(hujjatlarTable)
      .where(isNull(hujjatlarTable.arxivlanganAt)),
  ]);

  res.set("Cache-Control", "public, max-age=60");
  res.json({
    asboblar: asbob?.total ?? 0,
    yaqinQiyoslov: asbob?.dueSoon ?? 0,
    yaqinKunlar: DUE_SOON_DAYS,
    etalonlar: etalon?.soni ?? 0,
    maqolalar: maqola?.soni ?? 0,
    hujjatlar: hujjat?.soni ?? 0,
    sexlar: SEXLAR.length,
  });
});

export default router;
