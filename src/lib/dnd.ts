export const RACES = [
  "Umano",
  "Elfo",
  "Mezzelfo",
  "Nano",
  "Halfling",
  "Dragonide",
  "Gnomo",
  "Mezzorco",
  "Tiefling",
  "Aasimar",
  "Golia",
  "Firbolg",
] as const;

export const CLASSES = [
  "Barbaro",
  "Bardo",
  "Chierico",
  "Druido",
  "Guerriero",
  "Monaco",
  "Paladino",
  "Ranger",
  "Ladro",
  "Stregone",
  "Warlock",
  "Mago",
  "Artefice",
] as const;

export const HIT_DICE: Record<string, number> = {
  Barbaro: 12,
  Bardo: 8,
  Chierico: 8,
  Druido: 8,
  Guerriero: 10,
  Monaco: 8,
  Paladino: 10,
  Ranger: 10,
  Ladro: 8,
  Stregone: 6,
  Warlock: 8,
  Mago: 6,
  Artefice: 8,
};

export const SCHOOLS = [
  "Abiurazione",
  "Evocazione",
  "Divinazione",
  "Ammaliamento",
  "Invocazione",
  "Illusione",
  "Negromanzia",
  "Trasmutazione",
] as const;

export const SCHOOL_TONES: Record<string, string> = {
  Abiurazione: "text-arcane-300 border-arcane-500/40 bg-arcane-500/10",
  Evocazione: "text-gold-300 border-gold-500/40 bg-gold-500/10",
  Divinazione: "text-storm-300 border-storm-500/40 bg-storm-500/10",
  Ammaliamento: "text-rose-300 border-rose-500/40 bg-rose-500/10",
  Invocazione: "text-ember-300 border-ember-500/40 bg-ember-500/10",
  Illusione: "text-orchid-300 border-orchid-500/40 bg-orchid-500/10",
  Negromanzia: "text-bone-300 border-bone-500/40 bg-bone-500/10",
  Trasmutazione: "text-moss-300 border-moss-500/40 bg-moss-500/10",
};

export const ITEM_KINDS = [
  "Arma",
  "Armatura",
  "Pozione",
  "Pergamena",
  "Invenzione",
  "Strumento",
  "Oggetto Magico",
  "Razioni",
] as const;

export const RARITIES = [
  "Comune",
  "Non Comune",
  "Raro",
  "Molto Raro",
  "Leggendario",
] as const;

export const RARITY_TONES: Record<string, string> = {
  Comune: "text-parch-300",
  "Non Comune": "text-moss-300",
  Raro: "text-storm-300",
  "Molto Raro": "text-orchid-300",
  Leggendario: "text-gold-300",
};

export const RARITY_BORDER: Record<string, string> = {
  Comune: "border-line",
  "Non Comune": "border-moss-500/40",
  Raro: "border-storm-500/40",
  "Molto Raro": "border-orchid-500/40",
  Leggendario: "border-gold-500/60",
};

export const ALIGNMENTS = [
  "Legale Buono",
  "Neutrale Buono",
  "Caotico Buono",
  "Legale Neutrale",
  "Neutrale Puro",
  "Caotico Neutrale",
  "Legale Malvagio",
  "Neutrale Malvagio",
  "Caotico Malvagio",
] as const;

export const BACKGROUNDS = [
  "Accolito",
  "Criminale",
  "Intrattenitore",
  "Eroe Popolare",
  "Artigiano di Gilda",
  "Eremita",
  "Nobile",
  "Forestiero",
  "Sapiente",
  "Marinaio",
  "Soldato",
  "Monello",
] as const;

export const ABILITIES = [
  { key: "str", label: "Forza", short: "FOR" },
  { key: "dex", label: "Destrezza", short: "DES" },
  { key: "con", label: "Costituzione", short: "COS" },
  { key: "int", label: "Intelligenza", short: "INT" },
  { key: "wis", label: "Saggezza", short: "SAG" },
  { key: "cha", label: "Carisma", short: "CAR" },
] as const;

export type AbilityKey = (typeof ABILITIES)[number]["key"];

/**
 * Regole di creazione stile D&D 5e: tutti i nuovi eroi partono da una
 * delle tre procedure ufficiali per generare i punteggi.
 */
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;
export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_COST: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export type ScoreMethod = "standard" | "pointBuy" | "roll" | "manual";

