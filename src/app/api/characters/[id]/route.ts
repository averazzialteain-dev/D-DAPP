import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { characters } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

type Params = { params: Promise<{ id: string }> };

const TEXT_FIELDS = ["name", "race", "charClass", "background", "alignment", "accent", "notes"] as const;
const NUM_FIELDS = ["level", "xp", "hp", "maxHp", "ac", "str", "dex", "con", "int", "wis", "cha"] as const;

export async function PATCH(req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const charId = Number(id);
  if (!Number.isFinite(charId)) return badRequest("Invalid character id.");

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: Record<string, any> = {};
  for (const f of TEXT_FIELDS) {
    if (b[f] !== undefined) update[f] = String(b[f]);
  }
  for (const f of NUM_FIELDS) {
    if (b[f] !== undefined) {
      const n = Math.round(Number(b[f]));
      update[f] = Number.isFinite(n) ? n : 0;
    }
  }
  if (b.isFavorite !== undefined) update.isFavorite = Boolean(b.isFavorite);

  if (Object.keys(update).length === 0) return badRequest("Nothing to update.");
  if (update.name !== undefined && String(update.name).trim() === "") {
    return badRequest("A hero needs a name.");
  }

  const rows = await db
    .update(characters)
    .set(update)
    .where(and(eq(characters.id, charId), eq(characters.userId, a.user.id)))
    .returning();
  if (rows.length === 0) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 });
  }
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const charId = Number(id);
  if (!Number.isFinite(charId)) return badRequest("Invalid character id.");

  const rows = await db
    .delete(characters)
    .where(and(eq(characters.id, charId), eq(characters.userId, a.user.id)))
    .returning({ id: characters.id });
  if (rows.length === 0) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
