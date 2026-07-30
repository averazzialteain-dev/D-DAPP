import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { items } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isFinite(itemId)) return badRequest("Invalid item id.");

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: Record<string, any> = {};
  for (const f of ["name", "kind", "rarity", "description"] as const) {
    if (b[f] !== undefined) update[f] = String(b[f]);
  }
  for (const f of ["quantity", "valueGp"] as const) {
    if (b[f] !== undefined) update[f] = Math.max(0, Math.round(Number(b[f]) || 0));
  }
  if (b.weight !== undefined) update.weight = Math.max(0, Number(b.weight) || 0);
  if (b.isEquipped !== undefined) update.isEquipped = Boolean(b.isEquipped);
  if ("characterId" in b) {
    const c = b.characterId;
    update.characterId = c === null || c === "" || c === undefined ? null : Number(c);
  }
  if (update.name !== undefined && String(update.name).trim() === "") {
    return badRequest("An item needs a name.");
  }

  const rows = await db
    .update(items)
    .set(update)
    .where(and(eq(items.id, itemId), eq(items.userId, a.user.id)))
    .returning();
  if (rows.length === 0) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isFinite(itemId)) return badRequest("Invalid item id.");

  const rows = await db
    .delete(items)
    .where(and(eq(items.id, itemId), eq(items.userId, a.user.id)))
    .returning({ id: items.id });
  if (rows.length === 0) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
