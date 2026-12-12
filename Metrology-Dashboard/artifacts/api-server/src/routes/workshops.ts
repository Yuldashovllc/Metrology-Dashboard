import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, instrumentsTable, requestsTable, SEXLAR, isRasmiySex } from "@workspace/db";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Rasmiy sexlar ro'yxati: formalar va filtrlar uchun (hamma kirgan foydalanuvchi).
router.get("/workshops/official", (_req, res): void => {
  res.json({ names: SEXLAR });
});

// Ro'yxatda yo'q eski nomni rasmiy sexga ko'chirish (faqat admin: POST adminForWrites orqali).
// Asboblar va so'rovlardagi nom birga o'zgaradi.
router.post("/workshops/rename", async (req, res): Promise<void> => {
  const from = typeof req.body?.from === "string" ? req.body.from : "";
  const to = typeof req.body?.to === "string" ? req.body.to : "";
  if (!from.trim()) {
    res.status(400).json({ error: "Eski sex nomi ko'rsatilmagan." });
    return;
  }
  if (!isRasmiySex(to)) {
    res.status(400).json({ error: "Yangi sex ro'yxatdagi sexlardan biri bo'lishi kerak." });
    return;
  }
  if (from === to) {
    res.status(400).json({ error: "Eski va yangi nom bir xil." });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const inst = await tx
      .update(instrumentsTable)
      .set({ sex: to })
      .where(eq(instrumentsTable.sex, from))
      .returning({ id: instrumentsTable.id });
    const reqs = await tx
      .update(requestsTable)
      .set({ sex: to })
      .where(eq(requestsTable.sex, from))
      .returning({ id: requestsTable.id });
    return { asboblar: inst.length, sorovlar: reqs.length };
  });

  logger.info({ from, to, ...result }, "Sex nomi ko'chirildi");
  res.json(result);
});

export default router;
