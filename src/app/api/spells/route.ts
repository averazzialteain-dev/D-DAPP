import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { spells } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;
  const rows = await db
    .select()
    .from(spells)
    .where(eq(spells.userId, a.user.id))
    .orderBy(asc(spells.level), asc(spells.name));
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  const name = String(b.name ?? "").trim();
  if (!name) return badRequest("A spell needs a name.");

  const level = Math.min(9, Math.max(0, Math.round(Number(b.level ?? 0) || 0)));
  const charId = b.characterId === null || b.characterId === undefined || b.characterId === ""
    ? null
    : Number(b.characterId);

  const rows = await db
    .insert(spells)
    .values({
      userId: a.user.id,
      characterId: charId && Number.isFinite(charId) ? charId : null,
      name,
      level,
      school: String(b.school ?? "Evocation"),
      castingTime: String(b.castingTime ?? "1 action"),
      range: String(b.range ?? "Self"),
      duration: String(b.duration ?? "Instantaneous"),
      components: String(b.components ?? "V, S"),
      description: String(b.description ?? ""),
      isPrepared: Boolean(b.isPrepared),
    })
    .returning();
  return NextResponse.json(rows[0], { status: 201 });
}
