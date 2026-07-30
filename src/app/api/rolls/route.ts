import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { diceRolls } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";
import { buildFormula, DICE, rollDice } from "@/lib/dnd";

const VALID_SIDES = new Set<number>(DICE as readonly number[]);

export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;
  const rows = await db
    .select()
    .from(diceRolls)
    .where(eq(diceRolls.userId, a.user.id))
    .orderBy(desc(diceRolls.id))
    .limit(80);
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  const count = Math.round(Number(b.count ?? 1));
  const sides = Math.round(Number(b.sides ?? 20));
  const modifier = Math.round(Number(b.modifier ?? 0));

  if (!Number.isFinite(count) || count < 1 || count > 20) {
    return badRequest("Roll between 1 and 20 dice.");
  }
  if (!VALID_SIDES.has(sides)) {
    return badRequest("That die does not exist in this realm.");
  }
  if (!Number.isFinite(modifier) || modifier < -99 || modifier > 99) {
    return badRequest("Modifier must be between -99 and +99.");
  }

  const results = rollDice(count, sides);
  const total = results.reduce((s, n) => s + n, 0) + modifier;
  const formula = buildFormula(count, sides, modifier);
  const label = b.label ? String(b.label).slice(0, 80) : null;

  const rows = await db
    .insert(diceRolls)
    .values({
      userId: a.user.id,
      formula,
      diceCount: count,
      sides,
      modifier,
      results,
      total,
      label,
    })
    .returning();
  return NextResponse.json(rows[0], { status: 201 });
}

export async function DELETE() {
  const a = await authed();
  if ("error" in a) return a.error;
  await db.delete(diceRolls).where(eq(diceRolls.userId, a.user.id));
  return new NextResponse(null, { status: 204 });
}
