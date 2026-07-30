"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import type { Character } from "@/db/schema";
import { api } from "@/lib/api";
import {
  Button,
  Badge,
  Select,
  ConfirmDialog,
  Skeleton,
} from "@/components/ui";
import {
  IconUsers,
  IconArrowRight,
  IconSparkle,
  IconShield,
  IconD20,
  IconHeart,
  IconLogout,
  IconCheck,
  IconSword,
} from "@/components/icons";
import { useToast } from "@/components/toast";
import { PartyAdventure } from "@/components/party-adventure";
import { CharacterAvatar } from "@/components/character-avatar";
import { cn, timeAgo } from "@/lib/utils";

type Member = {
  id: number;
  userId: number;
  role: string;
  joinedAt: string;
  characterId: number | null;
  userName: string | null;
  charName: string | null;
  charRace: string | null;
  charClass: string | null;
  charLevel: number | null;
  charAccent: string | null;
  charHp: number | null;
  charMaxHp: number | null;
};

type PartyDetail = {
  party: {
    id: number;
    name: string;
    banner: string;
    motto: string;
    inviteCode: string;
    ownerId: number;
  };
  isOwner: boolean;
  myUserId: number;
  myCharacterId: number | null;
  members: Member[];
};

type FeedMessage = {
  id: number;
  userId: number;
  kind: string;
  content: string;
  createdAt: string;
  userName: string | null;
  charName: string | null;
  charAccent: string | null;
};

