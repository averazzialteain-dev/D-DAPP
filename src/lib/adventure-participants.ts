import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { adventureParticipants } from "@/db/schema";

/**
 * Registra (o aggiorna) la partecipazione di un utente a un'avventura.
 *
 * - `owner`  → chi ha avviato l'avventura
 * - `player` → chi vi ha giocato almeno un turno
 *
 * Il ruolo "owner" non viene mai declassato a "player".
 * Idempotente: chiamabile a ogni turno senza creare duplicati.
 */
export async function trackParticipation(
  adventureId: number,
  userId: number,
  role: "owner" | "player",
  countsAsTurn = false,
): Promise<void> {
  const [existing] = await db
    .select({ id: adventureParticipants.id, role: adventureParticipants.role })
    .from(adventureParticipants)
    .where(
      and(
        eq(adventureParticipants.adventureId, adventureId),
        eq(adventureParticipants.userId, userId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .update(adventureParticipants)
      .set({
        // non retrocedere mai da owner a player
        role: existing.role === "owner" ? "owner" : role,
        turnsTaken: countsAsTurn
          ? sql`${adventureParticipants.turnsTaken} + 1`
          : adventureParticipants.turnsTaken,
        lastActionAt: new Date(),
      })
      .where(eq(adventureParticipants.id, existing.id));
    return;
  }

  await db.insert(adventureParticipants).values({
    adventureId,
    userId,
    role,
    turnsTaken: countsAsTurn ? 1 : 0,
  });
}
