"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Adventure } from "@/db/schema";
import { api } from "@/lib/api";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import { IconHeart, IconD20, IconSword, IconSkull, IconSparkle } from "@/components/icons";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type Choice = {
  id: string;
  label: string;
  kind: "action" | "attack" | "check" | "flee";
};

const STAGE_LABELS: Record<string, string> = {
  hook: "Atto I · L'Aggancio",
  journey: "Atto II · Il Viaggio",
  threshold: "Atto III · La Soglia",
  confrontation: "Atto IV · Il Confronto",
  resolution: "Atto V · L'Epilogo",
};

function stageLabel(stage: string | undefined): string {
  return STAGE_LABELS[stage ?? "hook"] ?? "In corso";
}

export function AdventurePlayer({ adventure: initialAdventure }: { adventure: Adventure }) {
  const router = useRouter();
  const { push } = useToast();
  const [adventure, setAdventure] = useState(initialAdventure);
  const [loading, setLoading] = useState(false);
  const [lastNarration, setLastNarration] = useState<string | null>(null);
  const [lastRoll, setLastRoll] = useState<{
    formula: string;
    results: number[];
    total: number;
    dc?: number;
    success?: boolean;
  } | null>(null);

  const state = adventure.state;
  const isEnded = adventure.status === "ended";

  const handleChoice = async (choice: Choice) => {
    setLoading(true);
    setLastNarration(null);
    setLastRoll(null);

    try {
      const result = await api.post<{
        adventure: Adventure;
        narration: string;
        roll: { formula: string; results: number[]; total: number; dc?: number; success?: boolean } | null;
      }>(`/api/adventures/${adventure.id}/turn`, { choice });

      setAdventure(result.adventure);
      setLastNarration(result.narration);
      setLastRoll(result.roll);

      if (result.adventure.status === "ended") {
        setTimeout(() => {
          router.push("/dashboard");
        }, 3000);
      }
    } catch (error) {
      console.error("Errore durante il turno:", error);
      push({
        title: "Errore di narrazione",
        body: "Il Dungeon Master ha perso il filo della storia. Riprova.",
        tone: "danger",
      });
    } finally {
      setLoading(false);
    }
  };

  const getSceneTypeColor = () => {
    switch (state.sceneType) {
      case "combat":
        return "border-blood-500/50 bg-blood-500/5";
      case "victory":
        return "border-gold-500/50 bg-gold-500/10";
      case "defeat":
        return "border-blood-600/50 bg-blood-600/10";
      default:
        return "border-line-soft bg-ink-900/50";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header con stato personaggio */}
      <div className="rounded-lg border border-gold-500/30 bg-ink-900/50 p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-gold-200">{adventure.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="flex items-center gap-1 text-red-300">
                <IconHeart size={14} />
                {state.playerHp}/{state.playerMaxHp} PF
              </span>
              <span className="flex items-center gap-1 text-gold-300">
                <IconSparkle size={14} />
                {state.xpEarned} PE
              </span>
              {state.lootFound.length > 0 && (
                <span className="flex items-center gap-1 text-parch-400">
                  <IconSword size={14} />
                  {state.lootFound.length} oggetti
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {isEnded && (
              <Badge
                className={cn(
                  "text-xs",
                  state.sceneType === "victory"
                    ? "border-gold-500/50 bg-gold-500/15 text-gold-300"
                    : "border-blood-500/50 bg-blood-500/15 text-blood-300"
                )}
              >
                {state.sceneType === "victory" ? "Vittoria" : "Sconfitta"}
              </Badge>
            )}
            <Badge className="border-line text-parch-400">Turno {state.turn}</Badge>
          </div>
        </div>
      </div>

      {/* Banner missione — mostra obiettivo, antagonista e atto corrente */}
      {state.quest && (
        <div className="rounded-lg border border-arcane-500/30 bg-arcane-500/5 p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-arcane-500/40 bg-arcane-500/10 text-arcane-300">
              <IconD20 size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-arcane-300">
                  Missione in corso
                </p>
                <span className="rounded border border-arcane-500/40 bg-arcane-500/10 px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-arcane-300">
                  {stageLabel(state.stage)}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-parch-200">{state.quest.goal}</p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-parch-400">
                <span>
                  Antagonista:{" "}
                  <span className="font-semibold text-blood-300">{state.quest.antagonist}</span>
                </span>
                <span>
                  Obiettivo:{" "}
                  <span className="font-semibold text-gold-300">{state.quest.objective}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Narrativa principale */}
      <div className={cn("rounded-lg border p-6", getSceneTypeColor())}>
        <div className="mb-4 flex items-center gap-2">
          {state.sceneType === "combat" && (
            <>
              <IconSword size={20} className="text-blood-400" />
              <h3 className="font-display text-lg font-bold text-blood-300">Combattimento</h3>
            </>
          )}
          {state.sceneType === "narrative" && (
            <>
              <IconD20 size={20} className="text-arcane-400" />
              <h3 className="font-display text-lg font-bold text-arcane-300">Narrazione</h3>
            </>
          )}
          {state.sceneType === "choice" && (
            <>
              <IconSparkle size={20} className="text-gold-400" />
              <h3 className="font-display text-lg font-bold text-gold-300">Scelta</h3>
            </>
          )}
          {state.sceneType === "victory" && (
            <>
              <IconSparkle size={20} className="text-gold-400" />
              <h3 className="font-display text-lg font-bold text-gold-300">Vittoria!</h3>
            </>
          )}
          {state.sceneType === "defeat" && (
            <>
              <IconSkull size={20} className="text-blood-400" />
              <h3 className="font-display text-lg font-bold text-blood-300">Sconfitta</h3>
            </>
          )}
        </div>

        {/* Scena principale */}
        <div className="prose prose-invert max-w-none">
          {state.scene.split("\n\n").map((paragraph, idx) => (
            <p key={idx} className="mb-4 text-base leading-relaxed text-parch-200">
              {paragraph.split("**").map((part, i) =>
                i % 2 === 1 ? (
                  <strong key={i} className="font-bold text-gold-300">
                    {part}
                  </strong>
                ) : (
                  <span key={i}>{part}</span>
                )
              )}
            </p>
          ))}
        </div>

        {/* Ultima narrazione (risultato della scelta) */}
        {lastNarration && (
          <div className="mt-4 border-t border-line-soft pt-4">
            <p className="text-sm italic text-parch-400">{lastNarration}</p>
          </div>
        )}

        {/* Risultato del tiro di dado */}
        {lastRoll && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <Badge className="border-gold-500/50 bg-gold-500/15 font-mono text-gold-300">
              {lastRoll.formula}
            </Badge>
            <span className="text-parch-400">
              → [{lastRoll.results.join(", ")}] ={" "}
              <strong className="text-gold-200">{lastRoll.total}</strong>
            </span>
            {lastRoll.dc && (
              <span
                className={cn(
                  "font-semibold",
                  lastRoll.success ? "text-green-400" : "text-blood-400"
                )}
              >
                vs CD {lastRoll.dc} ({lastRoll.success ? "Successo!" : "Fallimento"})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Nemico (se in combattimento) */}
      {state.enemy && (
        <div className="rounded-lg border border-blood-500/30 bg-blood-500/5 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconSkull size={20} className="text-blood-400" />
              <h3 className="font-display text-lg font-bold text-blood-300">
                {state.enemy.name}
              </h3>
            </div>
            <Badge className="border-blood-500/50 bg-blood-500/15 text-blood-300">
              {state.enemy.hp}/{state.enemy.maxHp} PF
            </Badge>
          </div>
          <p className="mt-2 text-sm text-parch-400">
            CA {state.enemy.ac} • Attacco +{state.enemy.attackMod} • Danni {state.enemy.damage}
          </p>
        </div>
      )}

      {/* Scelte disponibili */}
      {state.choices && state.choices.length > 0 && !isEnded && (
        <div className="rounded-lg border border-gold-500/30 bg-ink-900/50 p-5">
          <h3 className="font-display mb-4 text-lg font-bold text-gold-300">Cosa fai?</h3>
          <div className="space-y-3">
            {state.choices.map((choice: Choice) => (
              <Button
                key={choice.id}
                variant="outline"
                className="h-auto w-full justify-start p-4 text-left"
                onClick={() => handleChoice(choice)}
                disabled={loading}
              >
                <div className="flex-1">
                  <p className="font-semibold text-parch-100">{choice.label}</p>
                  <p className="mt-1 text-xs text-parch-500">
                    {choice.kind === "attack" && "⚔️ Tiro per colpire"}
                    {choice.kind === "check" && "🎲 Prova di caratteristica"}
                    {choice.kind === "action" && "📖 Azione narrativa"}
                    {choice.kind === "flee" && "🏃 Tentativo di fuga"}
                  </p>
                </div>
                {loading && <IconD20 size={16} className="animate-spin text-gold-400" />}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Bottino trovato */}
      {state.lootFound.length > 0 && (
        <div className="rounded-lg border border-gold-500/30 bg-ink-900/50 p-5">
          <div className="mb-4 flex items-center gap-2">
            <IconSword size={20} className="text-gold-400" />
            <h3 className="font-display text-lg font-bold text-gold-300">Bottino Trovato</h3>
          </div>
          <div className="space-y-3">
            {state.lootFound.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 border-b border-line-soft pb-3 last:border-0"
              >
                <div className="flex-1">
                  <p className="font-semibold text-gold-200">{item.name}</p>
                  <p className="mt-1 text-xs text-parch-400">{item.description}</p>
                </div>
                <Badge className="shrink-0 border-gold-500/50 bg-gold-500/10 text-gold-300">
                  {item.rarity}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messaggio di fine avventura */}
      {isEnded && state.ending && (
        <div className="rounded-lg border border-gold-500/50 bg-gradient-to-br from-gold-950/20 to-ink-900 p-8">
          <p className="text-center font-display text-xl italic text-gold-200">{state.ending}</p>
          <p className="mt-4 text-center text-sm text-parch-500">
            Verrai reindirizzato alla dashboard tra pochi secondi...
          </p>
        </div>
      )}
    </div>
  );
}
