import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adventures, adventureTurns, characters, parties, partyMembers } from "@/db/schema";
import { authed } from "@/app/api/_auth";
import { adventureTitle, buildOpeningScene } from "@/lib/dm-ai";
import { trackParticipation } from "@/lib/adventure-participants";

type Ctx = { params: Promise<{ id: string }> };

async function getMembership(partyId: number, userId: number) {
  const [m] = await db
    .select()
    .from(partyMembers)
    .where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, userId)))
    .limit(1);
  return m ?? null;
}

/** GET: the current active party adventure + all turns with player names. */
export async function GET(_req: Request, { params }: Ctx) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const partyId = Number(id);

  const membership = await getMembership(partyId, a.user.id);
  if (!membership) {
    return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });
  }

  // Find the active adventure for this party
  const [adv] = await db
    .select()
    .from(adventures)
    .where(and(eq(adventures.partyId, partyId), eq(adventures.status, "active")))
    .orderBy(desc(adventures.updatedAt))
    .limit(1);

  if (!adv) {
    return NextResponse.json({ adventure: null, turns: [] });
  }

  const turns = await db
    .select()
    .from(adventureTurns)
    .where(eq(adventureTurns.adventureId, adv.id))
    .orderBy(adventureTurns.turnNumber);

  return NextResponse.json({ adventure: adv, turns });
}

/** POST: start a new party adventure (any member with a character can start it). */
export async function POST(req: Request, { params }: Ctx) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const partyId = Number(id);

  const membership = await getMembership(partyId, a.user.id);
  if (!membership) {
    return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });
  }

  // Check there isn't already an active adventure
  const [existing] = await db
    .select({ id: adventures.id })
    .from(adventures)
    .where(and(eq(adventures.partyId, partyId), eq(adventures.status, "active")))
    .limit(1);
  if (existing) {
    return NextResponse.json({ error: "C'è già un'avventura in corso per questo party." }, { status: 409 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    characterId?: number;
    title?: string;
  };

  // Use the member's selected character, or the specified one
  let characterId = body.characterId ?? membership.characterId;
  if (!characterId) {
    // Try to find the user's favorite character
    const chars = await db
      .select()
      .from(characters)
      .where(eq(characters.userId, a.user.id))
      .orderBy(desc(characters.isFavorite), desc(characters.id))
      .limit(1);
    characterId = chars[0]?.id;
  }
  if (!characterId) {
    return NextResponse.json({ error: "Seleziona un personaggio prima di iniziare." }, { status: 400 });
  }

  const chars = await db.select().from(characters).where(eq(characters.id, characterId)).limit(1);
  const character = chars[0];
  if (!character) {
    return NextResponse.json({ error: "Personaggio non trovato." }, { status: 404 });
  }

  const [party] = await db.select().from(parties).where(eq(parties.id, partyId)).limit(1);

  const { state, opening } = buildOpeningScene(character);
  const theme = String(state.flags.theme ?? "foresta");
  const title = body?.title?.trim() || `${party?.name ?? "Party"}: ${adventureTitle(character, theme)}`;

  const [adv] = await db
    .insert(adventures)
    .values({
      userId: a.user.id,
      partyId,
      characterId: character.id,
      title,
      state,
      status: "active",
    })
    .returning();

  // Save opening turn
  await db.insert(adventureTurns).values({
    adventureId: adv!.id,
    turnNumber: 1,
    narratorText: opening,
    playerChoice: `${a.user.name} ha iniziato l'avventura`,
    playerName: a.user.name,
    playerId: a.user.id,
  });

  // Chi avvia l'avventura di party ne risulta l'iniziatore
  await trackParticipation(adv!.id, a.user.id, "owner");

  // System message to party chat
  try {
    await import("@/db/schema").then(({ partyMessages }) =>
      db.insert(partyMessages).values({
        partyId,
        userId: a.user.id,
        kind: "system",
        content: `ha dato inizio all'avventura "${title}"!`,
      }),
    );
  } catch {}

  return NextResponse.json(adv, { status: 201 });
}
