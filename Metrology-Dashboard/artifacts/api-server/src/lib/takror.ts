import { and, sql } from "drizzle-orm";
import { db, instrumentsTable } from "@workspace/db";
import { kichik } from "./instrument-query";

// Tranzaksiya ichidagi ulanish (db.transaction callback argumenti).
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbYoki = typeof db | Tx;

// Bir xil nom va zavod raqamli asbobni ikki kishi bir vaqtda qo'shmasligi uchun
// "tekshir, keyin yoz" qadamlari bitta qulf ostida bajariladi. Qulf faqat shu
// tranzaksiya tugaguncha turadi (pg_advisory_xact_lock). Raqam ixtiyoriy, lekin
// barcha joylarda bir xil bo'lishi shart.
const TAKROR_QULF = 724301;

export async function takrorQulfi(tx: Tx): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(${TAKROR_QULF})`);
}

// Kalit: nom va zavod raqami, katta-kichik harf va chetdagi bo'shliqlarsiz.
// Import ham shu kalitni ishlatadi, shuning uchun ikkala joy bir xil solishtiradi.
export function takrorKaliti(nomi: string, zavodRaqami: string): string {
  return `${nomi.trim().toLowerCase()}\u0000${zavodRaqami.trim().toLowerCase()}`;
}

// Bir xil nom va zavod raqamli asbob (hisobdan chiqarilganlar ham).
export async function findDuplicate(nomi: string, zavodRaqami: string, ex: DbYoki = db) {
  const [row] = await ex
    .select({ id: instrumentsTable.id, holat: instrumentsTable.holat })
    .from(instrumentsTable)
    .where(
      and(
        sql`${kichik(sql`trim(${instrumentsTable.nomi})`)} = ${nomi.trim().toLowerCase()}`,
        sql`${kichik(sql`trim(${instrumentsTable.zavodRaqami})`)} = ${zavodRaqami.trim().toLowerCase()}`,
      ),
    )
    .limit(1);
  return row ?? null;
}
