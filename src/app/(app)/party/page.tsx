"use client";

import { useState } from "react";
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
  Skeleton,
} from "@/components/ui";
import {
  IconUsers,
  IconPlus,
  IconArrowRight,
  IconSparkle,
  IconShield,
} from "@/components/icons";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type PartyMemberPreview = {
  partyId: number;
  userId: number;
  role: string;
  characterId: number | null;
  userName: string | null;
  charName: string | null;
  charClass: string | null;
  charLevel: number | null;
  charAccent: string | null;
};

type PartyListItem = {
  id: number;
  name: string;
  banner: string;
  motto: string;
  inviteCode: string;
  ownerId: number;
  isOwner: boolean;
  members: PartyMemberPreview[];
};

const BANNERS = ["⚔️", "🛡️", "🐉", "🔥", "🌙", "🗡️", "🏹", "🪄", "👑", "🐺"];

export default function PartyHubPage() {
  const { push } = useToast();
  const { data: parties, isLoading, mutate } = useSWR<PartyListItem[]>("/api/parties");
  const { data: characters } = useSWR<Character[]>("/api/characters");

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // create form
  const [name, setName] = useState("");
  const [banner, setBanner] = useState("⚔️");
  const [motto, setMotto] = useState("");
  const [createCharId, setCreateCharId] = useState("");
  const [creating, setCreating] = useState(false);

  // join form
  const [inviteCode, setInviteCode] = useState("");
  const [joinCharId, setJoinCharId] = useState("");
  const [joining, setJoining] = useState(false);

  const chars = characters ?? [];

  async function createParty() {
    if (!name.trim()) {
      push({ title: "Dai un nome al party", tone: "arcane" });
      return;
    }
    setCreating(true);
    try {
      const party = await api.post<{ id: number }>("/api/parties", {
        name: name.trim(),
        banner,
        motto: motto.trim(),
        characterId: createCharId ? Number(createCharId) : null,
      });
      push({ title: "Party fondato!", body: name.trim(), tone: "gold" });
      mutate();
      setCreateOpen(false);
      setName("");
      setMotto("");
      setBanner("⚔️");
      setCreateCharId("");
      window.location.assign(`/party/${party.id}`);
    } catch (err) {
      push({
        title: "Impossibile creare il party",
        body: err instanceof Error ? err.message : "Errore sconosciuto",
        tone: "danger",
      });
    } finally {
      setCreating(false);
    }
  }

  async function joinParty() {
    if (!inviteCode.trim()) {
      push({ title: "Inserisci un codice d'invito", tone: "arcane" });
      return;
    }
    setJoining(true);
    try {
      const res = await api.post<{ party: { id: number; name: string }; alreadyMember?: boolean }>(
        "/api/parties/join",
        {
          inviteCode: inviteCode.trim().toUpperCase(),
          characterId: joinCharId ? Number(joinCharId) : null,
        },
      );
      push({
        title: res.alreadyMember ? "Sei già in questo party" : "Ti sei unito al party!",
        body: res.party.name,
        tone: "gold",
      });
      mutate();
      setJoinOpen(false);
      setInviteCode("");
      setJoinCharId("");
      window.location.assign(`/party/${res.party.id}`);
    } catch (err) {
      push({
        title: "Impossibile unirsi",
        body: err instanceof Error ? err.message : "Errore sconosciuto",
        tone: "danger",
      });
    } finally {
      setJoining(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Party & Multigiocatore"
        subtitle="Fonda una compagnia, invita altri avventurieri con un codice e affrontate insieme le avventure del DM."
        actions={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setJoinOpen(true)}>
              <IconArrowRight size={16} /> Unisciti
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <IconPlus size={16} /> Fonda party
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-44 rounded-lg" />
          ))}
        </div>
      ) : !parties || parties.length === 0 ? (
        <EmptyState
          icon={<IconUsers size={40} />}
          title="Nessun party, per ora"
          body="Raduna i tuoi compagni! Fonda una nuova compagnia e condividi il codice d'invito, oppure unisciti a un party esistente."
          action={
            <div className="flex gap-2">
              <Button onClick={() => setCreateOpen(true)}>
                <IconPlus size={16} /> Fonda il tuo party
              </Button>
              <Button variant="ghost" onClick={() => setJoinOpen(true)}>
                Ho un codice
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {parties.map((party) => (
            <Link
              key={party.id}
              href={`/party/${party.id}`}
              className="group relative overflow-hidden rounded-lg border border-line bg-ink-900/60 p-5 transition hover:border-gold-600/50 hover:bg-ink-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-ink-800 text-2xl">
                    {party.banner}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-parch-100 group-hover:text-gold-200">
                      {party.name}
                    </h3>
                    {party.motto && (
                      <p className="text-xs italic text-parch-500 line-clamp-1">“{party.motto}”</p>
                    )}
                  </div>
                </div>
                {party.isOwner && (
                  <Badge className="border-gold-600/40 bg-gold-500/10 text-gold-300">
                    <IconSparkle size={11} /> Capo
                  </Badge>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <div className="flex -space-x-2">
                  {party.members.slice(0, 5).map((m) => (
                    <div
                      key={m.userId}
                      title={m.charName ?? m.userName ?? "Avventuriero"}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink-900 text-[11px] font-bold text-ink-950"
                      style={{ backgroundColor: m.charAccent ?? "#d4b483" }}
                    >
                      {(m.charName ?? m.userName ?? "?").charAt(0).toUpperCase()}
                    </div>
                  ))}
                </div>
                <span className="text-sm text-parch-400">
                  {party.members.length}{" "}
                  {party.members.length === 1 ? "avventuriero" : "avventurieri"}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line/50 pt-3">
                <span className="flex items-center gap-1.5 text-xs text-parch-500">
                  <IconShield size={13} /> Codice:{" "}
                  <span className="font-mono font-bold tracking-widest text-gold-400">
                    {party.inviteCode}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-parch-400 group-hover:text-gold-300">
                  Entra <IconArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Fonda un nuovo party"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Annulla
            </Button>
            <Button onClick={createParty} disabled={creating}>
              {creating ? "Creazione…" : "Fonda party"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nome del party">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="es. I Corvi di Mezzanotte"
              maxLength={60}
              className="w-full rounded-md border border-line bg-ink-800 px-3 py-2 text-parch-100 outline-none focus:border-gold-600/60"
            />
          </Field>

          <Field label="Stendardo">
            <div className="flex flex-wrap gap-2">
              {BANNERS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBanner(b)}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-md border text-xl transition",
                    banner === b
                      ? "border-gold-500 bg-gold-500/15"
                      : "border-line bg-ink-800 hover:border-line-bright",
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Motto (opzionale)">
            <input
              value={motto}
              onChange={(e) => setMotto(e.target.value)}
              placeholder="es. Nell'ombra troviamo la luce"
              maxLength={120}
              className="w-full rounded-md border border-line bg-ink-800 px-3 py-2 text-parch-100 outline-none focus:border-gold-600/60"
            />
          </Field>

          <Field label="Il tuo personaggio in questo party">
            <Select value={createCharId} onChange={(e) => setCreateCharId(e.target.value)}>
              <option value="">Scegli più tardi</option>
              {chars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.charClass} liv. {c.level}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      {/* Join modal */}
      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Unisciti a un party"
        footer={
          <>
            <Button variant="ghost" onClick={() => setJoinOpen(false)}>
              Annulla
            </Button>
            <Button onClick={joinParty} disabled={joining}>
              {joining ? "Ingresso…" : "Unisciti"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Codice d'invito">
            <input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="es. K7QX2M"
              maxLength={6}
              className="w-full rounded-md border border-line bg-ink-800 px-3 py-2 text-center font-mono text-lg font-bold tracking-[0.4em] text-gold-300 uppercase outline-none focus:border-gold-600/60"
            />
          </Field>
          <Field label="Con quale personaggio?">
            <Select value={joinCharId} onChange={(e) => setJoinCharId(e.target.value)}>
              <option value="">Scegli più tardi</option>
              {chars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.charClass} liv. {c.level}
                </option>
              ))}
            </Select>
          </Field>
          <p className="text-xs text-parch-500">
            Chiedi il codice a chi ha fondato il party. Ogni codice è unico e non scade.
          </p>
        </div>
      </Modal>
    </div>
  );
}
