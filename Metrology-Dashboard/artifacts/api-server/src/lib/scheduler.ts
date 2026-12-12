import cron from "node-cron";
import { logger } from "./logger";
import { sendNotificationEmail, isSmtpConfigured } from "./email";
import { APP_TIMEZONE } from "./status";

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

// Keyingi ishga tushish vaqti (APP_TIMEZONE bo'yicha). Faqat "0 H * * *" va
// "0 H * * D" ko'rinishidagi jadvallar uchun; boshqasida null.
function computeNextRun(cronExpr: string): string | null {
  const parts = cronExpr.trim().split(/\s+/);
  if (parts.length !== 5 || parts[0] !== "0" || parts[2] !== "*" || parts[3] !== "*") return null;
  const h = Number(parts[1]);
  const dow = parts[4] === "*" ? null : Number(parts[4]);
  if (!Number.isInteger(h) || (dow !== null && !Number.isInteger(dow))) return null;

  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: APP_TIMEZONE, hour: "numeric", hourCycle: "h23", weekday: "short" });
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const t = new Date();
  t.setUTCMinutes(0, 0, 0);
  for (let i = 0; i < 24 * 8; i++) {
    t.setUTCHours(t.getUTCHours() + 1);
    const p = fmt.formatToParts(t);
    const hour = Number(p.find((x) => x.type === "hour")?.value);
    const wd = days.indexOf(p.find((x) => x.type === "weekday")?.value ?? "");
    if (hour === h && (dow === null || wd === dow)) return t.toISOString();
  }
  return null;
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

  logger.info({ cronExpr, mode, timezone: APP_TIMEZONE }, "Email scheduler started");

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
  }, { timezone: APP_TIMEZONE });
}

export function getSchedulerState(): SchedulerState {
  return { ...state };
}
