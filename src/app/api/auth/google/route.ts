import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { ensureSeed } from "@/lib/ensure-seed";

/**
 * POST /api/auth/google
 *
 * Accesso rapido con Google (simulato).
 * Il client invia { name, email } raccolti dal modale Google.
 * Se l'utente esiste → login.  Se no → registrazione + login.
 * Nessuna password richiesta: l'account è di tipo "Google".
 */
export async function POST(req: Request) {
  await ensureSeed();

  const body = (await req.json().catch(() => null)) as {
    name?: string;
    email?: string;
  } | null;

  const name = (body?.name ?? "").trim();
  const email = (body?.email ?? "").trim().toLowerCase();

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Inserisci il tuo nome (almeno 2 caratteri)." },
      { status: 400 },
    );
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json(
      { error: "Inserisci un indirizzo email valido." },
      { status: 400 },
    );
  }

  // Cerca utente esistente con questa email
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user) {
    // Crea nuovo utente Google (nessuna password)
    const [newUser] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash: "GOOGLE_OAUTH",
      })
      .returning();
    user = newUser!;
  }

  const token = await createSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
    token,
  });
}
