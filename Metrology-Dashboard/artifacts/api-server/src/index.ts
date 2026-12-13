import app from "./app";
import { logger } from "./lib/logger";
import { startScheduler } from "./lib/scheduler";
import { ensureInitialAdmin, purgeExpiredSessions } from "./lib/auth";
import { ensureWorkshops } from "./lib/workshops";
import { ensureBilimBazasi } from "./lib/bilim";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

try {
  await ensureInitialAdmin();
  await purgeExpiredSessions();
  await ensureWorkshops();
} catch (err) {
  logger.error({ err }, "Foydalanuvchilar yoki sexlar jadvalini tekshirib bo'lmadi. `pnpm --filter @workspace/db run push` bajarilganmi?");
  process.exit(1);
}
// Bilim bazasining boshlang'ich maqolalari. Xato bo'lsa server baribir ishlayveradi
// (masalan, yangi jadvallar uchun `db push` hali bajarilmagan bo'lsa).
try {
  const yangi = await ensureBilimBazasi();
  if (yangi.maqolalar || yangi.atamalar) logger.info(yangi, "Bilim bazasiga boshlang'ich yozuvlar qo'shildi");
} catch (err) {
  logger.warn({ err }, "Bilim bazasi jadvallari topilmadi. `pnpm --filter @workspace/db run push` bajaring.");
}
setInterval(() => {
  purgeExpiredSessions().catch((err) => logger.warn({ err }, "Eskirgan sessiyalarni tozalashda xato"));
}, 60 * 60 * 1000).unref();

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  startScheduler();
});
