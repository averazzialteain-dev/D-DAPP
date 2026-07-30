"use client";

import { useFormStatus } from "react-dom";
import { Field, Input, Spinner } from "@/components/ui";
import { IconDiceFive } from "@/components/icons";

const ERRORS: Record<string, string> = {
  missing: "Inserisci email e parola d'ordine.",
  invalid: "Email o parola d'ordine errati.",
};

function SubmitPrimary() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-gold-500 text-sm font-extrabold text-ink-950 shadow-[0_2px_16px_-2px_rgb(208_154_51/0.45)] transition-all duration-150 active:scale-[0.97] hover:bg-gold-400 disabled:opacity-60 disabled:pointer-events-none"
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      {pending ? "Accesso in corso…" : "Entra nella Locanda"}
    </button>
  );
}

function SubmitDemo() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="demo"
      value="1"
      disabled={pending}
      className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-arcane-500/40 bg-arcane-500/10 text-sm font-semibold text-arcane-300 transition-all duration-150 active:scale-[0.97] hover:bg-arcane-500/20 hover:border-arcane-500/60 disabled:opacity-60 disabled:pointer-events-none"
    >
      <IconDiceFive size={17} />
      Gioca con l&apos;avventuriero demo
    </button>
  );
}

export function LoginForm({ errorCode }: { errorCode?: string }) {
  const errorMessage = errorCode ? ERRORS[errorCode] ?? "Accesso fallito." : null;

  return (
    <form method="post" action="/api/auth/login-form" className="space-y-4">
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
      <Field label="Email">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@locanda.com"
          required
        />
      </Field>
      <Field label="Parola d'ordine">
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="········"
          required
        />
      </Field>
      <SubmitPrimary />
      <SubmitDemo />
    </form>
  );
}
