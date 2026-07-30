import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { parties, partyMembers, characters, users } from "@/db/schema";
import { authed } from "@/app/api/_auth";

async function membership(partyId: number, userId: number) {
  const [m] = await db
    .select()
    .from(partyMembers)
    .where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, userId)))
    .limit(1);
  return m ?? null;
}

/** GET: full party details with member roster. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const partyId = Number(id);

  const [party] = await db.select().from(parties).where(eq(parties.id, partyId)).limit(1);
  if (!party) return NextResponse.json({ error: "Party non trovato." }, { status: 404 });

  const mine = await membership(partyId, a.user.id);
  if (!mine) return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });

  const members = await db
    .select({
      id: partyMembers.id,
      userId: partyMembers.userId,
      role: partyMembers.role,
      joinedAt: partyMembers.joinedAt,
      characterId: partyMembers.characterId,
      userName: users.name,
      charName: characters.name,
      charRace: characters.race,
      charClass: characters.charClass,
      charLevel: characters.level,
      charAccent: characters.accent,
      charHp: characters.hp,
      charMaxHp: characters.maxHp,
    })
    .from(partyMembers)
    .leftJoin(users, eq(partyMembers.userId, users.id))
    .leftJoin(characters, eq(partyMembers.characterId, characters.id))
    .where(eq(partyMembers.partyId, partyId));

  return NextResponse.json({
    party,
    isOwner: party.ownerId === a.user.id,
    myUserId: a.user.id,
    myCharacterId: mine.characterId,
    members,
  });
}

/** PATCH: update party details (owner) or your own selected character (any member). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const partyId = Number(id);

  const [party] = await db.select().from(parties).where(eq(parties.id, partyId)).limit(1);
  if (!party) return NextResponse.json({ error: "Party non trovato." }, { status: 404 });

  const mine = await membership(partyId, a.user.id);
  if (!mine) return NextResponse.json({ error: "Non fai parte di questo party." }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    motto?: string;
    banner?: string;
    characterId?: number | null;
  };

  // Any member can change which character they play
  if (body.characterId !== undefined) {
    let characterId: number | null = null;
    if (body.characterId) {
      const owned = await db
        .select({ id: characters.id })
        .from(characters)
        .where(eq(characters.id, body.characterId))
        .limit(1);
      if (owned.length > 0) characterId = body.characterId;
    }
    await db
      .update(partyMembers)
      .set({ characterId })
      .where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, a.user.id)));
  }

  // Only the owner can edit party metadata
  if (party.ownerId === a.user.id) {
    const patch: Partial<typeof parties.$inferInsert> = {};
    if (body.name !== undefined) {
      const name = body.name.trim();
      if (name) patch.name = name.slice(0, 60);
    }
    if (body.motto !== undefined) patch.motto = body.motto.trim().slice(0, 120);
    if (body.banner !== undefined) patch.banner = body.banner;
    if (Object.keys(patch).length > 0) {
      await db.update(parties).set(patch).where(eq(parties.id, partyId));
    }
  }

  const [updated] = await db.select().from(parties).where(eq(parties.id, partyId)).limit(1);
  return NextResponse.json(updated);
}

/** DELETE: owner disbands the party; a member leaves it. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await authed();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const partyId = Number(id);

  const [party] = await db.select().from(parties).where(eq(parties.id, partyId)).limit(1);
  if (!party) return NextResponse.json({ error: "Party non trovato." }, { status: 404 });

  if (party.ownerId === a.user.id) {
    await db.delete(parties).where(eq(parties.id, partyId));
    return NextResponse.json({ disbanded: true });
  }

  await db
    .delete(partyMembers)
    .where(and(eq(partyMembers.partyId, partyId), eq(partyMembers.userId, a.user.id)));
  return NextResponse.json({ left: true });
}
