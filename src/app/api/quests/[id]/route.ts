import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { quests } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const questId = Number(id);
  if (!Number.isFinite(questId)) return badRequest("Invalid quest id.");

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: Record<string, any> = {};
  for (const f of ["title", "description", "giver", "reward"] as const) {
    if (b[f] !== undefined) update[f] = String(b[f]);
  }
  if (b.priority !== undefined) {
    update.priority = ["main", "side", "personal"].includes(String(b.priority))
      ? String(b.priority)
      : "side";
  }
  if (b.status !== undefined) {
    const status = String(b.status);
    if (!["active", "completed", "failed"].includes(status)) {
      return badRequest("Invalid quest status.");
    }
    update.status = status;
    update.completedAt = status === "completed" ? new Date() : null;
  }
  if (update.title !== undefined && String(update.title).trim() === "") {
    return badRequest("A quest needs a title.");
  }

  const rows = await db
    .update(quests)
    .set(update)
    .where(and(eq(quests.id, questId), eq(quests.userId, a.user.id)))
    .returning();
  if (rows.length === 0) {
    return NextResponse.json({ error: "Quest not found." }, { status: 404 });
  }
  return NextResponse.json(rows[0]);
}

export async function DELETE(_req: Request, { params }: Params) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await params;
  const questId = Number(id);
  if (!Number.isFinite(questId)) return badRequest("Invalid quest id.");

  const rows = await db
    .delete(quests)
    .where(and(eq(quests.id, questId), eq(quests.userId, a.user.id)))
    .returning({ id: quests.id });
  if (rows.length === 0) {
    return NextResponse.json({ error: "Quest not found." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
