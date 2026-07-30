"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { Character, Spell } from "@/db/schema";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SCHOOLS, SCHOOL_TONES, spellLevelLabel } from "@/lib/dnd";
import { useToast } from "@/components/toast";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { IconBook, IconPencil, IconPlus, IconSearch, IconStar, IconTrash, IconWand } from "@/components/icons";

type SpellForm = {
  name: string;
  level: number;
  school: string;
  characterId: string;
  castingTime: string;
  range: string;
  duration: string;
  components: string;
  description: string;
  isPrepared: boolean;
};

const blank: SpellForm = {
  name: "",
  level: 0,
  school: "Evocation",
  characterId: "",
  castingTime: "1 action",
  range: "Self",
  duration: "Instantaneous",
  components: "V, S",
  description: "",
  isPrepared: false,
};

export default function SpellbookPage() {
  const { push } = useToast();
  const { data: spells, isLoading, mutate } = useSWR<Spell[]>("/api/spells");
  const { data: characters } = useSWR<Character[]>("/api/characters");
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [preparedOnly, setPreparedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Spell | null>(null);
  const [form, setForm] = useState<SpellForm>(blank);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Spell | null>(null);
  const [deleting, setDeleting] = useState(false);

  const charName = useMemo(() => {
    const map = new Map<number, string>();
    (characters ?? []).forEach((c) => map.set(c.id, c.name));
    return map;
  }, [characters]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (spells ?? []).filter((s) => {
      if (levelFilter !== "all" && s.level !== Number(levelFilter)) return false;
      if (schoolFilter !== "all" && s.school !== schoolFilter) return false;
      if (preparedOnly && !s.isPrepared) return false;
      if (q && !`${s.name} ${s.school} ${s.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [spells, query, levelFilter, schoolFilter, preparedOnly]);

  const preparedCount = (spells ?? []).filter((s) => s.isPrepared).length;

  function openNew() {
    setEditing(null);
    setForm(blank);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(s: Spell) {
    setEditing(s);
    setForm({
      name: s.name,
      level: s.level,
      school: s.school,
      characterId: s.characterId ? String(s.characterId) : "",
      castingTime: s.castingTime,
      range: s.range,
      duration: s.duration,
      components: s.components,
      description: s.description,
      isPrepared: s.isPrepared,
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError("Una formula magica richiede un nome.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = { ...form, characterId: form.characterId || null };
      if (editing) {
        const row = await api.patch<Spell>(`/api/spells/${editing.id}`, payload);
        mutate((prev) => (prev ?? []).map((s) => (s.id === row.id ? row : s)), false);
        push({ title: "Formula riscritta", body: row.name, tone: "success" });
      } else {
        const row = await api.post<Spell>("/api/spells", payload);
        mutate((prev) => [row, ...(prev ?? [])], false);
        push({ title: "Formula trascritta nel tomo", body: `${row.name} — ${spellLevelLabel(row.level)} di ${row.school}`, tone: "arcane" });
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Impossibile salvare la formula.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePrepared(s: Spell) {
    mutate(
      (spells ?? []).map((x) => (x.id === s.id ? { ...x, isPrepared: !x.isPrepared } : x)) as Spell[],
      false,
    );
    try {
      await api.patch(`/api/spells/${s.id}`, { isPrepared: !s.isPrepared });
      mutate();
      if (!s.isPrepared) push({ title: "Formula preparata", body: s.name, tone: "arcane" });
    } catch {
      mutate();
      push({ title: "Impossibile aggiornare la formula", tone: "danger" });
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const snapshot = spells;
    mutate((spells ?? []).filter((s) => s.id !== toDelete.id), false);
    try {
      await api.del(`/api/spells/${toDelete.id}`);
      mutate();
      push({ title: "Pagina bruciata dal libro magico", body: toDelete.name, tone: "danger" });
      setToDelete(null);
    } catch {
      mutate(snapshot, false);
      push({ title: "Impossibile rimuovere la formula", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Libro delle Formule"
        subtitle={`${(spells ?? []).length} formule vergate · ${preparedCount} pronte per essere lanciate`}
        actions={
          <Button onClick={openNew}>
            <IconPlus size={16} /> Trascrivi Formula
          </Button>
        }
      />

      <div className="anim-fade-up mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <IconSearch size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-parch-500" />
          <Input placeholder="Cerca tra le pagine…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        <Select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="w-auto min-w-[120px]">
          <option value="all">Qualsiasi livello</option>
          <option value="0">Trucchetti</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
            <option key={l} value={l}>Livello {l}</option>
          ))}
        </Select>
        <Select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)} className="w-auto min-w-[140px]">
          <option value="all">Qualsiasi scuola</option>
          {SCHOOLS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <button
          onClick={() => setPreparedOnly((v) => !v)}
          className={cn(
            "flex h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-[13px] font-bold transition-all active:scale-95",
            preparedOnly
              ? "border-arcane-500/60 bg-arcane-500/15 text-arcane-300"
              : "border-line-soft bg-ink-900/60 text-parch-400 hover:border-line hover:text-parch-200",
          )}
        >
          <IconStar size={14} fill={preparedOnly ? "currentColor" : "none"} />
          Solo preparate
        </button>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[190px]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconBook size={26} />}
          title={spells?.length === 0 ? "Le pagine sono vuote" : "Nessuna formula corrisponde alla ricerca"}
          body={
            spells?.length === 0
              ? "Trascrivi il tuo primo trucchetto o anatema. L'inchiostro fresco ti aspetta."
              : "Allenta i filtri o inserisci altre rune magiche."
          }
          action={
            spells?.length === 0 ? (
              <Button onClick={openNew}>
                <IconWand size={16} /> Trascrivi prima formula
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((s, i) => (
            <article
              key={s.id}
              style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
              className={cn(
                "anim-fade-up rune-card group flex flex-col rounded-lg border border-line-soft bg-ink-900/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line hover:bg-ink-850",
                s.isPrepared && "border-arcane-500/35 shadow-[0_0_24px_-12px_rgb(71_148_132/0.5)]",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-md border text-[15px] font-black",
                    s.level === 0
                      ? "border-line text-parch-300"
                      : "border-arcane-500/50 bg-arcane-500/10 text-arcane-300",
                  )}
                  title={spellLevelLabel(s.level)}
                >
                  {s.level === 0 ? "C" : s.level}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15.5px] font-extrabold text-parch-100">{s.name}</h3>
                  <p className="text-[12.5px] text-parch-500">
                    {spellLevelLabel(s.level)} ·{" "}
                    <span className={cn("rounded border px-1 py-px text-[10.5px] font-bold", SCHOOL_TONES[s.school] ?? "border-line text-parch-400")}>
                      {s.school}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    onClick={() => togglePrepared(s)}
                    aria-label={s.isPrepared ? "Unprepare spell" : "Prepare spell"}
                    title={s.isPrepared ? "Unprepare" : "Prepare for casting"}
                    className={cn(
                      "cursor-pointer rounded-md p-1.5 transition-all hover:bg-ink-750 active:scale-90",
                      s.isPrepared ? "text-arcane-300" : "text-parch-500/60 hover:text-arcane-300",
                    )}
                  >
                    <IconStar size={15} fill={s.isPrepared ? "currentColor" : "none"} />
                  </button>
                  <button
                    onClick={() => openEdit(s)}
                    aria-label="Edit spell"
                    className="cursor-pointer rounded-md p-1.5 text-parch-500/60 transition-all hover:bg-ink-750 hover:text-arcane-300 active:scale-90"
                  >
                    <IconPencil size={15} />
                  </button>
                  <button
                    onClick={() => setToDelete(s)}
                    aria-label="Delete spell"
                    className="cursor-pointer rounded-md p-1.5 text-parch-500/60 transition-all hover:bg-blood-500/10 hover:text-blood-300 active:scale-90"
                  >
                    <IconTrash size={15} />
                  </button>
                </div>
              </div>

              {s.description && (
                <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-parch-400">{s.description}</p>
              )}

              <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11.5px]">
                {[
                  ["Lancio", s.castingTime],
                  ["Gittata", s.range],
                  ["Durata", s.duration],
                ].map(([k, v]) => (
                  <div key={k} className="rounded border border-line-soft bg-ink-850/80 px-2 py-1.5">
                    <p className="text-[9.5px] font-extrabold tracking-wider text-parch-500 uppercase">{k}</p>
                    <p className="truncate font-semibold text-parch-300" title={v}>{v}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between text-[12px] text-parch-500">
                <span className="truncate">
                  {s.characterId && charName.get(s.characterId)
                    ? `Legata a ${charName.get(s.characterId)}`
                    : "Tomo comune"}
                </span>
                <span className="font-semibold tracking-wide text-parch-400">{s.components}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editing ? "Riscrivi Formula" : "Inscrivi una Formula Magica"}
        subtitle="Copia con estrema cura — una runa macchiata esplode in direzioni insolite."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Scarta
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? "Inscrivi modifiche" : "Inscrivi Formula"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <div className="rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-2.5 text-[14px] font-semibold text-blood-300">
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Nome" className="sm:col-span-3">
              <Input
                placeholder="es. Palla di Fuoco"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                autoFocus
              />
            </Field>
            <Field label="Livello">
              <Select value={String(form.level)} onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}>
                <option value="0">Trucchetto (Cantrip)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                  <option key={l} value={l}>Livello {l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Scuola">
              <Select value={form.school} onChange={(e) => setForm((f) => ({ ...f, school: e.target.value }))}>
                {SCHOOLS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <Field label="Legata a">
              <Select value={form.characterId} onChange={(e) => setForm((f) => ({ ...f, characterId: e.target.value }))}>
                <option value="">Tomo comune</option>
                {(characters ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tempo di lancio">
              <Input value={form.castingTime} onChange={(e) => setForm((f) => ({ ...f, castingTime: e.target.value }))} placeholder="1 azione" />
            </Field>
            <Field label="Gittata">
              <Input value={form.range} onChange={(e) => setForm((f) => ({ ...f, range: e.target.value }))} placeholder="45 metri" />
            </Field>
            <Field label="Durata">
              <Input value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} placeholder="Istantanea" />
            </Field>
            <Field label="Componenti" className="sm:col-span-3">
              <Input value={form.components} onChange={(e) => setForm((f) => ({ ...f, components: e.target.value }))} placeholder="V, S, M (una pallina di guano di pipistrello)" />
            </Field>
          </div>
          <Field label="Descrizione ed Effetti">
            <Textarea
              placeholder="Cosa fa la magia, dadi di danno, tiri salvezza richiesti…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </Field>
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, isPrepared: !f.isPrepared }))}
            className={cn(
              "flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border py-2.5 text-[13.5px] font-bold transition-all active:scale-[0.98]",
              form.isPrepared
                ? "border-arcane-500/60 bg-arcane-500/15 text-arcane-300"
                : "border-line-soft bg-ink-900 text-parch-400 hover:border-line hover:text-parch-200",
            )}
          >
            <IconStar size={15} fill={form.isPrepared ? "currentColor" : "none"} />
            {form.isPrepared ? "Formula preparata per il lancio" : "Non preparata"}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Bruciare la pagina?"
        body={toDelete ? `“${toDelete.name}” andrà persa tra le fiamme e la cenere.` : ""}
        confirmLabel="Brucia Formula"
      />
    </div>
  );
}