export const RACIAL_BONUSES: Record<string, Partial<Record<AbilityKey, number>>> = {
  Umano: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
  Elfo: { dex: 2 },
  Mezzelfo: { cha: 2, dex: 1, con: 1 },
  Nano: { con: 2 },
  Halfling: { dex: 2 },
  Dragonide: { str: 2, cha: 1 },
  Gnomo: { int: 2 },
  Mezzorco: { str: 2, con: 1 },
  Tiefling: { cha: 2, int: 1 },
  Aasimar: { cha: 2, wis: 1 },
  Golia: { str: 2, con: 1 },
  Firbolg: { wis: 2, str: 1 },
};

export const CLASS_PRIMARY: Record<string, AbilityKey[]> = {
  Barbaro: ["str", "con"],
  Bardo: ["cha", "dex"],
  Chierico: ["wis", "str"],
  Druido: ["wis", "con"],
  Guerriero: ["str", "con"],
  Monaco: ["dex", "wis"],
  Paladino: ["str", "cha"],
  Ranger: ["dex", "wis"],
  Ladro: ["dex", "int"],
  Stregone: ["cha", "con"],
  Warlock: ["cha", "con"],
  Mago: ["int", "dex"],
  Artefice: ["int", "con"],
};

export const CLASS_SAVING_THROWS: Record<string, [AbilityKey, AbilityKey]> = {
  Barbaro: ["str", "con"],
  Bardo: ["dex", "cha"],
  Chierico: ["wis", "cha"],
  Druido: ["int", "wis"],
  Guerriero: ["str", "con"],
  Monaco: ["str", "dex"],
  Paladino: ["wis", "cha"],
  Ranger: ["str", "dex"],
  Ladro: ["dex", "int"],
  Stregone: ["con", "cha"],
  Warlock: ["wis", "cha"],
  Mago: ["int", "wis"],
  Artefice: ["con", "int"],
};

export const BACKGROUND_RULES: Record<string, { skills: string[]; tools: string; feature: string }> = {
  Accolito: { skills: ["Intuizione", "Religione"], tools: "Un linguaggio + strumenti da calligrafo", feature: "Rifugio dei fedeli" },
  Criminale: { skills: ["Inganno", "Furtività"], tools: "Strumenti da ladro + set da gioco", feature: "Contatto criminale" },
  Intrattenitore: { skills: ["Acrobazia", "Intrattenere"], tools: "Strumento musicale + kit da travestimento", feature: "Per richiesta popolare" },
  "Eroe Popolare": { skills: ["Addestrare Animali", "Sopravvivenza"], tools: "Un set da artigiano + veicoli terrestri", feature: "Ospitalità rustica" },
  "Artigiano di Gilda": { skills: ["Intuizione", "Persuasione"], tools: "Un set da artigiano + un linguaggio", feature: "Appartenenza alla gilda" },
  Eremita: { skills: ["Medicina", "Religione"], tools: "Kit da erborista + un linguaggio", feature: "Scoperta" },
  Nobile: { skills: ["Storia", "Persuasione"], tools: "Un set da gioco + un linguaggio", feature: "Posizione privilegiata" },
  Forestiero: { skills: ["Atletica", "Sopravvivenza"], tools: "Uno strumento musicale", feature: "Viandante" },
  Sapiente: { skills: ["Arcano", "Storia"], tools: "Due linguaggi", feature: "Ricercatore" },
  Marinaio: { skills: ["Atletica", "Percezione"], tools: "Strumenti da navigatore + veicoli acquatici", feature: "Passaggio per mare" },
  Soldato: { skills: ["Atletica", "Intimidire"], tools: "Un set da gioco + veicoli terrestri", feature: "Grado militare" },
  Monello: { skills: ["Furtività", "Rapidità di Mano"], tools: "Strumenti da ladro + kit da travestimento", feature: "Segreti della città" },
};

export function racialBonus(race: string, ability: AbilityKey): number {
  return RACIAL_BONUSES[race]?.[ability] ?? 0;
}

export function applyRacialBonuses(
  base: Record<AbilityKey, number>,
  race: string,
): Record<AbilityKey, number> {
  return Object.fromEntries(
    ABILITIES.map(({ key }) => [key, base[key] + racialBonus(race, key)]),
  ) as Record<AbilityKey, number>;
}

export function pointBuyCost(scores: Record<AbilityKey, number>): number {
  return ABILITIES.reduce((sum, { key }) => sum + (POINT_BUY_COST[scores[key]] ?? 99), 0);
}

export function rollAbilitySet(): number[] {
  return Array.from({ length: 6 }, () => {
    const dice = rollDice(4, 6).sort((a, b) => b - a);
    return dice.slice(0, 3).reduce((sum, n) => sum + n, 0);
  }).sort((a, b) => b - a);
}

