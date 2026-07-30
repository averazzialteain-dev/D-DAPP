"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { Character } from "@/db/schema";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CharacterAvatar } from "@/components/character-avatar";
import {
  ABILITIES,
  ACCENTS,
  ALIGNMENTS,
  BACKGROUND_RULES,
  BACKGROUNDS,
  CLASS_PRIMARY,
  CLASS_SAVING_THROWS,
  CLASSES,
  HIT_DICE,
  POINT_BUY_BUDGET,
  POINT_BUY_COST,
  RACES,
  STANDARD_ARRAY,
  XP_TABLE,
  abilityMod,
  applyRacialBonuses,
  assignScoresByClass,
  fmtMod,
  levelFromXp,
  pointBuyCost,
  profBonus,
  racialBonus,
  rollAbilitySet,
  startingArmorClass,
  startingMaxHp,
  suggestMaxHp,
  type AbilityKey,
  type ScoreMethod,
} from "@/lib/dnd";
import { useToast } from "@/components/toast";
import {
  Badge,
  Bar,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Stepper,
  Textarea,
} from "@/components/ui";
import { IconHeart, IconPencil, IconPlus, IconSparkle, IconStar, IconSword, IconTrash, IconZap } from "@/components/icons";

type CharForm = {
  name: string;
  race: string;
  charClass: string;
  background: string;
  alignment: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  ac: number;
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  accent: string;
  notes: string;
};

function blankForm(): CharForm {
  return {
    name: "",
    race: "Umano",
    charClass: "Guerriero",
    background: "Eroe Popolare",
    alignment: "Neutrale Puro",
    level: 1,
    xp: 0,
    hp: 10,
    maxHp: 10,
    ac: 10,
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
    accent: "#d09a33",
    notes: "",
  };
}

function formFromCharacter(c: Character): CharForm {
  return {
    name: c.name,
    race: c.race,
    charClass: c.charClass,
    background: c.background || "Eroe Popolare",
    alignment: c.alignment,
    level: c.level,
    xp: c.xp,
    hp: c.hp,
    maxHp: c.maxHp,
    ac: c.ac,
    str: c.str,
    dex: c.dex,
    con: c.con,
    int: c.int,
    wis: c.wis,
    cha: c.cha,
    accent: c.accent,
    notes: c.notes,
  };
}

function hpColor(pct: number) {
  if (pct > 0.6) return "bg-moss-400";
  if (pct > 0.3) return "bg-gold-400";
  return "bg-blood-400";
}

/* ------------------------------ Sheet modal ------------------------------ */

