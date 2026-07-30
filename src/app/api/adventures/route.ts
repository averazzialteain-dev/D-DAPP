import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  adventureParticipants,
  adventures,
  adventureTurns,
  characters,
  parties,
} from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";
import { adventureTitle, buildOpeningScene } from "@/lib/dm-ai";
import { trackParticipation } from "@/lib/adventure-participants";

/**
 * Restituisce SOLO le avventure a cui l'utente ha preso parte:
 * quelle che ha avviato e quelle di party in cui ha giocato almeno un turno.
 */
export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;

  const rows = await db
    .select({
      id: adventures.id,
      userId: adventures.userId,
      partyId: adventures.partyId,
      title: adventures.title,
      characterId: adventures.characterId,
      state: adventures.state,
      status: adventures.status,
      createdAt: adventures.createdAt,
      updatedAt: adventures.updatedAt,
      characterName: characters.name,
      characterAccent: characters.accent,
      characterRace: characters.race,
      characterClass: characters.charClass,
      characterLevel: characters.level,
      partyName: parties.name,
      partyBanner: parties.banner,
      myRole: adventureParticipants.role,
      myTurns: adventureParticipants.turnsTaken,
    })
    .from(adventureParticipants)
    .innerJoin(adventures, eq(adventures.id, adventureParticipants.adventureId))
    .leftJoin(characters, eq(characters.id, adventures.characterId))
    .leftJoin(parties, eq(parties.id, adventures.partyId))
    .where(eq(adventureParticipants.userId, a.user.id))
    .orderBy(desc(adventures.updatedAt));

  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const body = (await req.json().catch(() => null)) as { characterId?: number; title?: string } | null;
  const characterId = Number(body?.characterId);
  if (!Number.isFinite(characterId)) return badRequest("characterId non valido.");

  const chars = await db
    .select()
    .from(characters)
    .where(eq(characters.id, characterId))
    .limit(1);
  const character = chars[0];
  if (!character || character.userId !== a.user.id) {
    return NextResponse.json({ error: "Personaggio non trovato." }, { status: 404 });
  }

  const { state, opening } = buildOpeningScene(character);
  const theme = String(state.flags.theme ?? "foresta");
  const title = body?.title?.trim() || adventureTitle(character, theme);

  const rows = await db
    .insert(adventures)
    .values({
      userId: a.user.id,
      characterId: character.id,
      title,
      state,
      status: "active",
    })
    .returning();
  const adv = rows[0]!;

  await db.insert(adventureTurns).values({
    adventureId: adv.id,
    turnNumber: 1,
    narratorText: opening,
    playerChoice: "L'avventura ha inizio",
    playerName: character.name,
    playerId: a.user.id,
  });

  // L'utente risulta come iniziatore di questa avventura
  await trackParticipation(adv.id, a.user.id, "owner");

  return NextResponse.json(adv, { status: 201 });
}
