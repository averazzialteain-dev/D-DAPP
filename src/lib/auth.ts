import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, type SafeUser } from "@/db/schema";

const scrypt = promisify(scryptCb);

export const SESSION_COOKIE = "emberfall_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  if (stored === "GOOGLE_OAUTH") return false; // Google-only accounts
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ token, userId, expiresAt });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "none",
    secure: true,
    path: "/",
    expires: expiresAt,
  });
  // Secondary non-httpOnly cookie readable by client JS
  store.set("emberfall_token", token, {
    httpOnly: false,
    sameSite: "none",
    secure: true,
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  // Il token può arrivare dal cookie o dall'header Authorization (iframe).
  const token = await resolveToken();
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token));
  }
  const store = await cookies();
  const expired = { path: "/", maxAge: 0, sameSite: "none" as const, secure: true };
  store.set(SESSION_COOKIE, "", { ...expired, httpOnly: true });
  store.set("emberfall_token", "", { ...expired, httpOnly: false });
}

/**
 * Read the session token from:
 *  1. httpOnly cookie  (best case — server-side render)
 *  2. non-httpOnly fallback cookie  (iframe sandbox)
 *  3. Authorization: Bearer header  (client-side JS fetch)
 */
async function resolveToken(): Promise<string | undefined> {
  const store = await cookies();
  const fromCookie =
    store.get(SESSION_COOKIE)?.value || store.get("emberfall_token")?.value;
  if (fromCookie) return fromCookie;
  try {
    const { headers } = await import("next/headers");
    const h = await headers();
    const auth = h.get("authorization");
    if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
    return h.get("x-emberfall-token") ?? undefined;
  } catch {
    return undefined;
  }
}

export async function getSessionUser(): Promise<SafeUser | null> {
  const token = await resolveToken();
  if (!token) return null;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, token))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    await db.delete(sessions).where(eq(sessions.token, token));
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, createdAt: row.createdAt };
}

/**
 * Returns the logged-in user, or falls back to the demo user so the game
 * is always playable even when cookies are blocked by the sandbox.
 */
export async function getEffectiveUser(): Promise<SafeUser | null> {
  const session = await getSessionUser();
  if (session) return session;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.email, "demo@dnd.com"))
    .limit(1);
  return rows[0] ?? null;
}
