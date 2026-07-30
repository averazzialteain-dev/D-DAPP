"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { Quest } from "@/db/schema";
import { api } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";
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
import { IconCheck, IconMap, IconPencil, IconPlus, IconSearch, IconSkull, IconTrash } from "@/components/icons";

type Tab = "all" | "active" | "completed" | "failed";

type QuestForm = {
  title: string;
  description: string;
  giver: string;
  reward: string;
  priority: string;
  status: string;
};

const blank: QuestForm = {
  title: "",
  description: "",
  giver: "",
  reward: "",
  priority: "side",
  status: "active",
};

const tabEmpty: Record<Tab, { title: string; body: string }> = {
  all: { title: "La bacheca è vuota", body: "Nessuna impresa registrata. Appunta la prima voce sentita in locanda." },
  active: { title: "Nessun incarico attivo", body: "Il gruppo riposa davanti al fuoco. Trova una nuova impresa per far avanzare la saga." },
  completed: { title: "Nessun trionfo", body: "Le imprese compiute appariranno qui. La gloria attende solo di essere scritta." },
  failed: { title: "Nessun fallimento (sospetto)", body: "Se qualcosa dovesse andare storto, i resti dell'impresa riposeranno qui." },
};

export default function QuestsPage() {
  const { push } = useToast();
  const { data: quests, isLoading, mutate } = useSWR<Quest[]>("/api/quests");
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Quest | null>(null);
  const [form, setForm] = useState<QuestForm>(blank);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Quest | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(() => {
    const list = quests ?? [];
    return {
      all: list.length,
      active: list.filter((q) => q.status === "active").length,
      completed: list.filter((q) => q.status === "completed").length,
      failed: list.filter((q) => q.status === "failed").length,
    };
  }, [quests]);

  const visible = useMemo(() => {
    const list = quests ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((quest) => {
      if (tab !== "all" && quest.status !== tab) return false;
      if (!q) return true;
      return [quest.title, quest.giver, quest.reward, quest.description]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [quests, tab, query]);

  function openNew() {
    setEditing(null);
    setForm(blank);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(qst: Quest) {
    setEditing(qst);
    setForm({
      title: qst.title,
      description: qst.description,
      giver: qst.giver,
      reward: qst.reward,
      priority: qst.priority,
      status: qst.status,
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function save() {
    if (!form.title.trim()) {
      setFormError("Un'impresa ha bisogno di un titolo.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const row = await api.patch<Quest>(`/api/quests/${editing.id}`, form);
        mutate((prev) => (prev ?? []).map((q) => (q.id === row.id ? row : q)), false);
        push({ title: "Impresa riscritta", body: row.title, tone: "success" });
      } else {
        const row = await api.post<Quest>("/api/quests", form);
        mutate((prev) => [row, ...(prev ?? [])], false);
        push({ title: "Nuova impresa appuntata alla bacheca", body: row.title, tone: "success" });
      }
      mutate();
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Impossibile salvare l'impresa.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(qst: Quest) {
    const nextStatus = qst.status === "completed" ? "active" : "completed";
    mutate(
      (quests ?? []).map((q) =>
        q.id === qst.id
          ? { ...q, status: nextStatus, completedAt: nextStatus === "completed" ? new Date().toISOString() : null }
          : q,
      ) as Quest[],
      false,
    );
    try {
      await api.patch(`/api/quests/${qst.id}`, { status: nextStatus });
      mutate();
      push({
        title: nextStatus === "completed" ? "Impresa compiuta — gloria meritata!" : "Impresa riaperta",
        body: qst.title,
        tone: nextStatus === "completed" ? "success" : "arcane",
      });
    } catch {
      mutate();
      push({ title: "Impossibile aggiornare l'impresa", tone: "danger" });
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const snapshot = quests;
    mutate((quests ?? []).filter((q) => q.id !== toDelete.id), false);
    try {
      await api.del(`/api/quests/${toDelete.id}`);
      mutate();
      push({ title: "Impresa strappata dal registro", body: toDelete.title, tone: "danger" });
      setToDelete(null);
    } catch {
      mutate(snapshot, false);
      push({ title: "Impossibile rimuovere l'impresa", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Registro delle Imprese"
        subtitle="Voci della locanda, taglie d'oro e fatiche — tracciate dalle prime voci fino al trionfo."
        actions={
          <Button onClick={openNew}>
            <IconPlus size={16} /> Appunta un'Impresa
          </Button>
        }
      />

      <div className="anim-fade-up mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {([
            { id: "all", label: "Tutte" },
            { id: "active", label: "Attive" },
            { id: "completed", label: "Compiute" },
            { id: "failed", label: "Fallite" },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={cn(
                "cursor-pointer rounded-md border px-3 py-1.5 text-[13px] font-bold transition-all active:scale-95",
                tab === t.id
                  ? "border-gold-600/60 bg-gold-500/15 text-gold-300"
                  : "border-line-soft bg-ink-900/60 text-parch-400 hover:border-line hover:text-parch-200",
              )}
            >
              {t.label} <span className="ml-1 text-[11px] opacity-70">{counts[t.id as Tab]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <IconSearch size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-parch-500" />
          <Input
            placeholder="Cerca nel diario…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[86px]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconMap size={26} />}
          title={tabEmpty[tab].title}
          body={query ? `Nothing matches “${query}”.` : tabEmpty[tab].body}
          action={
            !query && tab !== "completed" && tab !== "failed" ? (
              <Button onClick={openNew}>
                <IconPlus size={16} /> Pin the first quest
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((qst, i) => {
            const done = qst.status === "completed";
            const failed = qst.status === "failed";
            return (
              <li
                key={qst.id}
                style={{ animationDelay: `${i * 40}ms` }}
                className={cn(
                  "anim-fade-up rune-card group flex gap-3.5 rounded-lg border border-line-soft bg-ink-900/70 p-4 transition-all duration-200 hover:border-line hover:bg-ink-850",
                  done && "opacity-75",
                  failed && "opacity-70",
                )}
              >
                <button
                  onClick={() => toggleStatus(qst)}
                  aria-label={done ? "Reopen quest" : "Mark completed"}
                  title={done ? "Reopen quest" : "Mark completed"}
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-all active:scale-90",
                    done
                      ? "border-moss-500/60 bg-moss-500/20 text-moss-300"
                      : "border-line text-transparent hover:border-moss-500/60 hover:bg-moss-500/10 hover:text-moss-300/60",
                  )}
                >
                  {done ? <IconCheck size={14} /> : <IconCheck size={14} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={cn(
                        "text-[15.5px] font-extrabold text-parch-100",
                        done && "line-through decoration-moss-500/60",
                        failed && "line-through decoration-blood-500/60",
                      )}
                    >
                      {qst.title}
                    </h3>
                    <span
                      className={cn(
                        "rounded border px-1.5 py-px text-[10.5px] font-extrabold tracking-wide uppercase",
                        qst.priority === "main"
                          ? "border-ember-500/50 bg-ember-500/10 text-ember-300"
                          : qst.priority === "personal"
                            ? "border-orchid-500/50 bg-orchid-500/10 text-orchid-300"
                            : "border-line text-parch-500",
                      )}
                    >
                      {qst.priority}
                    </span>
                    {failed && (
                      <span className="flex items-center gap-1 rounded border border-blood-500/50 bg-blood-500/10 px-1.5 py-px text-[10.5px] font-extrabold tracking-wide text-blood-300 uppercase">
                        <IconSkull size={11} /> Failed
                      </span>
                    )}
                  </div>
                  {qst.description && (
                    <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-parch-400">{qst.description}</p>
                  )}
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-parch-500">
                    {qst.giver && <span>Assegnata da: <span className="font-semibold text-parch-400">{qst.giver}</span></span>}
                    {qst.reward && <span>Premio: <span className="font-semibold text-gold-400">{qst.reward}</span></span>}
                    <span>{done && qst.completedAt ? `completata ${timeAgo(qst.completedAt)}` : `appuntata ${timeAgo(qst.createdAt)}`}</span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                  <div className="flex gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={() => openEdit(qst)}
                      aria-label="Edit quest"
                      className="cursor-pointer rounded-md p-1.5 text-parch-500 transition-all hover:bg-ink-750 hover:text-arcane-300 active:scale-90"
                    >
                      <IconPencil size={15} />
                    </button>
                    <button
                      onClick={() => setToDelete(qst)}
                      aria-label="Delete quest"
                      className="cursor-pointer rounded-md p-1.5 text-parch-500 transition-all hover:bg-blood-500/10 hover:text-blood-300 active:scale-90"
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Riscrivi Impresa" : "Appunta un'Impresa"}
        subtitle="Esprimi i dettagli proprio come canterebbe un bardo."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Scarta
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? "Inscrivi modifiche" : "Appunta Impresa"}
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
          <Field label="Titolo">
            <Input
              placeholder="es. La Cripta Sommersa di Ashara"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Priorità">
              <Select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                <option value="main">Principale</option>
                <option value="side">Secondaria</option>
                <option value="personal">Personale</option>
              </Select>
            </Field>
            <Field label="Stato">
              <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="active">Attiva</option>
                <option value="completed">Compiuta</option>
                <option value="failed">Fallita</option>
              </Select>
            </Field>
            <Field label="Mandante (Patron)">
              <Input
                placeholder="es. Locandiera Mabel"
                value={form.giver}
                onChange={(e) => setForm((f) => ({ ...f, giver: e.target.value }))}
              />
            </Field>
            <Field label="Ricompensa">
              <Input
                placeholder="es. 250 mo + favore dell'oste"
                value={form.reward}
                onChange={(e) => setForm((f) => ({ ...f, reward: e.target.value }))}
              />
            </Field>
          </div>
          <Field label="Dettagli & Note">
            <Textarea
              placeholder="Obiettivi, mostri noti, pericoli e segreti svelati…"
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
        title="Strappare la pagina?"
        body={toDelete ? `“${toDelete.title}” verrà rimossa per sempre dal diario.` : ""}
        confirmLabel="Strappa Pagina"
      />
    </div>
  );
}
