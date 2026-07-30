"use client";

import Link from "next/link";
import useSWR from "swr";
import type { Character, DiceRoll, Item, Quest } from "@/db/schema";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";
import { CharacterAvatar } from "@/components/character-avatar";
import { fmtMod, omenOfTheDay, profBonus, XP_TABLE } from "@/lib/dnd";
import {
  type AdventureRow,
  hpBarColor,
  stageProgress,
  stageShort,
} from "@/lib/adventure-ui";
import { useToast } from "@/components/toast";
import { Bar, Button, EmptyState, Skeleton } from "@/components/ui";
import {
  IconArrowRight,
  IconBook,
  IconCheck,
  IconCoin,
  IconCompass,
  IconD20,
  IconDiceFive,
  IconHeart,
  IconMap,
  IconPack,
  IconSparkle,
  IconSword,
  IconUsers,
} from "@/components/icons";

function hpColor(pct: number) {
  if (pct > 0.6) return "bg-moss-400";
  if (pct > 0.3) return "bg-gold-400";
  return "bg-blood-400";
}

function StatTile({
  icon,
  label,
  value,
  to,
  tone,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  to: string;
  tone: string;
  delay: number;
}) {
  return (
    <Link
      href={to}
      style={{ animationDelay: `${delay}ms` }}
      className="anim-fade-up rune-card group flex items-center gap-4 rounded-lg border border-line-soft bg-ink-900/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line hover:bg-ink-850"
    >
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-md border", tone)}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-display text-[22px] leading-tight font-extrabold text-parch-100">
          {value}
        </span>
        <span className="block text-[12px] font-bold tracking-[0.14em] text-parch-500 uppercase">
          {label}
        </span>
      </span>
    </Link>
  );
}

