import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import type { SafeUser } from "@/db/schema";

export type AuthResult = { user: SafeUser } | { error: NextResponse };

/**
 * Tutti i dati dell'app sono legati all'utente autenticato al login.
 * Nessun fallback demo nelle API CRUD: senza sessione valida si riceve 401.
 */
export async function authed(): Promise<AuthResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Devi effettuare il login per accedere ai tuoi dati." },
        { status: 401 },
      ),
    };
  }
  return { user };
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
