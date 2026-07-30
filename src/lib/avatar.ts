/* ════════════════════════════════════════════════════════════════
 *   EMBERFALL — Generatore di ritratti procedurali
 *
 *   Da una scheda personaggio deriva un set di tratti visivi
 *   COERENTI con le scelte fatte in fase di creazione:
 *     • Razza    → pelle, orecchie, corna, zanne, muso, barba
 *     • Classe   → copricapo, colletto/armatura, aura
 *     • Sigillo  → colore del mantello
 *     • Allineamento → tinta dello sfondo
 *     • Nome     → variazioni deterministiche (capelli, occhi, volto)
 *
 *   Lo stesso personaggio produce SEMPRE lo stesso ritratto.
 * ════════════════════════════════════════════════════════════════ */

export type EarType = "round" | "pointed" | "long" | "wide" | "none";
export type HornType = "none" | "curved" | "straight" | "ram" | "crown";
export type BeardType = "none" | "stubble" | "short" | "full" | "braided";
export type HairStyle = "short" | "long" | "wild" | "bun" | "bald" | "mohawk";

export type Headgear =
  | "none"
  | "hood"
  | "maskedHood"
  | "wizardHat"
  | "featherHat"
  | "helm"
  | "wingedHelm"
  | "circlet"
  | "leafCrown"
  | "furMantle"
  | "goggles"
  | "topknot";

export type AvatarTraits = {
  seed: number;
  skin: string;
  skinShadow: string;
  hair: string;
  browColor: string;
  eye: string;
  accent: string;
  accentDark: string;
  bgTint: string;
  ear: EarType;
  horns: HornType;
  beard: BeardType;
  hairStyle: HairStyle;
  headgear: Headgear;
  tusks: boolean;
  snout: boolean;
  scales: boolean;
  halo: boolean;
  markings: boolean;
  glowEyes: boolean;
  headScale: number;
  jawWidth: number;
};

export type AvatarInput = {
  name: string;
  race: string;
  charClass: string;
  alignment?: string;
  background?: string;
  accent?: string;
};

/* ── PRNG deterministico ─────────────────────────────────────── */

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(rand: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length) % arr.length]!;
}

/* ── Palette ─────────────────────────────────────────────────── */

const HAIR_COLORS = [
  "#221a13", "#3a2a1c", "#553a22", "#7a5230",
  "#a8763c", "#c9a227", "#8f8f8f", "#e0d8c8", "#7a2f2f",
] as const;

const EYE_COLORS = [
  "#4a7c59", "#3d6b8f", "#6b4a2a", "#8f6b3d", "#5f5f6b", "#c9a227",
] as const;

/** Tonalità di pelle per razza (deterministicamente variate dal nome). */
const RACE_SKIN: Record<string, readonly string[]> = {
  Umano: ["#e8b98f", "#d9a06b", "#c2854f", "#a3663f", "#7d4a2b"],
  Elfo: ["#f2e0c8", "#e8cdb0", "#dcc0a0"],
  Mezzelfo: ["#eed6b8", "#dfbc96", "#c99a70"],
  Nano: ["#e0a87c", "#cf8f60", "#b3744a"],
  Halfling: ["#f0c8a4", "#e0ae86", "#c98f66"],
  Dragonide: ["#b08d57", "#a94a3c", "#5f8a52", "#4a6fa5", "#c9a227", "#7a6f8a"],
  Gnomo: ["#f0cdaa", "#e2b58c", "#cf9a70"],
  Mezzorco: ["#8aa06f", "#7a9160", "#6b8253"],
  Tiefling: ["#c05a5a", "#a8496b", "#8f4a8a", "#b4553f", "#9a4256"],
  Aasimar: ["#f7e6c8", "#f0d8b0", "#e8c99a"],
  Golia: ["#a8a8a0", "#98988f", "#b5b0a4"],
  Firbolg: ["#a3b3a5", "#94a897", "#b0bdae"],
};

/** Sfumatura di sfondo in base all'allineamento morale. */
function alignmentTint(alignment?: string): string {
  const a = (alignment ?? "").toLowerCase();
  if (a.includes("buono")) return "#d09a33";
  if (a.includes("malvagio")) return "#8f3a4a";
  return "#57708a";
}