export default function DashboardPage() {
  const { push } = useToast();
  const { data: characters, mutate: mutateChars } = useSWR<Character[]>("/api/characters");
  const { data: quests, mutate: mutateQuests } = useSWR<Quest[]>("/api/quests");
  const { data: items } = useSWR<Item[]>("/api/items");
  const { data: rolls, mutate: mutateRolls } = useSWR<DiceRoll[]>("/api/rolls");
  const { data: adventures } = useSWR<AdventureRow[]>("/api/adventures");

  const loading = !characters || !quests || !items || !rolls;
  const activeQuests = (quests ?? []).filter((q) => q.status === "active").slice(0, 4);
  const recentRolls = (rolls ?? []).slice(0, 6);
  const totalGold = (items ?? []).reduce((s, i) => s + i.valueGp * i.quantity, 0);
  const readyToLevel = (characters ?? []).filter((c) => c.level < 20 && c.xp >= (XP_TABLE[c.level] ?? Infinity));
  const activeAdventures = (adventures ?? []).filter((a) => a.status === "active");
  const currentAdventure = activeAdventures[0] ?? null;

  async function quickD20() {
    try {
      const res = await api.post<DiceRoll>("/api/rolls", { count: 1, sides: 20, modifier: 0, label: "Tiro del Destino" });
      mutateRolls((prev) => [res, ...(prev ?? [])], false);
      mutateRolls();
      push({
        title: res.results[0] === 20 ? `20 Naturale — la sala applaude! (${res.total})` : `Tiro del Destino — ${res.total}`,
        tone: res.results[0] === 20 ? "gold" : "arcane",
      });
    } catch {
      push({ title: "Il dado è scivolato sotto il tavolo", tone: "danger" });
    }
  }

  async function toggleQuest(q: Quest) {
    const nextStatus = q.status === "completed" ? "active" : "completed";
    const next = (quests ?? []).map((x) =>
      x.id === q.id
        ? { ...x, status: nextStatus, completedAt: nextStatus === "completed" ? new Date().toISOString() : null }
        : x,
    );
    mutateQuests(next as Quest[], false);
    try {
      await api.patch(`/api/quests/${q.id}`, { status: nextStatus });
      mutateQuests();
      if (nextStatus === "completed") {
        push({ title: "Impresa completata!", body: q.title, tone: "success" });
      }
    } catch {
      mutateQuests();
      push({ title: "Impossibile aggiornare l'impresa", tone: "danger" });
    }
  }

  return (
    <div>
      {/* Greeting + omen */}
      <div className="anim-fade-up mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-wide text-parch-100 sm:text-[28px]">
            La Sala di Pianificazione
          </h1>
          <p className="mt-1 text-[15px] text-parch-500">
            Il tavolo è pronto, le candele sono accese — ecco lo stato della tua campagna.
          </p>
        </div>
      </div>

      <div className="anim-fade-up mb-6 flex items-center gap-3 rounded-lg border border-gold-600/25 bg-gradient-to-r from-gold-500/10 via-ink-900/60 to-ink-900/60 px-4 py-3" style={{ animationDelay: "60ms" }}>
        <IconSparkle size={17} className="shrink-0 text-gold-400" />
        <p className="text-[14.5px] text-parch-300 italic">
          <span className="font-display mr-2 text-[12px] font-bold tracking-[0.15em] text-gold-500 uppercase not-italic">
            Presagio del Giorno
          </span>
          {omenOfTheDay()}
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[84px]" />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-5">
            <Skeleton className="h-72 lg:col-span-3" />
            <Skeleton className="h-72 lg:col-span-2" />
          </div>
          <Skeleton className="h-56" />
        </div>
      ) : (
        <>
          {/* Hero banner: avventura in corso oppure invito a iniziarne una */}
          {currentAdventure ? (
            <Link
              href={currentAdventure.partyId ? `/party/${currentAdventure.partyId}` : `/adventure/${currentAdventure.id}`}
              className="anim-fade-up rune-card group relative mb-4 block overflow-hidden rounded-lg border border-gold-500/40 bg-gradient-to-br from-gold-500/15 via-ink-850 to-ink-900 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-500/70"
              style={{ animationDelay: "40ms" }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-arcane-500/10 via-transparent to-gold-500/10 opacity-20" />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="anim-glow-gold flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-gold-500/60 bg-gold-500/20 text-gold-300">
                      <IconD20 size={24} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-gold-500 uppercase">
                        Avventura in corso
                      </p>
                      <h3 className="font-display truncate text-[17px] font-bold text-gold-200 group-hover:text-gold-100">
                        {currentAdventure.title}
                      </h3>
                      {currentAdventure.state.quest && (
                        <p className="mt-0.5 truncate text-[13px] text-parch-400">
                          {currentAdventure.state.quest.goal}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-gold-500/40 bg-gold-500/10 px-2 py-1 text-[11px] font-bold text-gold-300">
                      {stageShort(currentAdventure.state.stage)}
                    </span>
                    {currentAdventure.partyId && (
                      <span className="flex items-center gap-1 rounded border border-arcane-500/40 bg-arcane-500/10 px-2 py-1 text-[11px] font-bold text-arcane-300">
                        <IconUsers size={11} /> Party
                      </span>
                    )}
                    <IconArrowRight
                      size={20}
                      className="text-gold-400 transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </div>

                {/* Barre di stato */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-500">
                      <span>Progresso narrativo</span>
                      <span className="tabular-nums">{stageProgress(currentAdventure.state.stage)}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
                      <div
                        className="h-full rounded-full bg-arcane-400 transition-all duration-500"
                        style={{ width: `${stageProgress(currentAdventure.state.stage)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-parch-500">
                      <span className="flex items-center gap-1">
                        <IconHeart size={11} className="text-blood-400" /> Punti Ferita
                      </span>
                      <span className="tabular-nums">
                        {currentAdventure.state.playerHp}/{currentAdventure.state.playerMaxHp}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          hpBarColor(
                            currentAdventure.state.playerMaxHp > 0
                              ? currentAdventure.state.playerHp / currentAdventure.state.playerMaxHp
                              : 0,
                          ),
                        )}
                        style={{
                          width: `${Math.max(0, Math.min(100, (currentAdventure.state.playerHp / (currentAdventure.state.playerMaxHp || 1)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-parch-500">
                  <span className="font-semibold text-parch-300">
                    {currentAdventure.characterName ?? "Eroe"}
                  </span>
                  <span>Turno {currentAdventure.state.turn}</span>
                  <span className="flex items-center gap-1">
                    <IconSparkle size={11} className="text-gold-400" />
                    {currentAdventure.state.xpEarned.toLocaleString()} PE
                  </span>
                  {currentAdventure.state.enemy && (
                    <span className="flex items-center gap-1 text-blood-300">
                      <IconSword size={11} />
                      In combattimento: {currentAdventure.state.enemy.name}
                    </span>
                  )}
                  {activeAdventures.length > 1 && (
                    <span className="text-parch-400">
                      +{activeAdventures.length - 1} altre in corso
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ) : (
            <Link
              href="/adventure"
              className="anim-fade-up rune-card group relative mb-4 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-lg border border-gold-500/40 bg-gradient-to-br from-gold-500/15 via-ink-850 to-ink-900 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-500/70"
              style={{ animationDelay: "40ms" }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-arcane-500/10 via-transparent to-gold-500/10 opacity-20" />
              <div className="relative flex items-center gap-4">
                <span className="anim-glow-gold flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-gold-500/60 bg-gold-500/20 text-gold-300">
                  <IconD20 size={24} />
                </span>
                <div>
                  <h3 className="font-display text-[17px] font-bold text-gold-200 group-hover:text-gold-100">
                    Nuova Avventura con il Dungeon Master AI
                  </h3>
                  <p className="mt-0.5 text-[13px] text-parch-400">
                    Scegli un eroe e vivi una storia generata al momento, con dadi reali e scelte narrative.
                  </p>
                </div>
              </div>
              <IconArrowRight size={20} className="relative text-gold-400 transition-transform group-hover:translate-x-1" />
            </Link>
          )}

          {/* Stat tiles */}
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatTile
              delay={80}
              icon={<IconSword size={20} />}
              tone="border-gold-600/40 bg-gold-500/10 text-gold-400"
              label="Eroi nel Gruppo"
              value={String(characters.length)}
              to="/characters"
            />
            <StatTile
              delay={140}
              icon={<IconMap size={20} />}
              tone="border-moss-500/40 bg-moss-500/10 text-moss-300"
              label="Imprese Attive"
              value={String(activeQuests.length)}
              to="/quests"
            />
            <StatTile
              delay={200}
              icon={<IconCoin size={20} />}
              tone="border-ember-500/40 bg-ember-500/10 text-ember-300"
              label="Monete d'Oro (mo)"
              value={`${totalGold.toLocaleString()} mo`}
              to="/inventory"
            />
            <StatTile
              delay={260}
              icon={<IconD20 size={20} />}
              tone="border-arcane-500/40 bg-arcane-500/10 text-arcane-300"
              label="Avventure in corso"
              value={String(activeAdventures.length)}
              to="/adventure"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            {/* Party roster */}
            <section className="anim-fade-up rounded-lg border border-line-soft bg-ink-900/70 p-5 lg:col-span-3" style={{ animationDelay: "120ms" }}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[17px] font-bold text-parch-100">Compagnia dei Personaggi</h2>
                <Link href="/characters" className="flex items-center gap-1 text-[13px] font-bold text-gold-500 transition-colors hover:text-gold-300">
                  Tutti gli eroi <IconArrowRight size={14} />
                </Link>
              </div>
              {characters.length === 0 ? (
                <EmptyState
                  icon={<IconSword size={24} />}
                  title="Ancora nessun eroe"
                  body="Ogni saga comincia con una sola anima coraggiosa. Forgia il tuo primo eroe."
                  action={
                    <Link href="/characters">
                      <Button size="sm">Forgia un eroe</Button>
                    </Link>
                  }
                />
              ) : (
                <ul className="space-y-3">
                  {characters.slice(0, 4).map((c) => {
                    const pct = c.maxHp > 0 ? c.hp / c.maxHp : 0;
                    const canLevel = c.level < 20 && c.xp >= (XP_TABLE[c.level] ?? Infinity);
                    return (
                      <li key={c.id}>
                        <Link
                          href="/characters"
                          className="group flex items-center gap-4 rounded-md border border-transparent p-2.5 transition-all duration-150 hover:border-line hover:bg-ink-850"
                        >
                          <CharacterAvatar character={c} size={60} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-[15px] font-bold text-parch-100 group-hover:text-gold-200">
                                {c.name}
                              </span>
                              <span className="font-display shrink-0 rounded border border-line bg-ink-800 px-1.5 py-px text-[11px] font-bold text-gold-400">
                                Lvl {c.level}
                              </span>
                              {canLevel && (
                                <span className="anim-glow-gold shrink-0 rounded border border-gold-500/60 bg-gold-500/15 px-1.5 py-px text-[10.5px] font-extrabold tracking-wide text-gold-300 uppercase animate-pulse">
                                  Pronto ad avanzare!
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-parch-500">
                              {c.race} {c.charClass} · CA {c.ac} · Bonus Comp. {fmtMod(profBonus(c.level))}
                            </span>
                            <span className="mt-1.5 flex items-center gap-2">
                              <Bar value={c.hp} max={c.maxHp} colorClass={hpColor(pct)} className="h-1.5" />
                              <span className="flex shrink-0 items-center gap-1 text-[12px] font-bold text-parch-400 tabular-nums">
                                <IconHeart size={12} className={pct > 0.3 ? "text-moss-400" : "text-blood-400"} />
                                {c.hp}/{c.maxHp} pf
                              </span>
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Active quests */}
            <section className="anim-fade-up rounded-lg border border-line-soft bg-ink-900/70 p-5 lg:col-span-2" style={{ animationDelay: "180ms" }}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[17px] font-bold text-parch-100">Imprese in Corso</h2>
                <Link href="/quests" className="flex items-center gap-1 text-[13px] font-bold text-gold-500 transition-colors hover:text-gold-300">
                  Registro completo <IconArrowRight size={14} />
                </Link>
              </div>
              {activeQuests.length === 0 ? (
                <EmptyState
                  icon={<IconMap size={24} />}
                  title="Tutto tranquillo"
                  body="Nessuna impresa in corso al momento. Chiedi un rumor alla bacheca."
                  className="py-10"
                />
              ) : (
                <ul className="space-y-2">
                  {activeQuests.map((q) => (
                    <li
                      key={q.id}
                      className="group flex items-center gap-3 rounded-md border border-line-soft bg-ink-850/70 px-3 py-2.5 transition-colors hover:border-line"
                    >
                      <button
                        onClick={() => toggleQuest(q)}
                        aria-label="Segna come completato"
                        className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border border-moss-500/50 text-transparent transition-all hover:bg-moss-500/20 hover:text-moss-300"
                      >
                        <IconCheck size={12} />
                      </button>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-parch-200">{q.title}</span>
                        <span className="block truncate text-[12px] text-parch-500">
                          {q.giver ? `assegnata da ${q.giver}` : "bacheca pubblica"}
                          {q.reward ? ` · Premio: ${q.reward}` : ""}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded border px-1.5 py-px text-[10.5px] font-extrabold tracking-wide uppercase",
                          q.priority === "main"
                            ? "border-ember-500/50 bg-ember-500/10 text-ember-300"
                            : "border-line text-parch-500",
                        )}
                      >
                        {q.priority}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent fate + shortcuts */}
          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <section className="anim-fade-up rounded-lg border border-line-soft bg-ink-900/70 p-5 lg:col-span-3" style={{ animationDelay: "240ms" }}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-display text-[17px] font-bold text-parch-100">Destino Recente</h2>
                <Button onClick={quickD20} variant="outline" size="sm">
                  <IconD20 size={15} className="text-gold-400" />
                  Lancia un d20
                </Button>
              </div>
              {recentRolls.length === 0 ? (
                <EmptyState
                  icon={<IconDiceFive size={24} />}
                  title="Nessun dado lanciato"
                  body="La fortuna sorride a chi rischia. Lancia un d20 e sfida il tuo destino."
                  className="py-10"
                />
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {recentRolls.map((r) => {
                    const nat20 = r.sides === 20 && r.results.includes(20);
                    const fumble = r.sides === 20 && r.results.includes(1);
                    return (
                      <li
                        key={r.id}
                        className={cn(
                          "flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors",
                          nat20
                            ? "border-gold-500/50 bg-gold-500/10"
                            : fumble
                              ? "border-blood-500/40 bg-blood-500/10"
                              : "border-line-soft bg-ink-850/70 hover:border-line",
                        )}
                      >
                        <span
                          className={cn(
                            "font-display w-12 shrink-0 text-center text-[20px] font-black tabular-nums",
                            nat20 ? "text-gold-300" : fumble ? "text-blood-300" : "text-parch-100",
                          )}
                        >
                          {r.total}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-bold text-parch-200">
                            {r.label ?? r.formula}
                          </span>
                          <span className="block text-[12px] text-parch-500 tabular-nums">
                            {r.formula} → [{r.results.join(", ")}] · {timeAgo(r.createdAt)}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="anim-fade-up rounded-lg border border-line-soft bg-ink-900/70 p-5 lg:col-span-2" style={{ animationDelay: "300ms" }}>
              <h2 className="font-display mb-4 text-[17px] font-bold text-parch-100">Scorciatoie Rapide</h2>
              <div className="space-y-2">
                {[
                  { to: "/characters", icon: <IconSword size={17} />, label: "Forgia un nuovo eroe", tone: "text-gold-400", n: characters.length },
                  { to: "/spellbook", icon: <IconBook size={17} />, label: "Trascrivi una formula", tone: "text-arcane-300", n: 0 },
                  { to: "/inventory", icon: <IconPack size={17} />, label: "Aggiungi bottino", tone: "text-ember-300", n: items.length },
                  { to: "/quests", icon: <IconCompass size={17} />, label: "Registra nuova quest", tone: "text-moss-300", n: activeQuests.length },
                ].map((s) => (
                  <Link
                    key={s.to + s.label}
                    href={s.to}
                    className="group flex items-center gap-3 rounded-md border border-line-soft bg-ink-850/70 px-3 py-2.5 transition-all hover:-translate-y-px hover:border-line hover:bg-ink-800"
                  >
                    <span className={cn("transition-transform group-hover:scale-110", s.tone)}>{s.icon}</span>
                    <span className="flex-1 text-[14px] font-semibold text-parch-200">{s.label}</span>
                    <IconArrowRight size={15} className="text-parch-500 transition-all group-hover:translate-x-0.5 group-hover:text-gold-400" />
                  </Link>
                ))}
              </div>
              <p className="mt-4 flex items-center gap-2 text-[12.5px] text-parch-500">
                <IconHeart size={13} className="text-blood-400" />
                {readyToLevel.length > 0
                  ? `${readyToLevel.map((c) => c.name.split(" ")[0]).join(", ")} è pronto a salire di livello!`
                  : characters.length > 0
                    ? "Il destino del gruppo è stabile. Nessun eroe è ancora pronto per l'ascesa."
                    : "Forgia un eroe per iniziare la saga."}
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
