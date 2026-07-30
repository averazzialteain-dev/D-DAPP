"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input } from "@/components/ui";
import { IconAlert } from "@/components/icons";

function saveAuth(token: string, user?: unknown) {
  try {
    localStorage.setItem("emberfall_token", token);
    if (user) localStorage.setItem("emberfall_user", JSON.stringify(user));
  } catch {}
  try {
    document.cookie = `emberfall_token=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=None; Secure`;
  } catch {}
  try {
    document.cookie = `emberfall_token=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {}
}

async function goTo(url: string) {
  await new Promise((r) => setTimeout(r, 50));
  window.location.replace(url);
}

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Le due password non coincidono.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ token?: string; user?: unknown }>("/api/auth/register", { name, email, password });
      if (!res?.token) throw new Error("Il server non ha restituito un token valido.");
      saveAuth(res.token, res.user);
      await goTo("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registrazione non riuscita.");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Forgia la tua firma"
      subtitle="Una nuova pagina immacolata attende le gesta della tua compagnia."
      footer={
        <>
          Hai già giurato fedeltà?{" "}
          <Link href="/login" className="font-bold text-gold-400 underline-offset-4 transition-colors hover:text-gold-300 hover:underline">
            Ritorna al tavolo
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-3 text-[14px] font-semibold text-blood-300">
            <IconAlert size={17} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
        <Field label="Nome del personaggio" hint="o il tuo reale">
          <Input autoComplete="name" placeholder="es. Rowan Ashvale" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        </Field>
        <Field label="Email">
          <Input type="email" autoComplete="email" placeholder="tu@locanda.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Password">
            <Input type="password" autoComplete="new-password" placeholder="6+ caratteri" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </Field>
          <Field label="Conferma">
            <Input type="password" autoComplete="new-password" placeholder="Ripeti" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </Field>
        </div>
        <Button type="submit" loading={loading} className="w-full">
          Inizia la saga
        </Button>
      </form>
    </AuthShell>
  );
}
