"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { Character, Item } from "@/db/schema";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ITEM_KINDS, RARITIES, RARITY_BORDER, RARITY_TONES } from "@/lib/dnd";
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
  Stepper,
  Textarea,
} from "@/components/ui";
import {
  IconCoin,
  IconCompass,
  IconFlame,
  IconHeart,
  IconMoon,
  IconPack,
  IconPencil,
  IconPlus,
  IconScroll,
  IconSearch,
  IconShield,
  IconSparkle,
  IconSword,
  IconTrash,
  IconWand,
  IconZap,
} from "@/components/icons";

const KIND_ICONS: Record<string, React.ReactNode> = {
  Weapon: <IconSword size={17} />,
  Armor: <IconShield size={17} />,
  Potion: <IconFlame size={17} />,
  Scroll: <IconScroll size={17} />,
  Trinket: <IconSparkle size={17} />,
  Tool: <IconZap size={17} />,
  Wondrous: <IconMoon size={17} />,
  Provision: <IconHeart size={17} />,
};

const KIND_TONES: Record<string, string> = {
  Weapon: "border-blood-500/40 bg-blood-500/10 text-blood-300",
  Armor: "border-storm-500/40 bg-storm-500/10 text-storm-300",
  Potion: "border-moss-500/40 bg-moss-500/10 text-moss-300",
  Scroll: "border-gold-600/40 bg-gold-500/10 text-gold-300",
  Trinket: "border-orchid-500/40 bg-orchid-500/10 text-orchid-300",
  Tool: "border-ember-500/40 bg-ember-500/10 text-ember-300",
  Wondrous: "border-arcane-500/40 bg-arcane-500/10 text-arcane-300",
  Provision: "border-line bg-ink-800 text-parch-300",
};

type ItemForm = {
  name: string;
  kind: string;
  rarity: string;
  characterId: string;
  quantity: number;
  weight: string;
  valueGp: number;
  description: string;
  isEquipped: boolean;
};

const blank: ItemForm = {
  name: "",
  kind: "Trinket",
  rarity: "Common",
  characterId: "",
  quantity: 1,
  weight: "0",
  valueGp: 0,
  description: "",
  isEquipped: false,
};

