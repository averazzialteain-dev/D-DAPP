import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { parties, partyMembers, characters, users } from "@/db/schema";
import { authed } from "@/app/api/_auth";

function makeInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const BANNERS = ["⚔️", "🛡️", "🐉", "🔥", "🌙", "🗡️", "🏹", "🪄", "👑", "🐺"];

/** GET: all parties the current user belongs to, with member counts. */
export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;

  const memberships = await db
    .select({ partyId: partyMembers.partyId })
    .from(partyMembers)
    .where(eq(partyMembers.userId, a.user.id));

  const partyIds = memberships.map((m) => m.partyId);
  if (partyIds.length === 0) return NextResponse.json([]);

  const rows = await db
    .select()
    .from(parties)
    .where(inArray(parties.id, partyIds))
    .orderBy(desc(parties.createdAt));

  // member counts + a preview of member characters
  const allMembers = await db
    .select({
      partyId: partyMembers.partyId,
      userId: partyMembers.userId,
      role: partyMembers.role,
      characterId: partyMembers.characterId,
      userName: users.name,
      charName: characters.name,
      charClass: characters.charClass,
      charLevel: characters.level,
      charAccent: characters.accent,
    })
    .from(partyMembers)
    .leftJoin(users, eq(partyMembers.userId, users.id))
    .leftJoin(characters, eq(partyMembers.characterId, characters.id))
    .where(inArray(partyMembers.partyId, partyIds));

  const result = rows.map((p) => ({
    ...p,
    isOwner: p.ownerId === a.user.id,
    members: allMembers.filter((m) => m.partyId === p.id),
  }));

  return NextResponse.json(result);
}

/** POST: create a new party. The creator becomes the owner + first member. */
export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    banner?: string;
    motto?: string;
    characterId?: number | null;
  };

  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Il party ha bisogno di un nome." }, { status: 400 });
  }
  if (name.length > 60) {
    return NextResponse.json({ error: "Il nome è troppo lungo (max 60 caratteri)." }, { status: 400 });
  }

  const banner = BANNERS.includes(body.banner ?? "") ? body.banner! : "⚔️";
  const motto = (body.motto ?? "").trim().slice(0, 120);

  // generate a unique invite code
  let inviteCode = makeInviteCode();
  for (let attempt = 0; attempt < 6; attempt++) {
    const existing = await db
      .select({ id: parties.id })
      .from(parties)
      .where(eq(parties.inviteCode, inviteCode))
      .limit(1);
    if (existing.length === 0) break;
    inviteCode = makeInviteCode();
  }

  const [party] = await db
    .insert(parties)
    .values({ name, banner, motto, inviteCode, ownerId: a.user.id })
    .returning();

  // validate character ownership if provided
  let characterId: number | null = null;
  if (body.characterId) {
    const owned = await db
      .select({ id: characters.id })
      .from(characters)
      .where(eq(characters.id, body.characterId))
      .limit(1);
    if (owned.length > 0) characterId = body.characterId;
  }

  await db.insert(partyMembers).values({
    partyId: party!.id,
    userId: a.user.id,
    characterId,
    role: "owner",
  });

  return NextResponse.json(party, { status: 201 });
}