export default function PartyRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const partyId = Number(id);
  const router = useRouter();
  const { push } = useToast();

  const { data, isLoading, mutate } = useSWR<PartyDetail>(`/api/parties/${partyId}`);
  const { data: characters } = useSWR<Character[]>("/api/characters");

  // Live feed (chat + rolls), polled every 3s
  const { data: feed, mutate: mutateFeed } = useSWR<FeedMessage[]>(
    `/api/parties/${partyId}/messages`,
    { refreshInterval: 3000 },
  );

  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const feedEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [feed?.length]);

  async function selectCharacter(characterId: string) {
    try {
      await api.patch(`/api/parties/${partyId}`, {
        characterId: characterId ? Number(characterId) : null,
      });
      mutate();
      const c = (characters ?? []).find((x) => String(x.id) === characterId);
      if (c) {
        await sendSystem(`si presenta come ${c.name}, ${c.charClass} di livello ${c.level}.`);
      }
    } catch {
      push({ title: "Impossibile aggiornare il personaggio", tone: "danger" });
    }
  }

  async function sendChat() {
    const content = chatInput.trim();
    if (!content) return;
    setSending(true);
    setChatInput("");
    try {
      await api.post(`/api/parties/${partyId}/messages`, { content, kind: "chat" });
      mutateFeed();
    } catch {
      push({ title: "Messaggio non inviato", tone: "danger" });
      setChatInput(content);
    } finally {
      setSending(false);
    }
  }

  async function sendSystem(content: string) {
    try {
      await api.post(`/api/parties/${partyId}/messages`, { content, kind: "system" });
      mutateFeed();
    } catch {
      /* silent */
    }
  }

  async function rollShared(sides: number) {
    const result = Math.floor(Math.random() * sides) + 1;
    const label =
      sides === 20 && result === 20
        ? " — CRITICO! 🎉"
        : sides === 20 && result === 1
          ? " — fallimento critico… 💀"
          : "";
    try {
      await api.post(`/api/parties/${partyId}/messages`, {
        content: `tira 1d${sides} → **${result}**${label}`,
        kind: "roll",
      });
      mutateFeed();
    } catch {
      push({ title: "Tiro non registrato", tone: "danger" });
    }
  }

  async function copyCode() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.party.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      push({ title: "Copia non riuscita", body: data.party.inviteCode, tone: "arcane" });
    }
  }

  async function confirmLeave() {
    try {
      const res = await api.del<{ disbanded?: boolean; left?: boolean }>(
        `/api/parties/${partyId}`,
      );
      push({
        title: res.disbanded ? "Party sciolto" : "Hai lasciato il party",
        tone: "success",
      });
      router.push("/party");
    } catch {
      push({ title: "Operazione non riuscita", tone: "danger" });
    } finally {
      setLeaveOpen(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-lg" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-lg lg:col-span-2" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-lg border border-line bg-ink-900/60 p-8 text-center">
        <p className="text-parch-300">Party non trovato o non accessibile.</p>
        <Button className="mt-4" onClick={() => router.push("/party")}>
          Torna ai party
        </Button>
      </div>
    );
  }

  const { party, isOwner, myUserId, myCharacterId, members } = data;
  const chars = characters ?? [];

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="relative overflow-hidden rounded-lg border border-line bg-gradient-to-br from-ink-900 to-ink-950 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-gold-600/40 bg-ink-800 text-3xl shadow-[0_0_18px_-6px_rgb(208_154_51/0.6)]">
              {party.banner}
            </div>
            <div>
              <h1 className="font-display text-2xl font-black text-parch-100">{party.name}</h1>
              {party.motto && (
                <p className="mt-0.5 text-sm italic text-parch-400">“{party.motto}”</p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <Badge className="border-line text-parch-400">
                  <IconUsers size={11} /> {members.length}{" "}
                  {members.length === 1 ? "membro" : "membri"}
                </Badge>
                {isOwner && (
                  <Badge className="border-gold-600/40 bg-gold-500/10 text-gold-300">
                    <IconSparkle size={11} /> Sei il capo
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={copyCode}
              className="group flex items-center gap-2 rounded-md border border-line bg-ink-800 px-3 py-2 transition hover:border-gold-600/50"
              title="Copia il codice d'invito"
            >
              <IconShield size={14} className="text-gold-400" />
              <span className="font-mono text-lg font-bold tracking-[0.3em] text-gold-300">
                {party.inviteCode}
              </span>
              {copied ? (
                <IconCheck size={15} className="text-moss-400" />
              ) : (
                <span className="text-xs text-parch-500 group-hover:text-parch-300">copia</span>
              )}
            </button>
            <Button variant="ghost" onClick={() => setLeaveOpen(true)}>
              <IconLogout size={15} /> {isOwner ? "Sciogli party" : "Lascia party"}
            </Button>
          </div>
        </div>
      </div>

      {/* Party Adventure — cooperative AI adventure */}
      <PartyAdventure
        partyId={partyId}
        hasCharacter={!!myCharacterId}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Roster */}
        <div className="space-y-4 lg:col-span-2">
          {/* Your character selector */}
          <div className="rounded-lg border border-line bg-ink-900/60 p-4">
            <div className="mb-2 flex items-center gap-2">
              <IconSword className="text-gold-400" size={16} />
              <h2 className="font-display text-sm font-bold uppercase tracking-wide text-parch-300">
                Il tuo eroe in questo party
              </h2>
            </div>
            <Select
              value={myCharacterId ? String(myCharacterId) : ""}
              onChange={(e) => selectCharacter(e.target.value)}
            >
              <option value="">Nessun personaggio selezionato</option>
              {chars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.race} {c.charClass} liv. {c.level}
                </option>
              ))}
            </Select>
          </div>

          {/* Members grid */}
          <div className="rounded-lg border border-line bg-ink-900/60 p-4">
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-parch-300">
              La compagnia
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {members.map((m) => {
                const hasChar = !!m.charName;
                const isMe = m.userId === myUserId;
                const hpPct =
                  m.charHp != null && m.charMaxHp
                    ? Math.max(0, Math.min(100, (m.charHp / m.charMaxHp) * 100))
                    : 0;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "rounded-lg border p-3 transition",
                      isMe ? "border-gold-600/40 bg-gold-500/5" : "border-line bg-ink-800/40",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {m.charName ? (
                        <CharacterAvatar
                          size={60}
                          character={{
                            name: m.charName,
                            race: m.charRace ?? "Umano",
                            charClass: m.charClass ?? "Guerriero",
                            accent: m.charAccent ?? undefined,
                          }}
                        />
                      ) : (
                        <div
                          className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full text-lg font-bold text-ink-950"
                          style={{ backgroundColor: m.charAccent ?? "#4b4643" }}
                        >
                          {(m.userName ?? "?").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-bold text-parch-100">
                            {m.charName ?? m.userName ?? "Avventuriero"}
                          </p>
                          {m.role === "owner" && (
                            <IconSparkle size={12} className="shrink-0 text-gold-400" />
                          )}
                        </div>
                        {hasChar ? (
                          <p className="truncate text-xs text-parch-400">
                            {m.charRace} {m.charClass} · liv. {m.charLevel}
                          </p>
                        ) : (
                          <p className="text-xs italic text-parch-600">
                            {m.userName} · nessun eroe scelto
                          </p>
                        )}
                      </div>
                    </div>
                    {hasChar && m.charMaxHp != null && (
                      <div className="mt-2">
                        <div className="mb-0.5 flex items-center justify-between text-[10px] text-parch-500">
                          <span className="flex items-center gap-1">
                            <IconHeart size={10} className="text-red-400" /> PF
                          </span>
                          <span>
                            {m.charHp}/{m.charMaxHp}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink-950">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-400"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <p className="mt-2 text-[10px] text-parch-600">
                      Entrato {timeAgo(new Date(m.joinedAt))}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shared feed: chat + dice */}
        <div className="flex h-[560px] flex-col rounded-lg border border-line bg-ink-900/60">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <IconUsers size={16} className="text-gold-400" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-parch-300">
              Tavolo del party
            </h2>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
            {!feed || feed.length === 0 ? (
              <p className="mt-8 text-center text-sm text-parch-600">
                Nessun messaggio. Saluta la compagnia o tira un dado!
              </p>
            ) : (
              feed.map((msg) => {
                const mine = msg.userId === myUserId;
                if (msg.kind === "system") {
                  return (
                    <p
                      key={msg.id}
                      className="text-center text-[11px] italic text-parch-600"
                    >
                      {msg.charName ?? msg.userName} {msg.content}
                    </p>
                  );
                }
                if (msg.kind === "roll") {
                  return (
                    <div
                      key={msg.id}
                      className="flex items-center gap-2 rounded-md border border-gold-600/30 bg-gold-500/5 px-3 py-1.5 text-sm"
                    >
                      <IconD20 size={15} className="shrink-0 text-gold-400" />
                      <span className="text-parch-300">
                        <span
                          className="font-bold"
                          style={{ color: msg.charAccent ?? "#d4b483" }}
                        >
                          {msg.charName ?? msg.userName}
                        </span>{" "}
                        <span
                          dangerouslySetInnerHTML={{
                            __html: msg.content.replace(
                              /\*\*(.+?)\*\*/g,
                              '<span class="font-display text-lg font-black text-gold-200">$1</span>',
                            ),
                          }}
                        />
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col", mine ? "items-end" : "items-start")}
                  >
                    <span className="text-[10px] text-parch-600">
                      {msg.charName ?? msg.userName}
                    </span>
                    <div
                      className={cn(
                        "max-w-[85%] rounded-lg px-3 py-1.5 text-sm",
                        mine
                          ? "bg-gold-500/15 text-parch-100"
                          : "bg-ink-800 text-parch-200",
                      )}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>

          {/* Quick dice */}
          <div className="flex flex-wrap gap-1.5 border-t border-line px-3 py-2">
            {[20, 12, 8, 6, 4].map((s) => (
              <button
                key={s}
                onClick={() => rollShared(s)}
                className="flex items-center gap-1 rounded-md border border-line bg-ink-800 px-2 py-1 text-xs font-semibold text-parch-300 transition hover:border-gold-600/50 hover:text-gold-300"
              >
                <IconD20 size={12} /> d{s}
              </button>
            ))}
          </div>

          {/* Chat input */}
          <div className="flex gap-2 border-t border-line p-3">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendChat();
                }
              }}
              placeholder="Scrivi al party…"
              maxLength={500}
              className="flex-1 rounded-md border border-line bg-ink-800 px-3 py-2 text-sm text-parch-100 outline-none focus:border-gold-600/60"
            />
            <Button onClick={sendChat} disabled={sending || !chatInput.trim()}>
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        onConfirm={confirmLeave}
        title={isOwner ? "Sciogliere il party?" : "Lasciare il party?"}
        body={
          isOwner
            ? "Il party verrà sciolto per tutti i membri e la cronologia andrà persa. Questa azione è irreversibile."
            : "Uscirai da questo party. Potrai rientrare in futuro con il codice d'invito."
        }
        confirmLabel={isOwner ? "Sciogli" : "Lascia"}
      />
    </div>
  );
}
