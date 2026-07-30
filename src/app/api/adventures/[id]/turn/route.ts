import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { adventures, adventureTurns, characters } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";
import { advanceAdventure } from "@/lib/dm-ai";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const advId = Number(id);
  if (!Number.isFinite(advId)) return badRequest("Id avventura non valido.");

  const rows = await db
    .select()
    .from(adventures)
    .where(and(eq(adventures.id, advId), eq(adventures.userId, a.user.id)))
    .limit(1);
  const adv = rows[0];
  if (!adv) return NextResponse.json({ error: "Avventura non trovata." }, { status: 404 });
  if (adv.status !== "active") {
    return NextResponse.json({ error: "L'avventura è già conclusa." }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as {
    choice?: { id: string; label: string; kind: string };
  } | null;
  if (!body?.choice) return badRequest("Scelta mancante.");

  // Carica il personaggio
  const chars = await db
    .select()
    .from(characters)
    .where(eq(characters.id, adv.characterId))
    .limit(1);
  const character = chars[0];
  if (!character) return NextResponse.json({ error: "Personaggio non trovato." }, { status: 404 });

  // Avanza la storia
  const result = advanceAdventure(
    adv.state,
    body.choice as { id: string; label: string; kind: "action" | "attack" | "check" | "flee" },
    character,
  );

  // Persisti il nuovo stato
  const ended = result.nextState.sceneType === "victory" || result.nextState.sceneType === "defeat";
  const [updated] = await db
    .update(adventures)
    .set({
      state: result.nextState,
      status: ended ? "ended" : "active",
      updatedAt: new Date(),
    })
    .where(eq(adventures.id, advId))
    .returning();

  // Aggiungi il turno alla cronaca
  await db.insert(adventureTurns).values({
    adventureId: advId,
    turnNumber: result.nextState.turn,
    narratorText: result.nextState.scene,
    playerChoice: body.choice.label,
    rollFormula: result.rollInfo?.formula ?? null,
    rollResult: result.rollInfo?.total ?? null,
    rollDice: result.rollInfo?.results ?? null,
  });

  return NextResponse.json({
    adventure: updated,
    narration: result.narration,
    roll: result.rollInfo ?? null,
  });
}