export default function InventoryPage() {
  const { push } = useToast();
  const { data: items, isLoading, mutate } = useSWR<Item[]>("/api/items");
  const { data: characters } = useSWR<Character[]>("/api/characters");
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [rarityFilter, setRarityFilter] = useState("all");
  const [charFilter, setCharFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<ItemForm>(blank);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState(false);

  const charName = useMemo(() => {
    const map = new Map<number, string>();
    (characters ?? []).forEach((c) => map.set(c.id, c.name));
    return map;
  }, [characters]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((it) => {
      if (kindFilter !== "all" && it.kind !== kindFilter) return false;
      if (rarityFilter !== "all" && it.rarity !== rarityFilter) return false;
      if (charFilter === "unbound" && it.characterId !== null) return false;
      if (charFilter !== "all" && charFilter !== "unbound" && it.characterId !== Number(charFilter)) return false;
      if (q && !`${it.name} ${it.kind} ${it.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, kindFilter, rarityFilter, charFilter]);

  const totals = useMemo(() => {
    const list = items ?? [];
    return {
      count: list.reduce((s, i) => s + i.quantity, 0),
      weight: list.reduce((s, i) => s + i.weight * i.quantity, 0),
      value: list.reduce((s, i) => s + i.valueGp * i.quantity, 0),
    };
  }, [items]);

  function openNew() {
    setEditing(null);
    setForm(blank);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(it: Item) {
    setEditing(it);
    setForm({
      name: it.name,
      kind: it.kind,
      rarity: it.rarity,
      characterId: it.characterId ? String(it.characterId) : "",
      quantity: it.quantity,
      weight: String(it.weight),
      valueGp: it.valueGp,
      description: it.description,
      isEquipped: it.isEquipped,
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError("Un oggetto richiede un nome.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        ...form,
        characterId: form.characterId || null,
        weight: Number(form.weight) || 0,
      };
      if (editing) {
        const row = await api.patch<Item>(`/api/items/${editing.id}`, payload);
        mutate((prev) => (prev ?? []).map((x) => (x.id === row.id ? row : x)), false);
        push({ title: "Oggetto modificato", body: row.name, tone: "success" });
      } else {
        const row = await api.post<Item>("/api/items", payload);
        mutate((prev) => [row, ...(prev ?? [])], false);
        push({ title: "Bottino stivato", body: `${row.name} (${row.rarity})`, tone: "gold" });
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Impossibile salvare l'oggetto.");
    } finally {
      setSaving(false);
    }
  }

  async function bumpQuantity(it: Item, delta: number) {
    const nextQty = Math.max(0, it.quantity + delta);
    mutate(
      (items ?? []).map((x) => (x.id === it.id ? { ...x, quantity: nextQty } : x)) as Item[],
      false,
    );
    try {
      await api.patch(`/api/items/${it.id}`, { quantity: nextQty });
      mutate();
    } catch {
      mutate();
      push({ title: "Impossibile aggiornare la quantità", tone: "danger" });
    }
  }

  async function toggleEquipped(it: Item) {
    mutate(
      (items ?? []).map((x) => (x.id === it.id ? { ...x, isEquipped: !x.isEquipped } : x)) as Item[],
      false,
    );
    try {
      await api.patch(`/api/items/${it.id}`, { isEquipped: !it.isEquipped });
      mutate();
      if (!it.isEquipped) push({ title: "Oggeto equipaggiato", body: it.name, tone: "gold" });
    } catch {
      mutate();
      push({ title: "Impossibile aggiornare l'oggetto", tone: "danger" });
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const snapshot = items;
    mutate((items ?? []).filter((x) => x.id !== toDelete.id), false);
    try {
      await api.del(`/api/items/${toDelete.id}`);
      mutate();
      push({ title: "Oggetto gettato", body: toDelete.name, tone: "danger" });
      setToDelete(null);
    } catch {
      mutate(snapshot, false);
      push({ title: "Impossibile rimuovere l'oggetto", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Inventario del Gruppo"
        subtitle="Il forziere comune — ogni moneta d'oro, corda e curiosità maledetta."
        actions={
          <Button onClick={openNew}>
            <IconPlus size={16} /> Aggiungi Bottino
          </Button>
        }
      />

      {/* Vault summary */}
      <div className="anim-fade-up mb-5 grid grid-cols-3 gap-3">
        {[
          { icon: <IconPack size={18} />, label: "Oggetti Totali", value: totals.count.toLocaleString(), tone: "text-gold-400 border-gold-600/40 bg-gold-500/10" },
          { icon: <IconShield size={18} />, label: "Peso complessivo", value: `${totals.weight.toLocaleString(undefined, { maximumFractionDigits: 1 })} libbre`, tone: "text-storm-300 border-storm-500/40 bg-storm-500/10" },
          { icon: <IconCoin size={18} />, label: "Valore Stimato", value: `${totals.value.toLocaleString()} mo`, tone: "text-ember-300 border-ember-500/40 bg-ember-500/10" },
        ].map((s, i) => (
          <div
            key={s.label}
            style={{ animationDelay: `${i * 60}ms` }}
            className="anim-fade-up flex items-center gap-3 rounded-lg border border-line-soft bg-ink-900/70 p-3.5 sm:p-4"
          >
            <span className={cn("hidden h-10 w-10 shrink-0 items-center justify-center rounded-md border sm:flex", s.tone)}>
              {s.icon}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[17px] leading-tight font-extrabold text-parch-100 sm:text-[20px]">
                {s.value}
              </span>
              <span className="block text-[11px] font-bold tracking-[0.12em] text-parch-500 uppercase">{s.label}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="anim-fade-up mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[190px] flex-1 sm:max-w-xs">
          <IconSearch size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-parch-500" />
          <Input placeholder="Cerca nel forziere…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        <Select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="w-auto min-w-[120px]">
          <option value="all">Qualsiasi tipologia</option>
          {ITEM_KINDS.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </Select>
        <Select value={rarityFilter} onChange={(e) => setRarityFilter(e.target.value)} className="w-auto min-w-[130px]">
          <option value="all">Qualsiasi rarità</option>
          {RARITIES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
        <Select value={charFilter} onChange={(e) => setCharFilter(e.target.value)} className="w-auto min-w-[150px]">
          <option value="all">Equipaggiato da chiunque</option>
          <option value="unbound">Deposito comune</option>
          {(characters ?? []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[76px]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconPack size={26} />}
          title={items?.length === 0 ? "Il forziere è vuoto" : "Nessun bottino corrisponde ai filtri"}
          body={
            items?.length === 0
              ? "Nemmeno una moneta di rame registrata. Metti al sicuro il primo tesoro del gruppo prima che il ladro se lo metta in tasca."
              : "Prova con un'altra ricerca o allenta i filtri sul forziere."
          }
          action={
            items?.length === 0 ? (
              <Button onClick={openNew}>
                <IconPlus size={16} /> Aggiungi primo bottino
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {visible.map((it, i) => (
            <li
              key={it.id}
              style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}
              className={cn(
                "anim-fade-up rune-card group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line-soft bg-ink-900/70 px-4 py-3 transition-all duration-200 hover:border-line hover:bg-ink-850 sm:flex-nowrap",
                RARITY_BORDER[it.rarity] ?? "border-line-soft",
              )}
            >
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-md border", KIND_TONES[it.kind] ?? KIND_TONES.Provision)}>
                {KIND_ICONS[it.kind] ?? <IconCompass size={17} />}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className={cn("text-[15px] font-extrabold", RARITY_TONES[it.rarity] ?? "text-parch-100")}>
                    {it.name}
                  </h3>
                  <span className="rounded border border-line px-1.5 py-px text-[10.5px] font-extrabold tracking-wide text-parch-500 uppercase">
                    {it.kind}
                  </span>
                  <span className={cn("text-[11px] font-bold tracking-wide uppercase", RARITY_TONES[it.rarity])}>
                    {it.rarity}
                  </span>
                  {it.isEquipped && (
                    <span className="rounded border border-gold-600/50 bg-gold-500/15 px-1.5 py-px text-[10.5px] font-extrabold tracking-wide text-gold-300 uppercase">
                      Equipped
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[12.5px] text-parch-500">
                  {it.characterId && charName.get(it.characterId) ? `Carried by ${charName.get(it.characterId)}` : "In the shared vault"}
                  {it.description ? ` — ${it.description}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <div className="hidden text-right md:block">
                  <p className="text-[13px] font-bold text-parch-300 tabular-nums">{it.weight} libbre</p>
                  <p className="text-[11px] text-parch-500">l'uno</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="flex items-center justify-end gap-1 text-[13px] font-bold text-gold-400 tabular-nums">
                    <IconCoin size={12} /> {(it.valueGp * it.quantity).toLocaleString()} mo
                  </p>
                  <p className="text-[11px] text-parch-500">{it.valueGp.toLocaleString()} mo l'uno</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => bumpQuantity(it, -1)}
                    aria-label="Decrease quantity"
                    className="h-7 w-7 cursor-pointer rounded border border-line-soft text-parch-400 transition-all hover:border-line hover:text-gold-300 active:scale-90"
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-[14px] font-extrabold text-parch-100 tabular-nums">
                    {it.quantity}
                  </span>
                  <button
                    onClick={() => bumpQuantity(it, 1)}
                    aria-label="Increase quantity"
                    className="h-7 w-7 cursor-pointer rounded border border-line-soft text-parch-400 transition-all hover:border-line hover:text-gold-300 active:scale-90"
                  >
                    +
                  </button>
                </div>
                <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                  {["Weapon", "Armor", "Wondrous"].includes(it.kind) && (
                    <button
                      onClick={() => toggleEquipped(it)}
                      title={it.isEquipped ? "Unequip" : "Equip"}
                      className={cn(
                        "cursor-pointer rounded-md p-1.5 transition-all hover:bg-ink-750 active:scale-90",
                        it.isEquipped ? "text-gold-400" : "text-parch-500 hover:text-gold-400",
                      )}
                    >
                      <IconWand size={15} />
                    </button>
                  )}
                  <button
                    onClick={() => openEdit(it)}
                    aria-label="Edit item"
                    className="cursor-pointer rounded-md p-1.5 text-parch-500 transition-all hover:bg-ink-750 hover:text-arcane-300 active:scale-90"
                  >
                    <IconPencil size={15} />
                  </button>
                  <button
                    onClick={() => setToDelete(it)}
                    aria-label="Delete item"
                    className="cursor-pointer rounded-md p-1.5 text-parch-500 transition-all hover:bg-blood-500/10 hover:text-blood-300 active:scale-90"
                  >
                    <IconTrash size={15} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wide
        title={editing ? "Rivaluta Oggetto" : "Aggiungi Bottino"}
        subtitle="Assegna un nome, un peso e un valore stimato — il registro della tesoreria tiene traccia di tutto."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Scarta
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? "Inscrivi modifiche" : "Aggiungi Bottino"}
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
          <Field label="Nome">
            <Input
              placeholder="es. Spada Lunga della Corte dei Carboni"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Tipologia">
              <Select value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}>
                {ITEM_KINDS.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </Select>
            </Field>
            <Field label="Rarità">
              <Select value={form.rarity} onChange={(e) => setForm((f) => ({ ...f, rarity: e.target.value }))}>
                {RARITIES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <Field label="Custodito da">
              <Select value={form.characterId} onChange={(e) => setForm((f) => ({ ...f, characterId: e.target.value }))}>
                <option value="">Deposito comune</option>
                {(characters ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Quantità">
              <Stepper value={form.quantity} min={0} max={9999} onChange={(v) => setForm((f) => ({ ...f, quantity: v }))} />
            </Field>
            <Field label="Peso (libbre, cad.)">
              <Input
                type="number"
                min={0}
                step={0.1}
                value={form.weight}
                onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
              />
            </Field>
            <Field label="Valore (mo, cad.)">
              <Stepper value={form.valueGp} min={0} max={999999} step={5} onChange={(v) => setForm((f) => ({ ...f, valueGp: v }))} />
            </Field>
          </div>
          <Field label="Descrizione e Proprietà">
            <Textarea
              placeholder="Sintonizzazione richiesta, cariche magiche, maledizioni, storia dell'oggetto…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Gettarlo nelle fiamme?"
        body={toDelete ? `“${toDelete.name}” (tutte le ${toDelete.quantity} unità) andrà perso per sempre.` : ""}
        confirmLabel="Getta"
      />
    </div>
  );
}
