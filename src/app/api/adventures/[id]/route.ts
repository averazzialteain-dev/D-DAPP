import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { adventureParticipants, adventures, adventureTurns } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

type Params = { params: Promise<{ id: string }> };

/** Verifica che l'utente abbia preso parte all'avventura. */
async function participation(adventureId: number, userId: number) {
  const [p] = await db
    .select({ role: adventureParticipants.role, turns: adventureParticipants.turnsTaken })
    .from(adventureParticipants)
    .where(
      and(
        eq(adventureParticipants.adventureId, adventureId),
        eq(adventureParticipants.userId, userId),
      ),
    )
    .limit(1);
  return p ?? null;
}

export async function GET(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const advId = Number(id);
  if (!Number.isFinite(advId)) return badRequest("Id avventura non valido.");

  const [adv] = await db.select().from(adventures).where(eq(adventures.id, advId)).limit(1);
  if (!adv) return NextResponse.json({ error: "Avventura non trovata." }, { status: 404 });

  // Accesso consentito a chi l'ha avviata o vi ha giocato
  const mine = await participation(advId, a.user.id);
  if (!mine && adv.userId !== a.user.id) {
    return NextResponse.json(
      { error: "Non hai preso parte a questa avventura." },
      { status: 403 },
    );
  }

  const turns = await db
    .select()
    .from(adventureTurns)
    .where(eq(adventureTurns.adventureId, advId))
    .orderBy(adventureTurns.turnNumber);

  return NextResponse.json({
    adventure: adv,
    turns,
    myRole: mine?.role ?? (adv.userId === a.user.id ? "owner" : "player"),
    myTurns: mine?.turns ?? 0,
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const advId = Number(id);
  if (!Number.isFinite(advId)) return badRequest("Id avventura non valido.");

  const [adv] = await db.select().from(adventures).where(eq(adventures.id, advId)).limit(1);
  if (!adv) return NextResponse.json({ error: "Avventura non trovata." }, { status: 404 });

  // Solo chi ha avviato l'avventura può eliminarla del tutto.
  if (adv.userId === a.user.id) {
    await db.delete(adventures).where(eq(adventures.id, advId));
    return new NextResponse(null, { status: 204 });
  }

  // Un partecipante si limita a rimuoverla dal proprio registro.
  const removed = await db
    .delete(adventureParticipants)
    .where(
      and(
        eq(adventureParticipants.adventureId, advId),
        eq(adventureParticipants.userId, a.user.id),
      ),
    )
    .returning({ id: adventureParticipants.id });

  if (removed.length === 0) {
    return NextResponse.json({ error: "Avventura non trovata." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
