import type { Adventure } from "@/db/schema";

/** Riga arricchita restituita da GET /api/adventures */
export type AdventureRow = Adventure & {
  characterName: string | null;
  characterAccent: string | null;
  characterRace: string | null;
  characterClass: string | null;
  characterLevel: number | null;
  partyName: string | null;
  partyBanner: string | null;
  /** Ruolo dell'utente: "owner" se l'ha avviata, "player" se vi ha giocato. */
  myRole: string | null;
  /** Numero di turni giocati dall'utente in questa avventura. */
  myTurns: number | null;
};

export const STAGE_LABELS: Record<string, string> = {
  hook: "Atto I · L'Aggancio",
  journey: "Atto II · Il Viaggio",
  threshold: "Atto III · La Soglia",
  confrontation: "Atto IV · Il Confronto",
  resolution: "Atto V · L'Epilogo",
};

export const STAGE_SHORT: Record<string, string> = {
  hook: "Atto I",
  journey: "Atto II",
  threshold: "Atto III",
  confrontation: "Atto IV",
  resolution: "Atto V",
};

const STAGE_ORDER = ["hook", "journey", "threshold", "confrontation", "resolution"];

export function stageLabel(stage?: string | null): string {
  return STAGE_LABELS[stage ?? "hook"] ?? "In corso";
}

export function stageShort(stage?: string | null): string {
  return STAGE_SHORT[stage ?? "hook"] ?? "In corso";
}

/** Percentuale di avanzamento narrativo (0–100) in base all'atto corrente. */
export function stageProgress(stage?: string | null): number {
  const idx = STAGE_ORDER.indexOf(stage ?? "hook");
  if (idx < 0) return 0;
  return Math.round(((idx + 1) / STAGE_ORDER.length) * 100);
}

export function hpBarColor(pct: number): string {
  if (pct > 0.6) return "bg-moss-400";
  if (pct > 0.3) return "bg-gold-400";
  return "bg-blood-400";
}

export type AdventureOutcome = "active" | "victory" | "defeat";

export function adventureOutcome(adv: {
  status: string;
  state: { sceneType: string };
}): AdventureOutcome {
  if (adv.status === "active") return "active";
  return adv.state.sceneType === "victory" ? "victory" : "defeat";
}
