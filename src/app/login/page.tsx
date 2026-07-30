"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input, Modal } from "@/components/ui";
import { IconAlert, IconDiceFive } from "@/components/icons";

function saveAuth(token: string, user?: unknown) {
  try {
    localStorage.setItem("emberfall_token", token);
    if (user) {
      localStorage.setItem("emberfall_user", JSON.stringify(user));
    }
  } catch {}
  try {
    document.cookie = `emberfall_token=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=None; Secure`;
  } catch {}
  try {
    document.cookie = `emberfall_token=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {}
}

async function goTo(url: string) {
  // Attendo un tick per assicurarmi che localStorage/cookie siano stati scritti
  await new Promise((r) => setTimeout(r, 50));
  window.location.replace(url);
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.9 2.5 30.2 0 24 0 14.6 0 6.7 5.4 2.7 13.3l7.9 6.2C12.7 13.3 17.8 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.2-3.2-.5-4.7H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 6.9-10 6.9-17.3z"/>
      <path fill="#FBBC05" d="M10.6 28.5c-1-3-1-6.2 0-9.2L2.7 13.2C-.9 19.5-.9 27.3 2.7 33.6l7.9-5.1z"/>
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.2 1.5-5 2.3-8.4 2.3-6.2 0-11.3-4.2-13.2-9.8l-7.9 6.1C6.7 42.6 14.6 48 24 48z"/>
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Google modal state
  const [googleOpen, setGoogleOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gEmail, setGEmail] = useState("");
  const [gError, setGError] = useState<string | null>(null);
  const [gLoading, setGLoading] = useState(false);

  async function loginEmail(e?: React.FormEvent, creds?: { email: string; password: string }) {
    e?.preventDefault();
    const body = creds ?? { email, password };
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ token?: string; user?: unknown }>("/api/auth/login", body);
      if (!res?.token) {
        throw new Error("Il server non ha restituito un token valido.");
      }
      saveAuth(res.token, res.user);
      await goTo("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Accesso non riuscito.");
      setLoading(false);
    }
  }

  async function loginGoogle() {
    if (!gName.trim() || gName.trim().length < 2) {
      setGError("Inserisci il tuo nome (almeno 2 caratteri).");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(gEmail.trim())) {
      setGError("Inserisci un indirizzo email valido.");
      return;
    }
    setGError(null);
    setGLoading(true);
    try {
      const res = await api.post<{ token?: string; user?: unknown }>("/api/auth/google", {
        name: gName.trim(),
        email: gEmail.trim(),
      });
      if (!res?.token) {
        throw new Error("Il server non ha restituito un token valido.");
      }
      saveAuth(res.token, res.user);
      await goTo("/dashboard");
    } catch (err) {
      setGError(err instanceof Error ? err.message : "Accesso con Google non riuscito.");
      setGLoading(false);
    }
  }

  return (
    <AuthShell
      title="Ritorna al tavolo"
      subtitle="Accendi la candela e riprendi da dove il gruppo si era fermato."
      footer={
        <>
          Nuovo nel regno?{" "}
          <Link
            href="/register"
            className="font-bold text-gold-400 underline-offset-4 transition-colors hover:text-gold-300 hover:underline"
          >
            Forgia una nuova firma
          </Link>
        </>
      }
    >
      <form onSubmit={loginEmail} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-3 text-[14px] font-semibold text-blood-300">
            <IconAlert size={17} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <Field label="Email">
          <Input
            type="email"
            autoComplete="email"
            placeholder="tu@locanda.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>

        <Button type="submit" loading={loading} className="w-full">
          Entra nella Locanda
        </Button>

        {/* Divider */}
        <div className="relative my-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-line" />
          </div>
          <div className="relative flex justify-center text-[11px]">
            <span className="bg-ink-950 px-3 font-semibold tracking-wide text-parch-500 uppercase">
              oppure
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={loading}
          onClick={() => setGoogleOpen(true)}
        >
          <GoogleIcon />
          Accedi con Google
        </Button>

        <Button
          type="button"
          variant="arcane"
          className="w-full"
          disabled={loading}
          onClick={() => {
            setEmail("demo@dnd.com");
            setPassword("dragonfire");
            void loginEmail(undefined, { email: "demo@dnd.com", password: "dragonfire" });
          }}
        >
          <IconDiceFive size={17} />
          Gioca con l'avventuriero demo
        </Button>
      </form>

      {/* Google login modal */}
      <Modal
        open={googleOpen}
        onClose={() => !gLoading && setGoogleOpen(false)}
        title="Accedi con Google"
        subtitle="Inserisci il nome e l'email del tuo account Google per entrare senza password."
        footer={
          <>
            <Button variant="ghost" onClick={() => setGoogleOpen(false)} disabled={gLoading}>
              Annulla
            </Button>
            <Button onClick={loginGoogle} loading={gLoading}>
              <GoogleIcon />
              Accedi
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {gError && (
            <div className="flex items-start gap-2.5 rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-3 text-[14px] font-semibold text-blood-300">
              <IconAlert size={17} className="mt-0.5 shrink-0" />
              {gError}
            </div>
          )}
          <Field label="Nome">
            <Input
              autoComplete="name"
              placeholder="es. Marco Rossi"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Email Google">
            <Input
              type="email"
              autoComplete="email"
              placeholder="tuonome@gmail.com"
              value={gEmail}
              onChange={(e) => setGEmail(e.target.value)}
            />
          </Field>
          <p className="text-[12px] text-parch-500">
            Se è la prima volta, verrà creato automaticamente un account collegato alla tua email Google.
            Nessuna password richiesta per gli accessi futuri.
          </p>
        </div>
      </Modal>
    </AuthShell>
  );
}
