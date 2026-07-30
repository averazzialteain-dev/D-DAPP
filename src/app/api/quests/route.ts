import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quests } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";

export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;
  const rows = await db
    .select()
    .from(quests)
    .where(eq(quests.userId, a.user.id))
    .orderBy(desc(quests.id));
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Invalid JSON body.");

  const title = String(b.title ?? "").trim();
  if (!title) return badRequest("A quest needs a title.");

  const status = ["active", "completed", "failed"].includes(String(b.status))
    ? String(b.status)
    : "active";

  const rows = await db
    .insert(quests)
    .values({
      userId: a.user.id,
      title,
      description: String(b.description ?? ""),
      giver: String(b.giver ?? ""),
      reward: String(b.reward ?? ""),
      priority: ["main", "side", "personal"].includes(String(b.priority))
        ? String(b.priority)
        : "side",
      status,
      completedAt: status === "completed" ? new Date() : null,
    })
    .returning();
  return NextResponse.json(rows[0], { status: 201 });
}