function SheetModal({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Character | null;
  onClose: () => void;
  onSaved: (row: Character, isNew: boolean) => void;
}) {
  const { push } = useToast();
  const [form, setForm] = useState<CharForm>(blankForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);
  const [scoreMethod, setScoreMethod] = useState<ScoreMethod>("standard");
  const [baseScores, setBaseScores] = useState<Record<AbilityKey, number>>(() => ({
    str: 15,
    dex: 14,
    con: 13,
    int: 12,
    wis: 10,
    cha: 8,
  }));

  // Load form when modal opens / target changes
  const target = editing ? editing.id : "new";
  if (open && loadedFor !== target) {
    setLoadedFor(target);
    const nextForm = editing ? formFromCharacter(editing) : blankForm();
    const initialBase = editing
      ? (Object.fromEntries(
          ABILITIES.map(({ key }) => [key, nextForm[key] - racialBonus(nextForm.race, key)]),
        ) as Record<AbilityKey, number>)
      : ({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } as Record<AbilityKey, number>);
    const initialFinal = applyRacialBonuses(initialBase, nextForm.race);
    setForm(
      editing
        ? nextForm
        : {
            ...nextForm,
            ...initialFinal,
            hp: startingMaxHp(nextForm.charClass, initialFinal.con),
            maxHp: startingMaxHp(nextForm.charClass, initialFinal.con),
            ac: startingArmorClass(nextForm.charClass, initialFinal.dex, initialFinal.con, initialFinal.wis),
            level: 1,
            xp: 0,
          },
    );
    setScoreMethod(editing ? "manual" : "standard");
    setBaseScores(initialBase);
    setFormError(null);
  }
  if (!open && loadedFor !== null) {
    setLoadedFor(null);
  }

  const set = <K extends keyof CharForm>(key: K, value: CharForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function syncScores(nextBase: Record<AbilityKey, number>, nextRace = form.race) {
    setBaseScores(nextBase);
    const finalScores = applyRacialBonuses(nextBase, nextRace);
    const nextMaxHp = startingMaxHp(form.charClass, finalScores.con);
    const nextAc = startingArmorClass(form.charClass, finalScores.dex, finalScores.con, finalScores.wis);
    setForm((f) => ({
      ...f,
      ...finalScores,
      ...(editing ? {} : { hp: nextMaxHp, maxHp: nextMaxHp, ac: nextAc, level: 1, xp: 0 }),
    }));
  }

  function chooseMethod(method: ScoreMethod) {
    setScoreMethod(method);
    if (method === "standard" || method === "pointBuy") {
      syncScores({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    } else if (method === "roll") {
      syncScores(assignScoresByClass(form.charClass, rollAbilitySet()));
    }
  }

  function changeClass(nextClass: string) {
    set("charClass", nextClass);
    if (!editing && scoreMethod !== "manual") {
      const nextBase = scoreMethod === "roll"
        ? assignScoresByClass(nextClass, rollAbilitySet())
        : assignScoresByClass(nextClass, [...STANDARD_ARRAY]);
      setBaseScores(nextBase);
      const finalScores = applyRacialBonuses(nextBase, form.race);
      const nextMaxHp = startingMaxHp(nextClass, finalScores.con);
      setForm((f) => ({ ...f, charClass: nextClass, ...finalScores, hp: nextMaxHp, maxHp: nextMaxHp, ac: startingArmorClass(nextClass, finalScores.dex, finalScores.con, finalScores.wis), level: 1, xp: 0 }));
    }
  }

  function changeRace(nextRace: string) {
    set("race", nextRace);
    if (!editing && scoreMethod !== "manual") {
      const finalScores = applyRacialBonuses(baseScores, nextRace);
      const nextMaxHp = startingMaxHp(form.charClass, finalScores.con);
      setForm((f) => ({ ...f, race: nextRace, ...finalScores, hp: nextMaxHp, maxHp: nextMaxHp, ac: startingArmorClass(form.charClass, finalScores.dex, finalScores.con, finalScores.wis), level: 1, xp: 0 }));
    }
  }

  function changeBaseScore(key: AbilityKey, value: number) {
    const next = { ...baseScores, [key]: value };
    if (scoreMethod === "pointBuy" && pointBuyCost(next) > POINT_BUY_BUDGET) {
      push({ title: "Budget point buy superato", body: `Massimo ${POINT_BUY_BUDGET} punti.`, tone: "arcane" });
      return;
    }
    syncScores(next);
  }

  const buyCost = pointBuyCost(baseScores);
  const pendingLevel = levelFromXp(form.xp);
  const canAscend = pendingLevel > form.level;
  const xpCur = XP_TABLE[form.level - 1] ?? 0;
  const xpNext = form.level >= 20 ? null : XP_TABLE[form.level] ?? null;

  function ascend() {
    const die = HIT_DICE[form.charClass] ?? 8;
    const gain = (Math.floor(die / 2) + 1 + abilityMod(form.con)) * (pendingLevel - form.level);
    setForm((f) => ({
      ...f,
      level: pendingLevel,
      maxHp: f.maxHp + gain,
      hp: f.hp + gain,
    }));
    push({
      title: `Ascensione al Livello ${pendingLevel}!`,
      body: `+${gain} punti ferita massimi guadagnati.`,
      tone: "gold",
    });
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError("Un eroe ha bisogno di un nome prima che l'inchiostro si asciughi.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = editing ? form : { ...form, baseScores, scoreMethod };
      const row = editing
        ? await api.patch<Character>(`/api/characters/${editing.id}`, payload)
        : await api.post<Character>("/api/characters", payload);
      onSaved(row, !editing);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Impossibile salvare la scheda.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={editing ? `Modifica — ${editing.name}` : "Forgia un nuovo eroe"}
      subtitle={editing ? "Riscrivi la leggenda, riga dopo riga." : "Ogni grande saga ha inizio con sei numeri e un nome."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Scarta
          </Button>
          <Button onClick={save} loading={saving}>
            {editing ? "Inscrivi modifiche" : "Forgia eroe"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {formError && (
          <div className="rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-2.5 text-[14px] font-semibold text-blood-300">
            {formError}
          </div>
        )}

        {/* Anteprima dal vivo del ritratto */}
        <div className="flex items-center gap-4 rounded-lg border border-line-soft bg-ink-900/60 p-4">
          <CharacterAvatar
            character={{
              name: form.name || "Nuovo Eroe",
              race: form.race,
              charClass: form.charClass,
              alignment: form.alignment,
              background: form.background,
              accent: form.accent,
            }}
            size={112}
          />
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.14em] text-gold-500 uppercase">
              Ritratto
            </p>
            <p className="font-display truncate text-[15px] font-bold text-parch-100">
              {form.name || "Nuovo Eroe"}
            </p>
            <p className="mt-0.5 text-[12.5px] text-parch-500">
              {form.race} · {form.charClass}
            </p>
            <p className="mt-1 text-[11.5px] leading-snug text-parch-500">
              Il ritratto si adatta a razza, classe, allineamento e colore del sigillo.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome" className="sm:col-span-2">
            <Input
              placeholder="es. Seraphine Dawnwhisper"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Razza">
            <Select value={form.race} onChange={(e) => changeRace(e.target.value)}>
              {RACES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label="Classe">
            <Select value={form.charClass} onChange={(e) => changeClass(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Background">
            <Select value={form.background} onChange={(e) => set("background", e.target.value)}>
              {BACKGROUNDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </Select>
          </Field>
          <Field label="Allineamento">
            <Select value={form.alignment} onChange={(e) => set("alignment", e.target.value)}>
              {ALIGNMENTS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-line-soft bg-ink-900/60 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-parch-500">Caratteristiche chiave</p>
            <p className="mt-1 text-[13px] font-semibold text-gold-300">
              {(CLASS_PRIMARY[form.charClass] ?? []).map((key) => ABILITIES.find((a) => a.key === key)?.label).join(" · ")}
            </p>
            <p className="mt-0.5 text-[11px] text-parch-500">
              Tiri salvezza: {(CLASS_SAVING_THROWS[form.charClass] ?? []).map((key) => ABILITIES.find((a) => a.key === key)?.short).join(" · ")}
            </p>
          </div>
          <div className="rounded-md border border-line-soft bg-ink-900/60 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-parch-500">Competenze del background</p>
            <p className="mt-1 text-[13px] font-semibold text-arcane-300">
              {BACKGROUND_RULES[form.background]?.skills.join(" · ") ?? "Da definire"}
            </p>
            <p className="mt-0.5 text-[11px] text-parch-500">
              {BACKGROUND_RULES[form.background]?.feature ?? "Scegli un background"}
            </p>
          </div>
        </div>

        <Field label="Colore del Sigillo">
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => set("accent", a.hex)}
                aria-label={`Usa colore ${a.id}`}
                className={cn(
                  "h-8 w-8 cursor-pointer rounded-md border-2 transition-all hover:scale-110",
                  form.accent === a.hex ? "border-parch-100 scale-110" : "border-transparent opacity-70 hover:opacity-100",
                )}
                style={{ backgroundColor: a.hex }}
              />
            ))}
          </div>
        </Field>

        {/* Ability scores — D&D creation methods */}
        {!editing && (
          <div className="rounded-lg border border-gold-600/30 bg-gold-500/5 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-bold tracking-[0.08em] text-gold-300 uppercase">Generazione caratteristiche</p>
                <p className="mt-0.5 text-[12px] text-parch-500">Tutti i nuovi eroi partono dal Livello 1.</p>
              </div>
              <Badge className="border-gold-500/50 bg-gold-500/10 text-gold-300">Livello 1</Badge>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-3">
              {([
                ["standard", "Array standard", "15 · 14 · 13 · 12 · 10 · 8"],
                ["pointBuy", "Point Buy", `${buyCost}/${POINT_BUY_BUDGET} punti`],
                ["roll", "Tira 4d6", "scarta il dado più basso"],
              ] as const).map(([method, label, detail]) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => chooseMethod(method)}
                  className={cn(
                    "cursor-pointer rounded-md border px-2.5 py-2 text-left transition active:scale-[0.98]",
                    scoreMethod === method
                      ? "border-gold-500/60 bg-gold-500/15"
                      : "border-line-soft bg-ink-900/70 hover:border-line",
                  )}
                >
                  <span className={cn("block text-[12.5px] font-bold", scoreMethod === method ? "text-gold-300" : "text-parch-200")}>{label}</span>
                  <span className="mt-0.5 block text-[10.5px] text-parch-500">{detail}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setScoreMethod("manual")}
              className={cn(
                "mt-2 cursor-pointer text-[11px] font-semibold underline decoration-dotted underline-offset-2",
                scoreMethod === "manual" ? "text-arcane-300" : "text-parch-500 hover:text-parch-300",
              )}
            >
              Personalizza manualmente (modalità avanzata)
            </button>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[12px] font-bold tracking-[0.08em] text-parch-400 uppercase">Punteggi di Caratteristica</p>
            {!editing && <span className="text-[11px] text-parch-500">Bonus razziali già applicati</span>}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {ABILITIES.map((ab) => {
              const key = ab.key as AbilityKey;
              const val = form[key];
              const baseVal = baseScores[key];
              const bonus = racialBonus(form.race, key);
              const mod = abilityMod(val);
              const canAdjustBase = !editing && (scoreMethod === "pointBuy" || scoreMethod === "manual");
              return (
                <div key={ab.key} className="rounded-md border border-line-soft bg-ink-900 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-[0.14em] text-parch-500">{ab.short}</span>
                    <span className={cn("font-display text-[13px] font-bold", mod >= 0 ? "text-gold-400" : "text-blood-300")}>
                      {fmtMod(mod)}
                    </span>
                  </div>
                  {editing ? (
                    <Stepper value={val} min={3} max={30} onChange={(v) => set(key, v)} />
                  ) : canAdjustBase ? (
                    <Stepper value={baseVal} min={8} max={15} onChange={(v) => changeBaseScore(key, v)} />
                  ) : (
                    <div className="flex h-10 items-center justify-center rounded-md border border-line-soft bg-ink-850 text-[18px] font-extrabold text-parch-100">
                      {val}
                    </div>
                  )}
                  {!editing && (
                    <p className="mt-1 text-center text-[10px] text-parch-500">
                      base {baseVal}{bonus ? ` · razza +${bonus}` : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Livello + XP: solo le schede esistenti possono avanzare */}
        {editing ? (
          <div className="rounded-md border border-line-soft bg-ink-900 p-3.5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Livello">
                <Stepper value={form.level} min={1} max={20} onChange={(v) => set("level", v)} />
              </Field>
              <Field label="Punti Esperienza" hint={xpNext !== null ? `prossimo a ${xpNext.toLocaleString()}` : "limite massimo"}>
                <Stepper value={form.xp} min={0} max={400000} step={250} onChange={(v) => set("xp", v)} />
              </Field>
            </div>
            {xpNext !== null && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[12px] font-bold text-parch-500">
                  <span>Progresso verso il livello {form.level + 1}</span>
                  <span className="tabular-nums">
                    {(form.xp - xpCur).toLocaleString()} / {(xpNext - xpCur).toLocaleString()} PE
                  </span>
                </div>
                <Bar value={form.xp - xpCur} max={xpNext - xpCur} colorClass="bg-arcane-400" />
              </div>
            )}
            {canAscend && (
              <Button variant="gold" size="sm" className="mt-3 w-full" onClick={ascend}>
                <IconSparkle size={15} /> Sali al Livello {pendingLevel}
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-md border border-gold-600/30 bg-gold-500/5 px-4 py-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-500">Progressione D&D</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-parch-100">Livello 1</p>
            </div>
            <p className="text-right text-[12px] text-parch-400">0 PE<br /><span className="text-parch-500">pronto a iniziare</span></p>
          </div>
        )}

        {/* Vitals: derivate automaticamente alla creazione, modificabili sulla scheda */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="PF Massimi">
            {editing ? <Stepper value={form.maxHp} min={1} max={999} onChange={(v) => set("maxHp", v)} /> : <div className="flex h-10 items-center justify-center rounded-md border border-line bg-ink-900 font-bold text-parch-100">{form.maxHp}</div>}
          </Field>
          <Field label="PF Attuali">
            {editing ? <Stepper value={form.hp} min={0} max={999} onChange={(v) => set("hp", v)} /> : <div className="flex h-10 items-center justify-center rounded-md border border-line bg-ink-900 font-bold text-parch-100">{form.hp}</div>}
          </Field>
          <Field label="Classe Armatura (CA)">
            {editing ? <Stepper value={form.ac} min={1} max={40} onChange={(v) => set("ac", v)} /> : <div className="flex h-10 items-center justify-center rounded-md border border-line bg-ink-900 font-bold text-parch-100">{form.ac}</div>}
          </Field>
        </div>
        {editing && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => set("maxHp", suggestMaxHp(form.charClass, form.con, form.level))}>
              <IconZap size={14} /> Suggerisci PF max per classe
            </Button>
            <Button variant="outline" size="sm" type="button" onClick={() => set("hp", form.maxHp)}>
              <IconHeart size={14} /> Cura completa
            </Button>
          </div>
        )}

        <Field label="Note Personali">
          <Textarea
            placeholder="Legami, difetti, quel fallimento critico che ancora brucia…"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* -------------------------------- Page ---------------------------------- */

export default function CharactersPage() {
  const { push } = useToast();
  const { data: characters, isLoading, mutate } = useSWR<Character[]>("/api/characters");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Character | null>(null);
  const [toDelete, setToDelete] = useState<Character | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sorted = useMemo(() => characters ?? [], [characters]);

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(c: Character) {
    setEditing(c);
    setModalOpen(true);
  }

  async function onSaved(row: Character, isNew: boolean) {
    if (isNew) {
      mutate((prev) => [row, ...(prev ?? [])], false);
      push({ title: `${row.name} si unisce al gruppo`, body: `${row.race} ${row.charClass}, livello ${row.level}.`, tone: "success" });
    } else {
      mutate((prev) => (prev ?? []).map((c) => (c.id === row.id ? row : c)), false);
      push({ title: "Scheda aggiornata", body: row.name, tone: "success" });
    }
    mutate();
  }

  async function toggleFavorite(c: Character) {
    const next = (characters ?? []).map((x) => (x.id === c.id ? { ...x, isFavorite: !x.isFavorite } : x));
    mutate(next as Character[], false);
    try {
      await api.patch(`/api/characters/${c.id}`, { isFavorite: !c.isFavorite });
      mutate();
    } catch {
      mutate();
      push({ title: "Impossibile aggiornare i preferiti", tone: "danger" });
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const snapshot = characters;
    mutate((characters ?? []).filter((c) => c.id !== toDelete.id), false);
    try {
      await api.del(`/api/characters/${toDelete.id}`);
      mutate();
      push({ title: `${toDelete.name} è caduto in battaglia`, body: "Incantesimi ed equipaggiamento tornano nel forziere comune.", tone: "danger" });
      setToDelete(null);
    } catch {
      mutate(snapshot, false);
      push({ title: "Impossibile eliminare l'eroe", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Compagni ed Eroi"
        subtitle="Schede, cicatrici e statistiche per ogni anima della compagnia."
        actions={
          <Button onClick={openNew}>
            <IconPlus size={16} /> Forgia un Eroe
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[300px]" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<IconSword size={26} />}
          title="La locanda è vuota"
          body="Nessuna scheda eroe nel registro. Forgia la tua prima anima avventurosa — assegna i punteggi di caratteristica, razza, classe e forgia un destino."
          action={
            <Button onClick={openNew}>
              <IconPlus size={16} /> Forgia il primo eroe
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((c, i) => {
            const hpPct = c.maxHp > 0 ? c.hp / c.maxHp : 0;
            const xpCur = XP_TABLE[c.level - 1] ?? 0;
            const xpNext = c.level >= 20 ? null : XP_TABLE[c.level] ?? null;
            const canLevel = xpNext !== null && c.xp >= xpNext;
            return (
              <article
                key={c.id}
                style={{ animationDelay: `${i * 50}ms` }}
                className="anim-fade-up rune-card group flex flex-col rounded-lg border border-line-soft bg-ink-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line hover:bg-ink-850"
              >
                <div className="flex items-start gap-3.5">
                  <CharacterAvatar character={c} size={84} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[16.5px] font-extrabold text-parch-100">{c.name}</h3>
                    <p className="truncate text-[13px] text-parch-500">
                      {c.race} · {c.charClass} {c.background ? `· ${c.background}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      onClick={() => toggleFavorite(c)}
                      aria-label={c.isFavorite ? "Remove from favorites" : "Add to favorites"}
                      title={c.isFavorite ? "Unpin" : "Pin to top"}
                      className={cn(
                        "cursor-pointer rounded-md p-1.5 transition-all hover:bg-ink-750 active:scale-90",
                        c.isFavorite ? "text-gold-400" : "text-parch-500/60 hover:text-gold-400",
                      )}
                    >
                      <IconStar size={16} fill={c.isFavorite ? "currentColor" : "none"} />
                    </button>
                    <button
                      onClick={() => openEdit(c)}
                      aria-label="Edit character"
                      className="cursor-pointer rounded-md p-1.5 text-parch-500/60 transition-all hover:bg-ink-750 hover:text-arcane-300 active:scale-90"
                    >
                      <IconPencil size={16} />
                    </button>
                    <button
                      onClick={() => setToDelete(c)}
                      aria-label="Delete character"
                      className="cursor-pointer rounded-md p-1.5 text-parch-500/60 transition-all hover:bg-blood-500/10 hover:text-blood-300 active:scale-90"
                    >
                      <IconTrash size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                  <Badge className="border-gold-600/40 bg-gold-500/10 text-gold-400">Lv {c.level}</Badge>
                  <Badge className="border-line text-parch-400">AC {c.ac}</Badge>
                  <Badge className="border-line text-parch-400">PB {fmtMod(profBonus(c.level))}</Badge>
                  <Badge className="border-line text-parch-400">d{HIT_DICE[c.charClass] ?? 8}</Badge>
                  {canLevel && (
                    <Badge className="anim-glow-gold border-gold-500/60 bg-gold-500/15 text-gold-300">
                      <IconSparkle size={11} /> Level up
                    </Badge>
                  )}
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[12px] font-bold">
                      <span className="flex items-center gap-1 text-parch-500">
                        <IconHeart size={12} className={hpPct > 0.3 ? "text-moss-400" : "text-blood-400"} /> HP
                      </span>
                      <span className={cn("tabular-nums", hpPct > 0.3 ? "text-parch-400" : "text-blood-300")}>
                        {c.hp} / {c.maxHp}
                      </span>
                    </div>
                    <Bar value={c.hp} max={c.maxHp} colorClass={hpColor(hpPct)} />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[12px] font-bold">
                      <span className="text-parch-500">XP</span>
                      <span className="text-parch-400 tabular-nums">
                        {c.xp.toLocaleString()}
                        {xpNext !== null ? ` / ${xpNext.toLocaleString()}` : " · MAX"}
                      </span>
                    </div>
                    <Bar
                      value={xpNext !== null ? c.xp - xpCur : 1}
                      max={xpNext !== null ? xpNext - xpCur : 1}
                      colorClass="bg-arcane-400"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-6 gap-1.5">
                  {ABILITIES.map((ab) => {
                    const mod = abilityMod(c[ab.key as AbilityKey]);
                    return (
                      <div key={ab.key} className="rounded border border-line-soft bg-ink-850/80 px-1 py-1.5 text-center">
                        <p className="text-[9.5px] font-extrabold tracking-wider text-parch-500">{ab.short}</p>
                        <p className={cn("font-display text-[13px] font-bold tabular-nums", mod >= 0 ? "text-gold-400" : "text-blood-300")}>
                          {fmtMod(mod)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => openEdit(c)}
                  className="mt-4 w-full cursor-pointer rounded-md border border-line py-2 text-[13px] font-bold text-parch-400 transition-all hover:border-gold-600/50 hover:text-gold-300"
                >
                  Apri Scheda Completa
                </button>
              </article>
            );
          })}
        </div>
      )}

      <SheetModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSaved={onSaved} />

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Cancellare l'eroe dal registro?"
        body={
          toDelete
            ? `${toDelete.name} verrà rimosso per sempre dalla campagna. Le sue formule e il suo equipaggiamento torneranno nel deposito comune.`
            : ""
        }
        confirmLabel="Rimuovi per sempre"
      />
    </div>
  );
}
