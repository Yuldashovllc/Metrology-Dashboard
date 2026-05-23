import cron from "node-cron";
import { logger } from "./logger";
import { sendNotificationEmail, isSmtpConfigured } from "./email";

type ScheduleMode = "daily" | "weekly" | "off";

interface SchedulerState {
  mode: ScheduleMode;
  cronExpr: string;
  active: boolean;
  lastRun: string | null;
  lastResult: "success" | "skipped" | "error" | null;
  nextRun: string | null;
}

const state: SchedulerState = {
  mode: "off",
  cronExpr: "",
  active: false,
  lastRun: null,
  lastResult: null,
  nextRun: null,
};

function parseModeFromEnv(): { mode: ScheduleMode; cronExpr: string } {
  const raw = (process.env.NOTIFY_SCHEDULE ?? "").toLowerCase().trim();
  const hour = parseInt(process.env.NOTIFY_HOUR ?? "8", 10);
  const h = isNaN(hour) || hour < 0 || hour > 23 ? 8 : hour;

  if (raw === "daily") return { mode: "daily", cronExpr: `0 ${h} * * *` };
  if (raw === "weekly") return { mode: "weekly", cronExpr: `0 ${h} * * 1` };
  if (raw && cron.validate(raw)) return { mode: "daily", cronExpr: raw };
  return { mode: "off", cronExpr: "" };
}

function computeNextRun(cronExpr: string): string | null {
  try {
    const now = new Date();
    const parts = cronExpr.split(" ");
    if (parts.length < 5) return null;
    const [, hour, , , dayOfWeek] = parts;
    const h = parseInt(hour, 10);
    const next = new Date(now);
    next.setSeconds(0);
    next.setMilliseconds(0);
    next.setMinutes(0);
    next.setHours(h);

    if (dayOfWeek === "*") {
      if (next <= now) next.setDate(next.getDate() + 1);
    } else {
      const targetDow = parseInt(dayOfWeek, 10);
      const currentDow = next.getDay();
      let daysUntil = (targetDow - currentDow + 7) % 7;
      if (daysUntil === 0 && next <= now) daysUntil = 7;
      next.setDate(next.getDate() + daysUntil);
    }
    return next.toISOString();
  } catch {
    return null;
  }
}

export function startScheduler(): void {
  const { mode, cronExpr } = parseModeFromEnv();

  if (mode === "off" || !cronExpr) {
    logger.info("Email scheduler is disabled (NOTIFY_SCHEDULE not set or set to 'off')");
    state.active = false;
    state.mode = "off";
    return;
  }

  state.mode = mode;
  state.cronExpr = cronExpr;
  state.active = true;
  state.nextRun = computeNextRun(cronExpr);

  logger.info({ cronExpr, mode }, "Email scheduler started");

  cron.schedule(cronExpr, async () => {
    logger.info("Scheduled email notification triggered");
    state.lastRun = new Date().toISOString();

    if (!isSmtpConfigured()) {
      logger.warn("Scheduled email skipped — SMTP not configured");
      state.lastResult = "skipped";
      state.nextRun = computeNextRun(cronExpr);
      return;
    }

    const result = await sendNotificationEmail();
    state.lastResult = result.skipped ? "skipped" : result.success ? "success" : "error";
    state.nextRun = computeNextRun(cronExpr);

    logger.info(
      { result: state.lastResult, overdueCount: result.overdueCount, dueSoonCount: result.dueSoonCount },
      "Scheduled email notification complete"
    );
  });
}

export function getSchedulerState(): SchedulerState {
  return { ...state };
}
