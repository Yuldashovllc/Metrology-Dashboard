import { Router, type IRouter } from "express";
import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import {
  db,
  requestsTable,
  usersTable,
  instrumentsTable,
  REQUEST_TYPES,
  REQUEST_STATUSES,
  type RequestStatus,
  type RequestType,
} from "@workspace/db";
import { getUser, requireAdmin, requireAuth } from "../lib/auth";

// So'rovlar: har bir kirgan foydalanuvchi so'rov yubora oladi (sex vakili ham),
// shuning uchun bu router umumiy "faqat admin yozadi" qoidasidan oldin ulanadi.
// Sex vakili faqat o'z so'rovlarini ko'radi; admin hammasini ko'radi va holatini o'zgartiradi.
const router: IRouter = Router();

const MAX_TEXT = 500;

function cleanText(v: unknown, max = MAX_TEXT): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

const selectFields = {
  id: requestsTable.id,
  turi: requestsTable.turi,
  asbobNomi: requestsTable.asbobNomi,
  zavodRaqami: requestsTable.zavodRaqami,
  instrumentId: requestsTable.instrumentId,
  sex: requestsTable.sex,
  aloqa: requestsTable.aloqa,
  izoh: requestsTable.izoh,
  holati: requestsTable.holati,
  javob: requestsTable.javob,
  createdAt: requestsTable.createdAt,
  updatedAt: requestsTable.updatedAt,
  createdBy: requestsTable.createdBy,
  muallif: sql<string | null>`coalesce(${usersTable.fullName}, ${usersTable.username})`,
};

router.get("/requests", requireAuth, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const conds: SQL[] = [];
  if (me.role !== "admin") conds.push(eq(requestsTable.createdBy, me.id));
  const holati = typeof req.query.holati === "string" ? req.query.holati : "";
  if ((REQUEST_STATUSES as readonly string[]).includes(holati)) conds.push(eq(requestsTable.holati, holati));

  const rows = await db
    .select(selectFields)
    .from(requestsTable)
    .leftJoin(usersTable, eq(requestsTable.createdBy, usersTable.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(requestsTable.createdAt))
    .limit(500);
  res.json(rows);
});

// Menyudagi belgi uchun: admin uchun yangi so'rovlar soni.
router.get("/requests/count", requireAuth, async (_req, res): Promise<void> => {
  const me = getUser(res)!;
  const conds: SQL[] = [eq(requestsTable.holati, "yangi")];
  if (me.role !== "admin") conds.push(eq(requestsTable.createdBy, me.id));
  const [{ value }] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(requestsTable)
    .where(and(...conds));
  res.json({ yangi: value });
});

router.post("/requests", requireAuth, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const turi = req.body?.turi as RequestType;
  if (!REQUEST_TYPES.includes(turi)) {
    res.status(400).json({ error: "So'rov turini tanlang" });
    return;
  }

  let instrumentId: number | null = null;
  let asbobNomi = cleanText(req.body?.asbobNomi, 200);
  let zavodRaqami = cleanText(req.body?.zavodRaqami, 100);
  let sex = cleanText(req.body?.sex, 100);

  // Asbob ro'yxatdan tanlangan bo'lsa, nomi/raqami/sexi bazadan olinadi.
  const rawId = Number(req.body?.instrumentId);
  if (Number.isInteger(rawId) && rawId > 0) {
    const [inst] = await db.select().from(instrumentsTable).where(eq(instrumentsTable.id, rawId));
    if (!inst) {
      res.status(400).json({ error: "Asbob topilmadi" });
      return;
    }
    instrumentId = inst.id;
    asbobNomi = inst.nomi;
    zavodRaqami = inst.zavodRaqami;
    sex = sex ?? inst.sex;
  }

  if (!asbobNomi || !sex) {
    res.status(400).json({ error: "Asbob nomi va sex majburiy" });
    return;
  }

  const [created] = await db
    .insert(requestsTable)
    .values({
      turi,
      asbobNomi,
      zavodRaqami,
      instrumentId,
      sex,
      aloqa: cleanText(req.body?.aloqa, 200),
      izoh: cleanText(req.body?.izoh),
      createdBy: me.id,
    })
    .returning();
  req.log.info({ id: created.id, by: me.username }, "Yangi so'rov");
  res.status(201).json(created);
});

router.patch("/requests/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Noto'g'ri ID" });
    return;
  }
  const holati = req.body?.holati as RequestStatus;
  if (!REQUEST_STATUSES.includes(holati)) {
    res.status(400).json({ error: "Noto'g'ri holat" });
    return;
  }
  const javob = req.body?.javob === undefined ? undefined : cleanText(req.body?.javob);
  const [updated] = await db
    .update(requestsTable)
    .set({ holati, ...(javob !== undefined ? { javob } : {}) })
    .where(eq(requestsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "So'rov topilmadi" });
    return;
  }
  res.json(updated);
});

router.delete("/requests/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Noto'g'ri ID" });
    return;
  }
  const deleted = await db.delete(requestsTable).where(eq(requestsTable.id, id)).returning({ id: requestsTable.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "So'rov topilmadi" });
    return;
  }
  res.status(204).end();
});

export default router;
