import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { adventures, adventureTurns, characters, partyMembers } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";
import { advanceAdventure } from "@/lib/dm-ai";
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

/** POST: any party member advances the shared adventure. */
export async function POST(req: Request, { params }: Ctx) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const partyId = Number(id);

  const membership = await getMembership(partyId, a.user.id);
  if (!membership) {
    return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });
  }

  // Find the active party adventure
  const [adv] = await db
    .select()
    .from(adventures)
    .where(and(eq(adventures.partyId, partyId), eq(adventures.status, "active")))
    .limit(1);

  if (!adv) {
    return NextResponse.json({ error: "Nessuna avventura attiva per questo party." }, { status: 404 });
  }

  const body = (await req.json().catch(() => null)) as {
    choice?: { id: string; label: string; kind: string };
  } | null;
  if (!body?.choice) return badRequest("Scelta mancante.");

  // Use the acting member's selected character; fall back to the adventure's base character
  let characterId = membership.characterId ?? adv.characterId;
  if (membership.characterId) {
    const ownChars = await db
      .select({ id: characters.id })
      .from(characters)
      .where(eq(characters.id, membership.characterId))
      .limit(1);
    if (!ownChars[0]) characterId = adv.characterId;
  }

  const chars = await db.select().from(characters).where(eq(characters.id, characterId)).limit(1);
  const character = chars[0];
  if (!character) {
    return NextResponse.json({ error: "Personaggio non trovato." }, { status: 404 });
  }

  // Advance the story
  const result = advanceAdventure(
    adv.state,
    body.choice as { id: string; label: string; kind: "action" | "attack" | "check" | "flee" },
    character,
  );

  // Determine actor display name — prefer character name, fall back to user name
  const actorName = character.name ?? a.user.name;

  // Persist the new state
  const ended = result.nextState.sceneType === "victory" || result.nextState.sceneType === "defeat";
  const [updated] = await db
    .update(adventures)
    .set({
      state: result.nextState,
      status: ended ? "ended" : "active",
      updatedAt: new Date(),
    })
    .where(eq(adventures.id, adv.id))
    .returning();

  // Save the turn with the actor's name
  const turnNumber = adv.state.turn + 1;
  await db.insert(adventureTurns).values({
    adventureId: adv.id,
    turnNumber,
    narratorText: result.narration,
    playerChoice: body.choice.label,
    playerName: actorName,
    playerId: a.user.id,
    rollFormula: result.rollInfo?.formula ?? null,
    rollResult: result.rollInfo?.total ?? null,
    rollDice: result.rollInfo?.results ?? null,
  });

  // Chi agisce entra a far parte della cronaca: l'avventura comparirà
  // nel suo registro personale anche se non è stato lui ad avviarla.
  await trackParticipation(adv.id, a.user.id, "player", true);

  return NextResponse.json({ adventure: updated, narration: result.narration, roll: result.rollInfo ?? null });
}
