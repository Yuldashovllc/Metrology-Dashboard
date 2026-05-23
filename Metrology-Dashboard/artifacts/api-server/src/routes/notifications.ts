import { Router, type IRouter } from "express";
import { computeStatus, isSmtpConfigured, sendNotificationEmail } from "../lib/email";
import { getSchedulerState } from "../lib/scheduler";
import { db, instrumentsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/notifications/status", async (_req, res): Promise<void> => {
  const configured = isSmtpConfigured();
  const rows = await db.select().from(instrumentsTable);

  let overdue = 0;
  let dueSoon = 0;
  for (const row of rows) {
    const { status } = computeStatus(row.keyingiQiyoslov);
    if (status === "overdue") overdue++;
    else if (status === "due_soon") dueSoon++;
  }

  res.json({
    configured,
    smtpTo: process.env.SMTP_TO ?? null,
    overdueCount: overdue,
    dueSoonCount: dueSoon,
  });
});

router.get("/notifications/schedule", (_req, res): void => {
  const state = getSchedulerState();
  res.json({
    active: state.active,
    mode: state.mode,
    cronExpr: state.cronExpr || null,
    lastRun: state.lastRun,
    lastResult: state.lastResult,
    nextRun: state.nextRun,
  });
});

router.post("/notifications/send", async (_req, res): Promise<void> => {
  if (!isSmtpConfigured()) {
    res.status(400).json({
      error: "SMTP sozlanmagan. SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS va SMTP_TO muhit o'zgaruvchilarini kiriting.",
    });
    return;
  }

  const result = await sendNotificationEmail();

  if (!result.success && result.error) {
    res.status(500).json({ error: "Xabar yuborishda xatolik yuz berdi. SMTP sozlamalarini tekshiring." });
    return;
  }

  if (result.skipped) {
    res.json({ message: "Barcha asboblar muddatida. Xabar yuborish shart emas.", overdueCount: 0, dueSoonCount: 0 });
    return;
  }

  res.json({
    success: true,
    message: `Xabar muvaffaqiyatli yuborildi: ${process.env.SMTP_TO}`,
    overdueCount: result.overdueCount,
    dueSoonCount: result.dueSoonCount,
  });
});

export default router;
