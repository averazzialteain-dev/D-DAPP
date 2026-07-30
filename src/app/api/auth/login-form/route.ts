import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";
import { ensureSeed } from "@/lib/ensure-seed";
import { publicOrigin } from "@/lib/public-url";

/**
 * Form-encoded login endpoint used by the HTML <form action="…"> on /login.
 * Works WITHOUT JavaScript — the browser submits the form natively, we set
 * the session cookie, then 303-redirect straight to /dashboard.  This avoids
 * any client-side fetch / router quirks that were preventing navigation.
 */
export async function POST(req: Request) {
  await ensureSeed();

  const formData = await req.formData();
  const isDemo = formData.get("demo") === "1";

  const email = isDemo
    ? "demo@dnd.com"
    : String(formData.get("email") ?? "").trim().toLowerCase();
  const password = isDemo
    ? "dragonfire"
    : String(formData.get("password") ?? "");

  const origin = publicOrigin(req);
  const back = (code: string) =>
    NextResponse.redirect(`${origin}/login?err=${code}`, 303);

  if (!email || !password) return back("missing");

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const user = rows[0];

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return back("invalid");
  }

  await createSession(user.id);
  return NextResponse.redirect(`${origin}/dashboard`, 303);
}

