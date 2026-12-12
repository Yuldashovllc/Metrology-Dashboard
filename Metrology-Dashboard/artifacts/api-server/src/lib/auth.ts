import crypto from "node:crypto";
import { promisify } from "node:util";
import type { Request, Response, NextFunction } from "express";
import { eq, lt, count } from "drizzle-orm";
import { db, usersTable, sessionsTable, type UserRole } from "@workspace/db";
import { logger } from "./logger";

const scrypt = promisify(crypto.scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

export const SESSION_COOKIE = "metro_sid";
const SESSION_HOURS = Number(process.env.SESSION_HOURS ?? "12");
const SESSION_MS = (Number.isFinite(SESSION_HOURS) && SESSION_HOURS > 0 ? SESSION_HOURS : 12) * 3600 * 1000;
export const MIN_PASSWORD_LENGTH = 10;

export interface AuthUser {
  id: number;
  username: string;
  fullName: string | null;
  role: UserRole;
}

// ---------------------------------------------------------------------------
// Parol xeshlash (Node.js scrypt, qo'shimcha kutubxonasiz)
// Format: scrypt$<salt hex>$<hash hex>
// ---------------------------------------------------------------------------

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  const actual = await scrypt(password, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Foydalanuvchi topilmaganda ham vaqt bir xil ketishi uchun soxta xesh.
let dummyHash: string | null = null;
export async function getDummyHash(): Promise<string> {
  if (!dummyHash) dummyHash = await hashPassword(crypto.randomBytes(16).toString("hex"));
  return dummyHash;
}

// ---------------------------------------------------------------------------
// Sessiyalar
// ---------------------------------------------------------------------------

function tokenId(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function cookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;
  return process.env.NODE_ENV === "production";
}

export async function createSession(res: Response, userId: number): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MS);
  await db.insert(sessionsTable).values({ id: tokenId(token), userId, expiresAt });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token === "string" && token) {
    await db.delete(sessionsTable).where(eq(sessionsTable.id, tokenId(token)));
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export async function destroyUserSessions(userId: number): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.userId, userId));
}

async function loadUser(req: Request): Promise<AuthUser | null> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== "string" || !token) return null;

  const [row] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      fullName: usersTable.fullName,
      role: usersTable.role,
      expiresAt: sessionsTable.expiresAt,
    })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(eq(sessionsTable.id, tokenId(token)));

  if (!row) return null;
  if (row.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessionsTable).where(eq(sessionsTable.id, tokenId(token)));
    return null;
  }
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    role: row.role === "admin" ? "admin" : "viewer",
  };
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

export function getUser(res: Response): AuthUser | null {
  return (res.locals.user as AuthUser | undefined) ?? null;
}

export async function attachUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.locals.user = await loadUser(req);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(_req: Request, res: Response, next: NextFunction): void {
  if (!getUser(res)) {
    res.status(401).json({ error: "Tizimga kirish talab qilinadi" });
    return;
  }
  next();
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  const user = getUser(res);
  if (!user) {
    res.status(401).json({ error: "Tizimga kirish talab qilinadi" });
    return;
  }
  if (user.role !== "admin") {
    res.status(403).json({ error: "Bu amal uchun ruxsat yo'q" });
    return;
  }
  next();
}

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// O'qish hamma kirgan foydalanuvchiga, o'zgartirish faqat adminga.
export function adminForWrites(req: Request, res: Response, next: NextFunction): void {
  if (READ_METHODS.has(req.method)) {
    next();
    return;
  }
  requireAdmin(req, res, next);
}

// ---------------------------------------------------------------------------
// Parolni taxmin qilishga qarshi oddiy cheklov (xotirada, IP bo'yicha)
// ---------------------------------------------------------------------------

const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

export function loginBlocked(ip: string): boolean {
  const a = attempts.get(ip);
  if (!a) return false;
  if (a.resetAt <= Date.now()) {
    attempts.delete(ip);
    return false;
  }
  return a.count >= MAX_ATTEMPTS;
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  else a.count += 1;
}

export function clearFailedLogins(ip: string): void {
  attempts.delete(ip);
}

// ---------------------------------------------------------------------------
// Birinchi adminni yaratish va eskirgan sessiyalarni tozalash
// ---------------------------------------------------------------------------

export async function ensureInitialAdmin(): Promise<void> {
  const [{ value: total }] = await db.select({ value: count() }).from(usersTable);
  if (total > 0) return;

  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    logger.warn(
      "Foydalanuvchilar yo'q. Birinchi adminni yaratish uchun ADMIN_USERNAME va ADMIN_PASSWORD o'rnating va serverni qayta ishga tushiring.",
    );
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    logger.error(`ADMIN_PASSWORD kamida ${MIN_PASSWORD_LENGTH} belgidan iborat bo'lishi kerak. Admin yaratilmadi.`);
    return;
  }
  await db.insert(usersTable).values({
    username,
    fullName: "Administrator",
    passwordHash: await hashPassword(password),
    role: "admin",
  });
  logger.info({ username }, "Birinchi admin yaratildi. Endi ADMIN_PASSWORD o'zgaruvchisini o'chirib qo'yish mumkin.");
}

export async function purgeExpiredSessions(): Promise<void> {
  await db.delete(sessionsTable).where(lt(sessionsTable.expiresAt, new Date()));
}
