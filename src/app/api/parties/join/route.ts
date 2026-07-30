import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { parties, partyMembers, characters } from "@/db/schema";
import { authed } from "@/app/api/_auth";

/** POST: join a party using its invite code. */
export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;

  const body = (await req.json().catch(() => ({}))) as {
    inviteCode?: string;
    characterId?: number | null;
  };

  const code = (body.inviteCode ?? "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Inserisci un codice d'invito." }, { status: 400 });
  }

  const [party] = await db
    .select()
    .from(parties)
    .where(eq(parties.inviteCode, code))
    .limit(1);

  if (!party) {
    return NextResponse.json({ error: "Nessun party trovato con questo codice." }, { status: 404 });
  }

  // already a member?
  const existing = await db
    .select({ id: partyMembers.id })
    .from(partyMembers)
    .where(and(eq(partyMembers.partyId, party.id), eq(partyMembers.userId, a.user.id)))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({ party, alreadyMember: true });
  }

  // validate character
  let characterId: number | null = null;
  if (body.characterId) {
    const owned = await db
      .select({ id: characters.id })
      .from(characters)
      .where(eq(characters.id, body.characterId))
      .limit(1);
    if (owned.length > 0) characterId = body.characterId;
  }

  await db.insert(partyMembers).values({
    partyId: party.id,
    userId: a.user.id,
    characterId,
    role: "member",
  });

  return NextResponse.json({ party }, { status: 201 });
}
