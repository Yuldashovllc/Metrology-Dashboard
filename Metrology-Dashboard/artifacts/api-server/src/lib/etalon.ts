import { desc, eq, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import {
  etalonlarTable,
  etalonQiyoslashlariTable,
  HOLAT_KONSERVATSIYADA,
  type Etalon,
} from "@workspace/db";
import { computeStatus } from "./status";
import type { Tx } from "./takror";

export type EtalonStatus = "active" | "due_soon" | "overdue" | "konservatsiya" | "yaroqsiz";

// Etalon holati. Oxirgi qiyoslash "yaroqsiz" bo'lsa, muddatidan qat'i nazar yaroqsiz.
export function etalonStatusi(e: Pick<Etalon, "keyingiQiyoslov" | "holat" | "oxirgiNatija">): {
  status: EtalonStatus;
  qolganKun: number;
} {
  const { status, qolganKun } = computeStatus(e.keyingiQiyoslov, e.holat);
  if (e.holat === HOLAT_KONSERVATSIYADA) return { status: "konservatsiya", qolganKun };
  if (e.oxirgiNatija === "yaroqsiz") return { status: "yaroqsiz", qolganKun };
  return { status, qolganKun };
}

// Etalon berilgan kuni yaroqli edimi (SQL ifoda, boolean).
// Qoida: shu kungacha (shu kun ham) bo'lgan eng so'nggi qiyoslash yozuvi
// "yaroqli" bo'lishi va uning amal qilish muddati shu kundan oldin tugamagan
// bo'lishi kerak. Yaroqsiz yozuv oldingi guvohnomaning qolgan muddatini bekor qiladi.
// Yozuv umuman bo'lmasa — yaroqsiz.
export function yaroqliEdiSql(etalonId: SQLWrapper | number, sana: SQLWrapper | string): SQL<boolean> {
  // Ichki jadvalga taxallus (eqz) beriladi: drizzle bitta jadvalli so'rovda ustun
  // nomini jadvalsiz yozadi, taxallussiz "id" ichki jadvalga tegishli bo'lib qolardi.
  return sql<boolean>`coalesce((
    select eqz.natija = 'yaroqli' and eqz.amal_qilish_muddati >= ${sana}::date
    from etalon_qiyoslashlari eqz
    where eqz.etalon_id = ${etalonId} and eqz.sana <= ${sana}::date
    order by eqz.sana desc, eqz.id desc
    limit 1
  ), false)`;
}

// Tashqi so'rov ustunlariga jadval nomi bilan murojaat (yaroqliEdiSql uchun).
export const ETALON_ID_USTUNI = sql.raw(`"etalonlar"."id"`);
export const QIYOSLASH_SANASI_USTUNI = sql.raw(`"calibration_history"."qiyoslash_sanasi"`);

// Qiyoslash yozuvlari o'zgargandan keyin etalon kartasidagi oxirgi qiyoslash,
// keyingi muddat, guvohnoma va natijani yozuvlardan qayta hisoblaydi.
export async function etalonniYangila(tx: Tx, etalonId: number): Promise<void> {
  const q = etalonQiyoslashlariTable;
  const yozuvlar = await tx
    .select()
    .from(q)
    .where(eq(q.etalonId, etalonId))
    .orderBy(desc(q.sana), desc(q.id));
  if (yozuvlar.length === 0) return;
  const oxirgi = yozuvlar[0];
  const oxirgiYaroqli = yozuvlar.find((y) => y.natija === "yaroqli" && y.amalQilishMuddati);
  await tx
    .update(etalonlarTable)
    .set({
      oxirgiQiyoslov: oxirgi.sana,
      oxirgiNatija: oxirgi.natija,
      keyingiQiyoslov: oxirgi.natija === "yaroqli" && oxirgi.amalQilishMuddati
        ? oxirgi.amalQilishMuddati
        : (oxirgiYaroqli?.amalQilishMuddati ?? oxirgi.sana),
      guvohnomaRaqami: oxirgi.guvohnomaRaqami,
      tashkilot: oxirgi.tashkilot,
    })
    .where(eq(etalonlarTable.id, etalonId));
}