function shade(hex: string, amount: number): string {
  const h = hex.replace("#", "");
  const num = parseInt(h, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((num >> 16) & 255) * (1 + amount));
  const g = clamp(((num >> 8) & 255) * (1 + amount));
  const b = clamp((num & 255) * (1 + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/* ── Tratti per razza ────────────────────────────────────────── */

type RaceProfile = {
  ear: EarType;
  horns?: HornType;
  tusks?: boolean;
  snout?: boolean;
  scales?: boolean;
  halo?: boolean;
  markings?: boolean;
  glowEyes?: boolean;
  headScale?: number;
  jawWidth?: number;
  beardBias?: readonly BeardType[];
};

const RACE_PROFILE: Record<string, RaceProfile> = {
  Umano: { ear: "round", beardBias: ["none", "stubble", "short", "full"] },
  Elfo: { ear: "long", headScale: 0.97, jawWidth: 0.9, beardBias: ["none"] },
  Mezzelfo: { ear: "pointed", jawWidth: 0.95, beardBias: ["none", "stubble"] },
  Nano: { ear: "round", headScale: 1.05, jawWidth: 1.14, beardBias: ["full", "braided"] },
  Halfling: { ear: "round", headScale: 1.02, jawWidth: 1.02, beardBias: ["none", "stubble"] },
  Dragonide: { ear: "none", horns: "straight", snout: true, scales: true, headScale: 1.03, jawWidth: 1.06, beardBias: ["none"] },
  Gnomo: { ear: "pointed", headScale: 1.04, jawWidth: 0.96, beardBias: ["none", "short", "full"] },
  Mezzorco: { ear: "wide", tusks: true, headScale: 1.05, jawWidth: 1.16, beardBias: ["none", "stubble", "short"] },
  Tiefling: { ear: "long", horns: "curved", glowEyes: true, beardBias: ["none", "stubble"] },
  Aasimar: { ear: "pointed", halo: true, beardBias: ["none", "short"] },
  Golia: { ear: "round", markings: true, headScale: 1.06, jawWidth: 1.12, beardBias: ["none", "stubble"] },
  Firbolg: { ear: "long", headScale: 1.04, jawWidth: 1.05, beardBias: ["none", "short", "full"] },
};

/* ── Copricapo per classe ────────────────────────────────────── */

const CLASS_HEADGEAR: Record<string, Headgear> = {
  Barbaro: "furMantle",
  Bardo: "featherHat",
  Chierico: "circlet",
  Druido: "leafCrown",
  Guerriero: "helm",
  Monaco: "topknot",
  Paladino: "wingedHelm",
  Ranger: "hood",
  Ladro: "maskedHood",
  Stregone: "none",
  Warlock: "hood",
  Mago: "wizardHat",
  Artefice: "goggles",
};

/** Classi che nascondono i capelli sotto il copricapo. */
export const HELMET_LIKE: ReadonlySet<Headgear> = new Set([
  "helm",
  "wingedHelm",
  "wizardHat",
  "hood",
  "maskedHood",
]);

/* ── Derivazione dei tratti ──────────────────────────────────── */

export function buildAvatarTraits(input: AvatarInput): AvatarTraits {
  const seed = hashString(
    `${input.name}|${input.race}|${input.charClass}|${input.accent ?? ""}`,
  );
  const rand = mulberry32(seed);

  const profile = RACE_PROFILE[input.race] ?? RACE_PROFILE.Umano!;
  const skinPalette = RACE_SKIN[input.race] ?? RACE_SKIN.Umano!;
  const skin = pickFrom(rand, skinPalette);

  const accent = input.accent || "#d09a33";
  const headgear = CLASS_HEADGEAR[input.charClass] ?? "none";

  // Capelli: nascosti sotto elmi/cappucci
  const hidesHair = HELMET_LIKE.has(headgear);
  let hairStyle: HairStyle;
  if (input.race === "Dragonide") {
    hairStyle = "bald";
  } else if (headgear === "topknot") {
    hairStyle = "bun";
  } else if (hidesHair) {
    hairStyle = "short";
  } else if (input.charClass === "Barbaro") {
    hairStyle = pickFrom(rand, ["wild", "mohawk", "long"] as const);
  } else if (input.charClass === "Stregone") {
    hairStyle = pickFrom(rand, ["wild", "long"] as const);
  } else {
    hairStyle = pickFrom(rand, ["short", "long", "wild", "bun"] as const);
  }

  const beard: BeardType = pickFrom(rand, profile.beardBias ?? (["none", "short"] as const));
  const hair = pickFrom(rand, HAIR_COLORS);

  return {
    seed,
    skin,
    skinShadow: shade(skin, -0.22),
    hair,
    browColor: shade(hair, -0.25),
    eye: profile.glowEyes ? "#f0a830" : pickFrom(rand, EYE_COLORS),
    accent,
    accentDark: shade(accent, -0.4),
    bgTint: alignmentTint(input.alignment),
    ear: profile.ear,
    horns: profile.horns ?? "none",
    beard,
    hairStyle,
    headgear,
    tusks: Boolean(profile.tusks),
    snout: Boolean(profile.snout),
    scales: Boolean(profile.scales),
    halo: Boolean(profile.halo),
    markings: Boolean(profile.markings),
    glowEyes: Boolean(profile.glowEyes),
    headScale: profile.headScale ?? 1,
    jawWidth: profile.jawWidth ?? 1,
  };
}
