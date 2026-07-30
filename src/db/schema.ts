import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  real,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  race: text("race").notNull(),
  charClass: text("class").notNull(),
  background: text("background").notNull().default(""),
  alignment: text("alignment").notNull().default("True Neutral"),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  hp: integer("hp").notNull().default(10),
  maxHp: integer("max_hp").notNull().default(10),
  ac: integer("ac").notNull().default(10),
  str: integer("str").notNull().default(10),
  dex: integer("dex").notNull().default(10),
  con: integer("con").notNull().default(10),
  int: integer("int").notNull().default(10),
  wis: integer("wis").notNull().default(10),
  cha: integer("cha").notNull().default(10),
  accent: text("accent").notNull().default("#d09a33"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const spells = pgTable("spells", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  characterId: integer("character_id").references(() => characters.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  level: integer("level").notNull().default(0),
  school: text("school").notNull().default("Evocation"),
  castingTime: text("casting_time").notNull().default("1 action"),
  range: text("range").notNull().default("Self"),
  duration: text("duration").notNull().default("Instantaneous"),
  components: text("components").notNull().default("V, S"),
  description: text("description").notNull().default(""),
  isPrepared: boolean("is_prepared").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  characterId: integer("character_id").references(() => characters.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("Trinket"),
  rarity: text("rarity").notNull().default("Common"),
  quantity: integer("quantity").notNull().default(1),
  weight: real("weight").notNull().default(0),
  valueGp: integer("value_gp").notNull().default(0),
  description: text("description").notNull().default(""),
  isEquipped: boolean("is_equipped").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const quests = pgTable("quests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  giver: text("giver").notNull().default(""),
  reward: text("reward").notNull().default(""),
  status: text("status").notNull().default("active"),
  priority: text("priority").notNull().default("side"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const diceRolls = pgTable("dice_rolls", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  formula: text("formula").notNull(),
  diceCount: integer("dice_count").notNull(),
  sides: integer("sides").notNull(),
  modifier: integer("modifier").notNull(),
  results: jsonb("results").$type<number[]>().notNull(),
  total: integer("total").notNull(),
  label: text("label"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adventures = pgTable("adventures", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  partyId: integer("party_id").references(() => parties.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  characterId: integer("character_id")
    .notNull()
    .references(() => characters.id, { onDelete: "cascade" }),
  state: jsonb("state")
    .$type<{
      scene: string;
      sceneType: "narrative" | "combat" | "choice" | "victory" | "defeat";
      choices?: { id: string; label: string; kind: "action" | "attack" | "check" | "flee" }[];
      enemy: {
        name: string;
        hp: number;
        maxHp: number;
        ac: number;
        damage: string;
        attackMod: number;
        isBoss?: boolean;
      } | null;
      playerHp: number;
      playerMaxHp: number;
      flags: Record<string, boolean | number | string>;
      turn: number;
      xpEarned: number;
      lootFound: { name: string; rarity: string; description: string }[];
      ending?: string;
      /** Missione narrativa dell'avventura (obiettivo + antagonista). */
      quest?: {
        goal: string;
        antagonist: string;
        objective: string;
        location: string;
        reward: string;
      };
      /** Atto corrente della storia. */
      stage?: "hook" | "journey" | "threshold" | "confrontation" | "resolution";
    }>()
    .notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const adventureTurns = pgTable("adventure_turns", {
  id: serial("id").primaryKey(),
  adventureId: integer("adventure_id")
    .notNull()
    .references(() => adventures.id, { onDelete: "cascade" }),
  turnNumber: integer("turn_number").notNull(),
  narratorText: text("narrator_text").notNull(),
  playerChoice: text("player_choice").notNull().default(""),
  playerName: text("player_name"),
  playerId: integer("player_id"),
  rollFormula: text("roll_formula"),
  rollResult: integer("roll_result"),
  rollDice: jsonb("roll_dice").$type<number[]>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Traccia chi ha avviato o giocato ogni avventura.
 * Serve a mostrare a ciascun utente SOLO le avventure a cui ha davvero
 * preso parte (proprie o di party in cui ha agito).
 */
export const adventureParticipants = pgTable("adventure_participants", {
  id: serial("id").primaryKey(),
  adventureId: integer("adventure_id")
    .notNull()
    .references(() => adventures.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "owner" = ha avviato l'avventura, "player" = vi ha giocato */
  role: text("role").notNull().default("player"),
  turnsTaken: integer("turns_taken").notNull().default(0),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  lastActionAt: timestamp("last_action_at").defaultNow().notNull(),
});

export const parties = pgTable("parties", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  banner: text("banner").notNull().default("⚔️"),
  motto: text("motto").notNull().default(""),
  inviteCode: text("invite_code").notNull().unique(),
  ownerId: integer("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const partyMembers = pgTable("party_members", {
  id: serial("id").primaryKey(),
  partyId: integer("party_id")
    .notNull()
    .references(() => parties.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  characterId: integer("character_id").references(() => characters.id, {
    onDelete: "set null",
  }),
  role: text("role").notNull().default("member"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const partyMessages = pgTable("party_messages", {
  id: serial("id").primaryKey(),
  partyId: integer("party_id")
    .notNull()
    .references(() => parties.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull().default("chat"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Character = typeof characters.$inferSelect;
export type Spell = typeof spells.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Quest = typeof quests.$inferSelect;
export type DiceRoll = typeof diceRolls.$inferSelect;
export type Adventure = typeof adventures.$inferSelect;
export type AdventureTurn = typeof adventureTurns.$inferSelect;
export type AdventureParticipant = typeof adventureParticipants.$inferSelect;
export type AdventureState = NonNullable<typeof adventures.$inferSelect.state>;
export type Party = typeof parties.$inferSelect;
export type PartyMember = typeof partyMembers.$inferSelect;
export type PartyMessage = typeof partyMessages.$inferSelect;
export type SafeUser = Omit<User, "passwordHash">;
