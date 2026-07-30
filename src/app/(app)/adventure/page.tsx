"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import type { Character } from "@/db/schema";
import { api } from "@/lib/api";
import {
  PageHeader,
  Button,
  Badge,
  Modal,
  Select,
  Field,
  EmptyState,
  ConfirmDialog,
  Skeleton,
} from "@/components/ui";
import {
  IconD20,
  IconPlus,
  IconTrash,
  IconSkull,
  IconSparkle,
  IconUsers,
  IconHeart,
  IconSword,
  IconArrowRight,
  IconPack,
} from "@/components/icons";
import { useToast } from "@/components/toast";
import { CharacterAvatar } from "@/components/character-avatar";
import { cn, timeAgo } from "@/lib/utils";
import {
  type AdventureRow,
  adventureOutcome,
  hpBarColor,
  stageProgress,
  stageShort,
} from "@/lib/adventure-ui";

type Filter = "all" | "active" | "ended";

export default function AdventurePage() {
  const { push } = useToast();
  const { data: adventures, isLoading, mutate } = useSWR<AdventureRow[]>("/api/adventures");
  const { data: characters } = useSWR<Character[]>("/api/characters");

  const [filter, setFilter] = useState<Filter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<AdventureRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const availableCharacters = characters ?? [];
  const singleCharId = availableCharacters.length === 1 ? String(availableCharacters[0]!.id) : "";
  const effectiveCharId = selectedCharacterId || singleCharId;

  const list = adventures ?? [];

  const counts = useMemo(
    () => ({
      all: list.length,
      active: list.filter((a) => a.status === "active").length,
      ended: list.filter((a) => a.status !== "active").length,
    }),
    [list],
  );

  const visible = useMemo(() => {
    if (filter === "active") return list.filter((a) => a.status === "active");
    if (filter === "ended") return list.filter((a) => a.status !== "active");
    return list;
  }, [list, filter]);

  const totals = useMemo(
    () => ({
      xp: list.reduce((s, a) => s + (a.state?.xpEarned ?? 0), 0),
      loot: list.reduce((s, a) => s + (a.state?.lootFound?.length ?? 0), 0),
      victories: list.filter((a) => a.status !== "active" && a.state?.sceneType === "victory").length,
    }),
    [list],
  );

  async function createAdventure() {
    const charId = effectiveCharId;
    if (!charId) {
      push({ title: "Seleziona un personaggio", tone: "arcane" });
      return;
    }
    setCreating(true);
    try {
      const adv = await api.post<{ id: number; title: string }>("/api/adventures", {
        characterId: Number(charId),
      });
      push({ title: "Avventura iniziata!", body: adv.title, tone: "gold" });
      mutate();
      setCreateOpen(false);
      setSelectedCharacterId("");
      window.location.assign(`/adventure/${adv.id}`);
    } catch (err) {
      push({
        title: "Impossibile iniziare l'avventura",
        body: err instanceof Error ? err.message : "Errore sconosciuto",
        tone: "danger",
      });
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/api/adventures/${toDelete.id}`);
      push({ title: "Avventura eliminata", body: toDelete.title, tone: "success" });
      mutate();
      setToDelete(null);
    } catch {
      push({ title: "Impossibile eliminare l'avventura", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Avventure"
        subtitle="Le cronache narrate dal Dungeon Master AI: in corso, vinte e perdute."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <IconPlus size={16} /> Nuova Avventura
          </Button>
        }
      />

      {/* Riepilogo */}
      {!isLoading && list.length > 0 && (
        <div className="anim-fade-up mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "In corso", value: counts.active, icon: <IconSparkle size={16} />, tone: "border-gold-600/40 bg-gold-500/10 text-gold-400" },
            { label: "Vittorie", value: totals.victories, icon: <IconSword size={16} />, tone: "border-moss-500/40 bg-moss-500/10 text-moss-300" },
            { label: "PE totali", value: totals.xp.toLocaleString(), icon: <IconD20 size={16} />, tone: "border-arcane-500/40 bg-arcane-500/10 text-arcane-300" },
            { label: "Bottino", value: totals.loot, icon: <IconPack size={16} />, tone: "border-ember-500/40 bg-ember-500/10 text-ember-300" },
          ].map((s, i) => (
            <div
              key={s.label}
              style={{ animationDelay: `${i * 50}ms` }}
              className="anim-fade-up flex items-center gap-3 rounded-lg border border-line-soft bg-ink-900/70 p-3.5"
            >
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md border", s.tone)}>
                {s.icon}
              </span>
              <span className="min-w-0">
                <span className="font-display block truncate text-[18px] leading-tight font-extrabold text-parch-100">
                  {s.value}
                </span>
                <span className="block text-[11px] font-bold tracking-[0.12em] text-parch-500 uppercase">
                  {s.label}
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filtri */}
      {!isLoading && list.length > 0 && (
        <div className="anim-fade-up mb-4 flex flex-wrap gap-1.5">
          {([
            { id: "all", label: "Tutte" },
            { id: "active", label: "In corso" },
            { id: "ended", label: "Concluse" },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={cn(
                "cursor-pointer rounded-md border px-3 py-1.5 text-[13px] font-bold transition-all active:scale-95",
                filter === t.id
                  ? "border-gold-600/60 bg-gold-500/15 text-gold-300"
                  : "border-line-soft bg-ink-900/60 text-parch-400 hover:border-line hover:text-parch-200",
              )}
            >
              {t.label} <span className="ml-1 text-[11px] opacity-70">{counts[t.id]}</span>
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[132px]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconD20 size={28} />}
          title={list.length === 0 ? "Nessuna avventura in corso" : "Nessuna avventura in questa categoria"}
          body={
            list.length === 0
              ? "Il Dungeon Master AI è pronto a narrare la tua storia. Scegli un eroe e intraprendi un viaggio unico."
              : "Cambia filtro per vedere le altre cronache."
          }
          action={
            list.length === 0 ? (
              <Button onClick={() => setCreateOpen(true)}>
                <IconPlus size={16} /> Inizia la tua prima avventura
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((adv, i) => {
            const state = adv.state;
            const outcome = adventureOutcome(adv);
            const isActive = outcome === "active";
            const hpPct = state.playerMaxHp > 0 ? state.playerHp / state.playerMaxHp : 0;
            const progress = stageProgress(state.stage);
            const isParty = adv.partyId != null;
            const href = isParty ? `/party/${adv.partyId}` : `/adventure/${adv.id}`;

            return (
              <article
                key={adv.id}
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                className={cn(
                  "anim-fade-up rune-card group rounded-lg border p-5 transition-all duration-200",
                  isActive
                    ? "border-line-soft bg-ink-900/70 hover:-translate-y-0.5 hover:border-gold-500/50 hover:bg-ink-850"
                    : "border-line-soft bg-ink-900/40",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  {adv.characterName && (
                    <CharacterAvatar
                      size={68}
                      className={cn(!isActive && "opacity-60 grayscale")}
                      character={{
                        name: adv.characterName,
                        race: adv.characterRace ?? "Umano",
                        charClass: adv.characterClass ?? "Guerriero",
                        accent: adv.characterAccent ?? undefined,
                      }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    {/* Titolo + stato */}
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <h3 className={cn("font-display text-[17px] font-bold", isActive ? "text-parch-100" : "text-parch-400")}>
                        {adv.title}
                      </h3>
                      {isActive && (
                        <Badge className="border-gold-500/50 bg-gold-500/15 text-gold-300">
                          <IconSparkle size={10} /> {stageShort(state.stage)}
                        </Badge>
                      )}
                      {outcome === "victory" && (
                        <Badge className="border-moss-500/50 bg-moss-500/15 text-moss-300">
                          <IconSparkle size={10} /> Vittoria
                        </Badge>
                      )}
                      {outcome === "defeat" && (
                        <Badge className="border-blood-500/50 bg-blood-500/15 text-blood-300">
                          <IconSkull size={10} /> Sconfitta
                        </Badge>
                      )}
                      {isParty && (
                        <Badge className="border-arcane-500/40 bg-arcane-500/10 text-arcane-300">
                          <IconUsers size={10} /> {adv.partyBanner ?? ""} {adv.partyName ?? "Party"}
                        </Badge>
                      )}
                      {adv.myRole === "player" && (
                        <Badge className="border-line text-parch-400">
                          Hai partecipato
                          {adv.myTurns ? ` · ${adv.myTurns} turni` : ""}
                        </Badge>
                      )}
                    </div>

                    {/* Missione */}
                    {state.quest ? (
                      <p className="mb-2.5 text-[13.5px] leading-snug text-parch-400">
                        {state.quest.goal}
                        <span className="text-parch-500"> — antagonista: </span>
                        <span className="font-semibold text-blood-300">{state.quest.antagonist}</span>
                      </p>
                    ) : (
                      <p className="mb-2.5 line-clamp-1 text-[13.5px] text-parch-400">
                        {state.scene.split("\n\n")[0]}
                      </p>
                    )}

                    {/* Barre: progresso narrativo + PF */}
                    <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-500">
                          <span>Progresso</span>
                          <span className="tabular-nums">{progress}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className="h-full rounded-full bg-arcane-400 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-500">
                          <span className="flex items-center gap-1">
                            <IconHeart size={11} className={hpPct > 0.3 ? "text-moss-400" : "text-blood-400"} /> PF
                          </span>
                          <span className="tabular-nums">
                            {state.playerHp}/{state.playerMaxHp}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500", hpBarColor(hpPct))}
                            style={{ width: `${Math.max(0, Math.min(100, hpPct * 100))}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Meta */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-parch-500">
                      <span className="flex items-center gap-1.5">
                        {adv.characterAccent && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: adv.characterAccent }}
                          />
                        )}
                        <span className="font-semibold text-parch-300">
                          {adv.characterName ?? "Eroe sconosciuto"}
                        </span>
                        {adv.characterClass && (
                          <span>
                            · {adv.characterClass} liv. {adv.characterLevel}
                          </span>
                        )}
                      </span>
                      <span>Turno {state.turn}</span>
                      <span className="flex items-center gap-1">
                        <IconSparkle size={11} className="text-gold-400" />
                        {state.xpEarned.toLocaleString()} PE
                      </span>
                      {state.lootFound.length > 0 && (
                        <span className="flex items-center gap-1">
                          <IconPack size={11} className="text-ember-300" />
                          {state.lootFound.length} oggetti
                        </span>
                      )}
                      <span>{timeAgo(adv.updatedAt)}</span>
                    </div>
                  </div>

                  {/* Azioni */}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {isActive ? (
                      <Link href={href}>
                        <Button variant="outline" size="sm">
                          {isParty ? "Vai al party" : "Riprendi"}
                          <IconArrowRight size={14} />
                        </Button>
                      </Link>
                    ) : (
                      <span className="text-[11px] font-bold tracking-wider text-parch-500 uppercase">
                        Conclusa
                      </span>
                    )}
                    <button
                      onClick={() => setToDelete(adv)}
                      aria-label="Elimina avventura"
                      className="cursor-pointer rounded-md p-1.5 text-parch-500/70 transition-all hover:bg-blood-500/10 hover:text-blood-300 active:scale-90"
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>

                {/* Epilogo per le avventure concluse */}
                {!isActive && state.ending && (
                  <p className="mt-3 border-t border-line-soft pt-3 text-[12.5px] italic text-parch-500">
                    {state.ending}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal crea avventura */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Inizia una nuova avventura"
        subtitle="Scegli un eroe. Il Dungeon Master AI costruirà una storia unica intorno a lui."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={creating}>
              Annulla
            </Button>
            <Button onClick={createAdventure} loading={creating} disabled={!effectiveCharId}>
              <IconD20 size={16} /> Inizia l&apos;avventura
            </Button>
          </>
        }
      >
        <Field label="Eroe protagonista">
          <Select value={effectiveCharId} onChange={(e) => setSelectedCharacterId(e.target.value)}>
            {availableCharacters.length === 0 ? (
              <option value="">Nessun personaggio disponibile</option>
            ) : (
              <>
                {availableCharacters.length > 1 && <option value="">Seleziona un personaggio...</option>}
                {availableCharacters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.race} {c.charClass} (Lv {c.level})
                  </option>
                ))}
              </>
            )}
          </Select>
        </Field>

        {availableCharacters.length === 0 && (
          <div className="mt-4 rounded-md border border-blood-500/40 bg-blood-500/10 px-4 py-3 text-sm text-blood-300">
            Crea prima un eroe nella sezione <strong>Eroi</strong>.
          </div>
        )}

        <div className="mt-4 rounded-md border border-arcane-500/25 bg-arcane-500/5 p-4">
          <p className="text-xs text-parch-400">
            Vuoi giocare in compagnia? Apri la sala di un <strong className="text-arcane-300">Party</strong> e avvia
            un&apos;avventura cooperativa dove tutti i membri possono agire.
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={
          toDelete?.myRole === "player"
            ? "Rimuovere dal tuo registro?"
            : "Cancellare la cronaca?"
        }
        body={
          toDelete
            ? toDelete.myRole === "player"
              ? `"${toDelete.title}" sparirà dal tuo registro, ma resterà disponibile agli altri membri del party.`
              : `L'avventura "${toDelete.title}" verrà eliminata per sempre.`
            : ""
        }
        confirmLabel={toDelete?.myRole === "player" ? "Rimuovi" : "Elimina"}
      />
    </div>
  );
}
