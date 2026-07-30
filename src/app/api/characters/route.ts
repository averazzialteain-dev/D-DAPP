import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { characters } from "@/db/schema";
import { authed, badRequest } from "@/app/api/_auth";
import {
  ABILITIES,
  ALIGNMENTS,
  BACKGROUNDS,
  CLASSES,
  RACES,
  applyRacialBonuses,
  startingArmorClass,
  startingMaxHp,
  type AbilityKey,
} from "@/lib/dnd";

export async function GET() {
  const a = await authed();
  if ("error" in a) return a.error;
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, a.user.id))
    .orderBy(desc(characters.isFavorite), desc(characters.id));
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await authed();
  if ("error" in a) return a.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return badRequest("Corpo JSON non valido.");

  const name = String(b.name ?? "").trim();
  const race = String(b.race ?? "Umano");
  const charClass = String(b.charClass ?? "Guerriero");
  const background = String(b.background ?? "Eroe Popolare");
  const alignment = String(b.alignment ?? "Neutrale Puro");

  if (name.length < 2) return badRequest("Un eroe ha bisogno di un nome di almeno 2 caratteri.");
  if (!(RACES as readonly string[]).includes(race)) return badRequest("Razza non valida.");
  if (!(CLASSES as readonly string[]).includes(charClass)) return badRequest("Classe non valida.");
  if (!(BACKGROUNDS as readonly string[]).includes(background)) return badRequest("Background non valido.");
  if (!(ALIGNMENTS as readonly string[]).includes(alignment)) return badRequest("Allineamento non valido.");

  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : fallback;
  };
  const keys = ABILITIES.map((a) => a.key) as AbilityKey[];
  const raw = Object.fromEntries(
    keys.map((key) => [key, Math.min(15, Math.max(8, num((b.baseScores as Record<string, unknown> | undefined)?.[key], num(b[key], 10))))]),
  ) as Record<AbilityKey, number>;
  const scores = applyRacialBonuses(raw, race);

  // Regola fondamentale: la creazione genera sempre un eroe di livello 1.
  const maxHp = startingMaxHp(charClass, scores.con);
  const ac = startingArmorClass(charClass, scores.dex, scores.con, scores.wis);

  const rows = await db
    .insert(characters)
    .values({
      userId: a.user.id,
      name,
      race,
      charClass,
      background,
      alignment,
      level: 1,
      xp: 0,
      hp: maxHp,
      maxHp,
      ac,
      str: scores.str,
      dex: scores.dex,
      con: scores.con,
      int: scores.int,
      wis: scores.wis,
      cha: scores.cha,
      accent: String(b.accent ?? "#d09a33"),
      notes: String(b.notes ?? ""),
      isFavorite: false,
    })
    .returning();
  return NextResponse.json(rows[0], { status: 201 });
}
