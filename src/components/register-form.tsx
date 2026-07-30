"use client";

import { useFormStatus } from "react-dom";
import { Field, Input, Spinner } from "@/components/ui";

const ERRORS: Record<string, string> = {
  shortname: "Il nome deve avere almeno 2 caratteri.",
  bademail: "L'indirizzo email non sembra valido.",
  shortpass: "La parola d'ordine deve avere almeno 6 caratteri.",
  nomatch: "Le parole d'ordine non corrispondono.",
  exists: "Un account con questa email è già stato registrato.",
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-gold-500 text-sm font-extrabold text-ink-950 shadow-[0_2px_16px_-2px_rgb(208_154_51/0.45)] transition-all duration-150 active:scale-[0.97] hover:bg-gold-400 disabled:opacity-60 disabled:pointer-events-none"
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      {pending ? "Forgiatura in corso…" : "Inizia la saga"}
    </button>
  );
}

export function RegisterForm({ errorCode }: { errorCode?: string }) {
  const errorMessage = errorCode ? ERRORS[errorCode] ?? "Registrazione fallita." : null;

  return (
    <form method="post" action="/api/auth/register-form" className="space-y-4">
      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-md border border-blood-500/40 bg-blood-500/10 px-3.5 py-3 text-[14px] font-semibold text-blood-300">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          >
            <path d="M12 3 2.5 20h19L12 3Z" />
            <path d="M12 10v4M12 17.2v.3" />
          </svg>
          {errorMessage}
        </div>
      )}
      <Field label="Nome del personaggio" hint="o il tuo reale">
        <Input
          name="name"
          autoComplete="name"
          placeholder="es. Rowan Ashvale"
          required
          minLength={2}
        />
      </Field>
      <Field label="Email">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@locanda.com"
          required
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Parola d'ordine">
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="6+ caratteri"
            required
            minLength={6}
          />
        </Field>
        <Field label="Conferma">
          <Input
            name="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Ripeti"
            required
          />
        </Field>
      </div>
      <SubmitButton />
    </form>
  );
}
