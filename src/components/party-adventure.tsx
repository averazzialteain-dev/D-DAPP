"use client";

import { useState } from "react";
import useSWR from "swr";
import type { Adventure } from "@/db/schema";
import { api } from "@/lib/api";
import { Button, Badge, Skeleton } from "@/components/ui";
import {
  IconD20,
  IconFlame,
  IconHeart,
  IconSword,
  IconSkull,
  IconSparkle,
  IconArrowRight,
} from "@/components/icons";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";
import { stageLabel, stageProgress } from "@/lib/adventure-ui";

type AdventureTurnRow = {
  id: number;
  turnNumber: number;
  narratorText: string;
  playerChoice: string;
  playerName: string | null;
  playerId: number | null;
  rollFormula: string | null;
  rollResult: number | null;
  rollDice: number[] | null;
};

type Choice = {
  id: string;
  label: string;
  kind: "action" | "attack" | "check" | "flee";
};

function sceneColor(type: string): string {
  switch (type) {
    case "combat":
      return "border-blood-500/40 bg-blood-500/5";
    case "victory":
      return "border-gold-500/50 bg-gold-500/5";
    case "defeat":
      return "border-parch-500/30 bg-parch-500/5";
    default:
      return "border-line bg-ink-900/60";
  }
}

export function PartyAdventure({
  partyId,
  hasCharacter,
}: {
  partyId: number;
  hasCharacter: boolean;
}) {
  const { push } = useToast();
  const { data, isLoading, mutate } = useSWR<{ adventure: Adventure | null; turns: AdventureTurnRow[] }>(
    `/api/parties/${partyId}/adventure`,
    { refreshInterval: 4000 },
  );

  const [acting, setActing] = useState(false);
  const [starting, setStarting] = useState(false);

  const adventure = data?.adventure;
  const turns = data?.turns ?? [];
  const state = adventure?.state;

  async function startAdventure() {
    if (!hasCharacter) {
      push({ title: "Seleziona prima un personaggio", body: "Scegli il tuo eroe nella sezione qui sopra.", tone: "arcane" });
      return;
    }
    setStarting(true);
    try {
      await api.post(`/api/parties/${partyId}/adventure`, {});
      push({ title: "L'avventura del party ha inizio!", tone: "gold" });
      mutate();
    } catch (err) {
      push({ title: "Impossibile iniziare", body: err instanceof Error ? err.message : undefined, tone: "danger" });
    } finally {
      setStarting(false);
    }
  }

  async function makeChoice(choice: Choice) {
    if (acting) return;
    setActing(true);
    try {
      await api.post(`/api/parties/${partyId}/adventure/turn`, { choice });
      mutate();
    } catch (err) {
      push({ title: "Azione non riuscita", body: err instanceof Error ? err.message : undefined, tone: "danger" });
    } finally {
      setActing(false);
    }
  }

  if (isLoading) {
    return <Skeleton className="h-48 rounded-lg" />;
  }

  // No active adventure
  if (!adventure) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-ink-900/40 p-8 text-center">
        <div className="mb-3 flex justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-ember-500/40 bg-ember-500/10 text-ember-400">
            <IconFlame size={26} />
          </span>
        </div>
        <h3 className="font-display text-lg font-bold text-parch-100">Nessuna avventura di party</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-parch-500">
          Inizia un'avventura cooperativa narrata dal Dungeon Master AI. Tutti i membri del party possono compiere azioni e
          decidere insieme il destino della compagnia.
        </p>
        <Button className="mt-5" onClick={startAdventure} loading={starting}>
          <IconFlame size={16} /> Inizia l'avventura di party
        </Button>
      </div>
    );
  }

  const choices = (state?.choices ?? []) as Choice[];
  const isEnded = adventure.status === "ended";
  const enemy = state?.enemy;
  const tensionPct = ((state?.turn ?? 1) / 10) * 100;

  return (
    <div className="space-y-4">
      {/* Title bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ember-500/30 bg-ember-500/5 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-ember-500/40 bg-ember-500/10 text-ember-400">
            <IconFlame size={19} />
          </span>
          <div>
            <h2 className="font-display text-[17px] font-bold text-parch-100">{adventure.title}</h2>
            {state?.quest && (
              <p className="text-[12px] text-parch-400">
                {state.quest.goal} — <span className="text-blood-300">{state.quest.antagonist}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {state?.stage && (
            <Badge className="border-arcane-500/40 bg-arcane-500/10 text-arcane-300">
              {stageLabel(state.stage)}
            </Badge>
          )}
          <Badge className="border-line text-parch-400">Turno {state?.turn ?? 1}</Badge>
          {isEnded && (
            <Badge
              className={cn(
                state?.sceneType === "victory"
                  ? "border-gold-500/50 bg-gold-500/15 text-gold-300"
                  : "border-blood-500/50 bg-blood-500/15 text-blood-300",
              )}
            >
              {state?.sceneType === "victory" ? (
                <>
                  <IconSparkle size={11} /> Vittoria
                </>
              ) : (
                <>
                  <IconSkull size={11} /> Sconfitta
                </>
              )}
            </Badge>
          )}
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex flex-wrap gap-3">
        {/* Party HP */}
        <div className="flex-1 rounded-lg border border-blood-500/30 bg-ink-900/60 p-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-400 uppercase">
            <span className="flex items-center gap-1">
              <IconHeart size={13} className="text-blood-400" /> PF del Party
            </span>
            <span className="tabular-nums text-parch-200">
              {state?.playerHp ?? 0}/{state?.playerMaxHp ?? 0}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-700">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                (state?.playerHp ?? 0) / (state?.playerMaxHp ?? 1) > 0.5
                  ? "bg-gradient-to-r from-blood-600 to-blood-400"
                  : "bg-gradient-to-r from-blood-700 to-blood-500",
              )}
              style={{ width: `${Math.max(0, Math.min(100, ((state?.playerHp ?? 0) / (state?.playerMaxHp ?? 1)) * 100))}%` }}
            />
          </div>
        </div>
        {/* Enemy HP */}
        {enemy && (
          <div className="flex-1 rounded-lg border border-ember-500/30 bg-ink-900/60 p-3">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-400 uppercase">
              <span className="flex items-center gap-1">
                <IconSword size={13} className={enemy.isBoss ? "text-gold-400" : "text-blood-400"} />
                {enemy.name}
                {enemy.isBoss && <IconSkull size={11} className="text-gold-400" />}
              </span>
              <span className="tabular-nums text-parch-200">
                {enemy.hp}/{enemy.maxHp}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-ember-600 to-ember-400 transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        )}
        {/* Progresso narrativo */}
        <div className="flex-1 rounded-lg border border-arcane-500/30 bg-ink-900/60 p-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-400 uppercase">
            <span className="flex items-center gap-1">
              <IconSparkle size={13} className="text-arcane-300" /> Progresso
            </span>
            <span className="tabular-nums text-parch-200">
              {(state?.xpEarned ?? 0).toLocaleString()} PE
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-arcane-600 to-arcane-400 transition-all duration-500"
              style={{ width: `${stageProgress(state?.stage)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Narration + turns */}
      <div className={cn("max-h-[380px] space-y-2 overflow-y-auto rounded-lg border p-4", sceneColor(state?.sceneType ?? "narrative"))}>
        {turns.length === 0 ? (
          <p className="py-8 text-center text-sm text-parch-500">In attesa del Dungeon Master...</p>
        ) : (
          turns.map((turn) => (
            <div key={turn.id} className="anim-fade-up space-y-1">
              {/* Player action */}
              {turn.playerChoice && (
                <div className="flex items-center gap-2 text-[13px]">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-arcane-500/20 text-[10px] font-bold text-arcane-300"
                  >
                    {(turn.playerName ?? "?").charAt(0).toUpperCase()}
                  </span>
                  <span className="text-parch-400">
                    <span className="font-bold text-gold-300">{turn.playerName}</span>{" "}
                    <span className="text-parch-500">→</span>{" "}
                    <span className="italic text-parch-300">{turn.playerChoice}</span>
                  </span>
                  {turn.rollResult != null && (
                    <span className="ml-auto flex shrink-0 items-center gap-1 rounded border border-gold-600/30 bg-gold-500/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-gold-300">
                      <IconD20 size={11} />
                      {turn.rollResult}
                    </span>
                  )}
                </div>
              )}
              {/* Narration */}
              <p className="whitespace-pre-wrap pl-8 text-[14px] leading-relaxed text-parch-200">
                {turn.narratorText}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Choices — any member can act */}
      {!isEnded && choices.length > 0 && (
        <div className="space-y-2">
          <p className="text-center text-[12px] font-semibold text-parch-500">
            {acting ? "Elaborazione..." : "Qualsiasi membro del party può agire:"}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {choices.map((choice) => (
              <button
                key={choice.id}
                onClick={() => makeChoice(choice)}
                disabled={acting}
                className={cn(
                  "group flex cursor-pointer items-center gap-2.5 rounded-md border px-4 py-3 text-left text-[14px] font-semibold transition-all active:scale-[0.98] disabled:opacity-50",
                  choice.kind === "attack"
                    ? "border-blood-500/40 bg-blood-500/10 text-blood-300 hover:bg-blood-500/20"
                    : choice.kind === "check"
                      ? "border-arcane-500/40 bg-arcane-500/10 text-arcane-300 hover:bg-arcane-500/20"
                      : choice.kind === "flee"
                        ? "border-parch-500/30 text-parch-400 hover:bg-parch-500/10"
                        : "border-gold-600/40 bg-gold-500/10 text-gold-300 hover:bg-gold-500/20",
                )}
              >
                <span className="flex-1">{choice.label}</span>
                <IconArrowRight
                  size={15}
                  className="shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loot */}
      {state?.lootFound && state.lootFound.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[11px] font-bold text-parch-500 uppercase">Bottino:</span>
          {state.lootFound.map((l, i) => (
            <Badge key={i} className="border-gold-600/30 bg-gold-500/10 text-gold-300">
              {l.name}
            </Badge>
          ))}
        </div>
      )}

      {/* Ended state */}
      {isEnded && (
        <div className="rounded-lg border border-line bg-ink-900/60 p-4 text-center">
          <p className="font-display text-[15px] font-bold text-parch-300">
            {state?.sceneType === "victory" ? "La compagnia ha trionfato!" : "La compagnia è caduta..."}
          </p>
          {state?.ending && <p className="mt-1 text-[13px] text-parch-500">{state.ending}</p>}
        </div>
      )}
    </div>
  );
}
