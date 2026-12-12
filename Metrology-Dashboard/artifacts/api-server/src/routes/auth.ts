import { Router, type IRouter, type Request } from "express";
import { asc, eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  MIN_PASSWORD_LENGTH,
  clearFailedLogins,
  createSession,
  destroySession,
  destroyUserSessions,
  getDummyHash,
  getUser,
  hashPassword,
  loginBlocked,
  recordFailedLogin,
  requireAdmin,
  requireAuth,
  verifyPassword,
} from "../lib/auth";

const router: IRouter = Router();

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,40}$/;

function clientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}

function str(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

// --- Kirish / chiqish -------------------------------------------------------

router.post("/auth/login", async (req, res): Promise<void> => {
  const ip = clientIp(req);
  if (loginBlocked(ip)) {
    res.status(429).json({ error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring." });
    return;
  }

  const username = str(req.body?.username)?.trim() ?? "";
  const password = str(req.body?.password) ?? "";
  if (!username || !password) {
    res.status(400).json({ error: "Login va parolni kiriting" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  // Foydalanuvchi yo'q bo'lsa ham xesh tekshiriladi: javob vaqti bir xil bo'ladi.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) {
    recordFailedLogin(ip);
    req.log.warn({ username }, "Muvaffaqiyatsiz kirish urinishi");
    res.status(401).json({ error: "Login yoki parol noto'g'ri" });
    return;
  }

  clearFailedLogins(ip);
  await createSession(res, user.id);
  res.json({ id: user.id, username: user.username, fullName: user.fullName, role: user.role });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  await destroySession(req, res);
  res.status(204).end();
});

router.get("/auth/me", requireAuth, (_req, res): void => {
  res.json(getUser(res));
});

router.post("/auth/password", requireAuth, async (req, res): Promise<void> => {
  const me = getUser(res)!;
  const current = str(req.body?.currentPassword) ?? "";
  const next = str(req.body?.newPassword) ?? "";
  if (next.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Yangi parol kamida ${MIN_PASSWORD_LENGTH} belgi bo'lishi kerak` });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, me.id));
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    res.status(400).json({ error: "Joriy parol noto'g'ri" });
    return;
  }
  await db.update(usersTable).set({ passwordHash: await hashPassword(next) }).where(eq(usersTable.id, me.id));
  // Boshqa qurilmalardagi sessiyalar yopiladi, joriy qurilmada yangi sessiya ochiladi.
  await destroyUserSessions(me.id);
  await createSession(res, me.id);
  res.json({ ok: true });
});

// --- Foydalanuvchilarni boshqarish (faqat admin) ---------------------------

const publicUser = {
  id: usersTable.id,
  username: usersTable.username,
  fullName: usersTable.fullName,
  role: usersTable.role,
  createdAt: usersTable.createdAt,
};

router.get("/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select(publicUser).from(usersTable).orderBy(asc(usersTable.username));
  res.json(users);
});

router.post("/users", requireAdmin, async (req, res): Promise<void> => {
  const username = str(req.body?.username)?.trim() ?? "";
  const fullName = str(req.body?.fullName)?.trim() || null;
  const password = str(req.body?.password) ?? "";
  const role = req.body?.role === "admin" ? "admin" : "viewer";

  if (!USERNAME_RE.test(username)) {
    res.status(400).json({ error: "Login 3–40 belgi: lotin harflari, raqam, nuqta, chiziqcha" });
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Parol kamida ${MIN_PASSWORD_LENGTH} belgi bo'lishi kerak` });
    return;
  }
  const [exists] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username));
  if (exists) {
    res.status(409).json({ error: "Bunday login allaqachon bor" });
    return;
  }

  const [created] = await db
    .insert(usersTable)
    .values({ username, fullName, role, passwordHash: await hashPassword(password) })
    .returning(publicUser);
  req.log.info({ by: getUser(res)?.username, username, role }, "Foydalanuvchi yaratildi");
  res.status(201).json(created);
});

router.post("/users/:id/password", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const password = str(req.body?.password) ?? "";
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Noto'g'ri ID" });
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Parol kamida ${MIN_PASSWORD_LENGTH} belgi bo'lishi kerak` });
    return;
  }
  const updated = await db
    .update(usersTable)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(usersTable.id, id))
    .returning({ id: usersTable.id });
  if (updated.length === 0) {
    res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    return;
  }
  await destroyUserSessions(id);
  res.json({ ok: true });
});

router.delete("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Noto'g'ri ID" });
    return;
  }
  if (id === getUser(res)?.id) {
    res.status(400).json({ error: "O'zingizni o'chira olmaysiz" });
    return;
  }
  const deleted = await db.delete(usersTable).where(eq(usersTable.id, id)).returning({ id: usersTable.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "Foydalanuvchi topilmadi" });
    return;
  }
  req.log.info({ by: getUser(res)?.username, id }, "Foydalanuvchi o'chirildi");
  res.status(204).end();
});

export default router;
