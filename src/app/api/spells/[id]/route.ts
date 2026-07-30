import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { spells } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const spellId = Number(id);
  if (!Number.isFinite(spellId)) return badRequest("Invalid spell id.");

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: Record<string, any> = {};
  for (const f of ["name", "school", "castingTime", "range", "duration", "components", "description"] as const) {
    if (b[f] !== undefined) update[f] = String(b[f]);
  }
  if (b.level !== undefined) {
    update.level = Math.min(9, Math.max(0, Math.round(Number(b.level) || 0)));
  }
  if (b.isPrepared !== undefined) update.isPrepared = Boolean(b.isPrepared);
  if ("characterId" in b) {
    const c = b.characterId;
    update.characterId = c === null || c === "" || c === undefined ? null : Number(c);
  }
  if (update.name !== undefined && String(update.name).trim() === "") {
    return badRequest("A spell needs a name.");
  }

  const rows = await db
    .update(spells)
    .set(update)
    .where(and(eq(spells.id, spellId), eq(spells.userId, a.user.id)))
    .returning();
  if (rows.length === 0) {
    return NextResponse.json({ error: "Spell not found." }, { status: 404 });
  }
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const spellId = Number(id);
  if (!Number.isFinite(spellId)) return badRequest("Invalid spell id.");

  const rows = await db
    .delete(spells)
    .where(and(eq(spells.id, spellId), eq(spells.userId, a.user.id)))
    .returning({ id: spells.id });
  if (rows.length === 0) {
    return NextResponse.json({ error: "Spell not found." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
