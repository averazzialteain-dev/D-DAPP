import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";
import { ensureSeed } from "@/lib/ensure-seed";
import { publicOrigin } from "@/lib/public-url";

/**
 * Form-encoded registration endpoint. See login-form/route.ts for context.
 */
export async function POST(req: Request) {
  await ensureSeed();

  const formData = await req.formData();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const origin = publicOrigin(req);
  const back = (code: string) =>
    NextResponse.redirect(`${origin}/register?err=${code}`, 303);

  if (name.length < 2) return back("shortname");
  if (!/^\S+@\S+\.\S+$/.test(email)) return back("bademail");
  if (password.length < 6) return back("shortpass");
  if (password !== confirm) return back("nomatch");

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length > 0) return back("exists");

  const passwordHash = await hashPassword(password);
  const rows = await db
    .insert(users)
    .values({ name, email, passwordHash })
    .returning({ id: users.id });
  await createSession(rows[0]!.id);

  return NextResponse.redirect(`${origin}/dashboard`, 303);
}
