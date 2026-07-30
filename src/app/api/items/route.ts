import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { items } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;
  const rows = await db
    .select()
    .from(items)
    .where(eq(items.userId, a.user.id))
    .orderBy(desc(items.id));
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  const name = String(b.name ?? "").trim();
  if (!name) return badRequest("An item needs a name.");

  const charId = b.characterId === null || b.characterId === undefined || b.characterId === ""
    ? null
    : Number(b.characterId);

  const rows = await db
    .insert(items)
    .values({
      userId: a.user.id,
      characterId: charId && Number.isFinite(charId) ? charId : null,
      name,
      kind: String(b.kind ?? "Trinket"),
      rarity: String(b.rarity ?? "Common"),
      quantity: Math.max(0, Math.round(Number(b.quantity ?? 1) || 1)),
      weight: Math.max(0, Number(b.weight ?? 0) || 0),
      valueGp: Math.max(0, Math.round(Number(b.valueGp ?? 0) || 0)),
      description: String(b.description ?? ""),
      isEquipped: Boolean(b.isEquipped),
    })
    .returning();
  return NextResponse.json(rows[0], { status: 201 });
}