export function abilityPriority(charClass: string): AbilityKey[] {
  const primary = CLASS_PRIMARY[charClass] ?? ["str", "con"];
  return [...ABILITIES.map((a) => a.key)].sort((a, b) => {
    const ai = primary.indexOf(a);
    const bi = primary.indexOf(b);
    return (ai < 0 ? 10 : ai) - (bi < 0 ? 10 : bi);
  });
}

export function assignScoresByClass(charClass: string, values: number[]): Record<AbilityKey, number> {
  const keys = abilityPriority(charClass);
  const sortedValues = [...values].sort((a, b) => b - a);
  return Object.fromEntries(keys.map((key, i) => [key, sortedValues[i] ?? 8])) as Record<AbilityKey, number>;
}

export function recommendedBaseScores(charClass: string): Record<AbilityKey, number> {
  return assignScoresByClass(charClass, [...STANDARD_ARRAY]);
}

export function startingMaxHp(charClass: string, con: number): number {
  return Math.max(1, (HIT_DICE[charClass] ?? 8) + abilityMod(con));
}

/** Classe Armatura iniziale con l'equipaggiamento di partenza tipico. */
export function startingArmorClass(charClass: string, dex: number, con: number, wis: number): number {
  const dexMod = abilityMod(dex);
  if (charClass === "Barbaro") return 10 + dexMod + abilityMod(con);
  if (charClass === "Monaco") return 10 + dexMod + abilityMod(wis);
  if (["Guerriero", "Paladino"].includes(charClass)) return 16;
  if (["Ranger", "Artefice"].includes(charClass)) return 14 + Math.min(2, dexMod);
  return 10 + dexMod;
}

export const ACCENTS = [
  { id: "gold", hex: "#d09a33" },
  { id: "ember", hex: "#d97b45" },
  { id: "arcane", hex: "#57a492" },
  { id: "moss", hex: "#93b364" },
  { id: "blood", hex: "#c25a45" },
  { id: "storm", hex: "#6b8cae" },
  { id: "orchid", hex: "#a678b8" },
] as const;

/** Cumulative XP required to *be* each level (index 0 = level 1). */
export const XP_TABLE = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000,
  120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
];

export function levelFromXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < XP_TABLE.length; i++) {
    if (xp >= XP_TABLE[i]!) level = i + 1;
  }
  return Math.min(level, 20);
}

export function profBonus(level: number): number {
  return Math.ceil(level / 4) + 1;
}

export function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function fmtMod(m: number): string {
  return m >= 0 ? `+${m}` : `${m}`;
}

export function spellLevelLabel(level: number): string {
  if (level === 0) return "Trucchetto";
  return `Livello ${level}`;
}

export function suggestMaxHp(charClass: string, con: number, level: number): number {
  const die = HIT_DICE[charClass] ?? 8;
  const conMod = abilityMod(con);
  const avg = Math.floor(die / 2) + 1;
  return Math.max(1, die + conMod + (level - 1) * (avg + conMod));
}

export const DICE = [4, 6, 8, 10, 12, 20, 100] as const;

export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollDice(count: number, sides: number): number[] {
  return Array.from({ length: count }, () => rollDie(sides));
}

export function buildFormula(count: number, sides: number, modifier: number): string {
  const mod = modifier === 0 ? "" : modifier > 0 ? `+${modifier}` : `${modifier}`;
  return `${count}d${sides}${mod}`;
}

export const OMENS = [
  "I dadi favoriscono gli audaci — sferra il tuo attacco.",
  "Un corvo vola in cerchio due volte. Breve riposo meritato oggi.",
  "Le fiamme della candela piegano a est. Viaggia leggero, viaggia veloce.",
  "La luna ha un bordo d'argento — momento ideale per persuadere.",
  "Vecchie mappe sussurrano di una porta che ieri non c'era.",
  "La risata di uno sconosciuto porta fortuna. Spendila saggiamente.",
  "Il ferro sa di pioggia. Controlla la tua armatura prima della tempesta.",
  "Il focolare scintilla di verde — lo studio arcano è doppiamente potente.",
  "Da qualche parte, un drago si gira nel sonno. Cammina con leggerezza.",
  "Stasera, ogni venti naturale sarà ricordato nei canti della locanda.",
];

export function omenOfTheDay(): string {
  const now = new Date();
  const seed = now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate();
  return OMENS[seed % OMENS.length]!;
}
