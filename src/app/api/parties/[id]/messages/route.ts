import { NextResponse } from "next/server";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { partyMembers, partyMessages, users, characters } from "@/db/schema";
import { authed } from "@/app/api/_auth";

async function isMember(partyId: number, userId: number) {
  const [m] = await db
    .select({ id: partyMembers.id })
    .from(partyMembers)
    .where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, userId)))
    .limit(1);
  return !!m;
}

/** GET: party chat + system feed. Supports ?after=<id> for polling. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const partyId = Number(id);

  if (!(await isMember(partyId, a.user.id))) {
    return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });
  }

  const url = new URL(req.url);
  const after = Number(url.searchParams.get("after") ?? 0);

  const conditions = after
    ? and(eq(partyMessages.partyId, partyId), gt(partyMessages.id, after))
    : eq(partyMessages.partyId, partyId);

  const rows = await db
    .select({
      id: partyMessages.id,
      userId: partyMessages.userId,
      kind: partyMessages.kind,
      content: partyMessages.content,
      createdAt: partyMessages.createdAt,
      userName: users.name,
      charName: characters.name,
      charAccent: characters.accent,
    })
    .from(partyMessages)
    .leftJoin(users, eq(partyMessages.userId, users.id))
    .leftJoin(partyMembers, and(eq(partyMembers.partyId, partyMessages.partyId), eq(partyMembers.userId, partyMessages.userId)))
    .leftJoin(characters, eq(partyMembers.characterId, characters.id))
    .where(conditions)
    .orderBy(asc(partyMessages.id))
    .limit(200);

  return NextResponse.json(rows);
}

/** POST: send a chat message or a party dice roll to the shared feed. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const partyId = Number(id);

  if (!(await isMember(partyId, a.user.id))) {
    return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    content?: string;
    kind?: string;
  };

  const content = (body.content ?? "").trim();
  if (!content) {
    return NextResponse.json({ error: "Messaggio vuoto." }, { status: 400 });
  }
  const kind = body.kind === "roll" || body.kind === "system" ? body.kind : "chat";

  const [msg] = await db
    .insert(partyMessages)
    .values({ partyId, userId: a.user.id, kind, content: content.slice(0, 500) })
    .returning();

  return NextResponse.json(msg, { status: 201 });
}
