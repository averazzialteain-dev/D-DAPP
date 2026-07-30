"use client";

import {
  useEffect,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import {
  IconChevronDown,
  IconMinus,
  IconPlus,
  IconX,
} from "@/components/icons";

/* ---------------------------------- Spinner --------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-4 w-4 animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------------------------- Button ---------------------------------- */

type ButtonVariant = "gold" | "outline" | "ghost" | "danger" | "arcane";

const buttonVariants: Record<ButtonVariant, string> = {
  gold: "bg-gold-500 text-ink-950 font-extrabold hover:bg-gold-400 shadow-[0_2px_16px_-2px_rgb(208_154_51/0.45)]",
  outline:
    "border border-line text-parch-200 font-semibold hover:border-gold-600/70 hover:text-gold-300 bg-ink-800/40",
  ghost: "text-parch-300 font-semibold hover:text-parch-100 hover:bg-ink-750",
  danger:
    "border border-blood-500/40 bg-blood-500/10 text-blood-300 font-semibold hover:bg-blood-500/20 hover:border-blood-500/60",
  arcane:
    "border border-arcane-500/40 bg-arcane-500/10 text-arcane-300 font-semibold hover:bg-arcane-500/20 hover:border-arcane-500/60",
};

export function Button({
  variant = "gold",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "icon";
  loading?: boolean;
}) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "icon" && "h-9 w-9",
        buttonVariants[variant],
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}

/* ---------------------------------- Inputs ---------------------------------- */

const fieldBase =
  "w-full rounded-md border border-line bg-ink-900 px-3 text-[15px] text-parch-100 placeholder:text-parch-500/70 outline-none transition-all duration-150 focus:border-gold-600/70 focus:ring-2 focus:ring-gold-500/15";

export function Input({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-10", className)} {...rest} />;
}

export function Textarea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "min-h-[88px] py-2.5 leading-relaxed", className)} {...rest} />;
}

export function Select({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(fieldBase, "h-10 cursor-pointer appearance-none pr-9", className)}
        {...rest}
      >
        {children}
      </select>
      <IconChevronDown
        size={15}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-parch-500"
      />
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between text-[12px] font-bold tracking-[0.08em] text-parch-400 uppercase">
        {label}
        {hint && <span className="normal-case tracking-normal text-parch-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

/* ---------------------------------- Stepper --------------------------------- */

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div className={cn("flex h-10 items-stretch overflow-hidden rounded-md border border-line bg-ink-900", className)}>
      <button
        type="button"
        aria-label="Decrease"
        onClick={() => onChange(clamp(value - step))}
        className="w-9 cursor-pointer text-parch-400 transition-colors hover:bg-ink-750 hover:text-gold-300 active:scale-90"
      >
        <IconMinus size={14} className="mx-auto" />
      </button>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(clamp(Number(e.target.value) || min))}
        className="w-full min-w-0 border-x border-line-soft bg-transparent text-center text-[15px] font-bold text-parch-100 outline-none"
      />
      <button
        type="button"
        aria-label="Increase"
        onClick={() => onChange(clamp(value + step))}
        className="w-9 cursor-pointer text-parch-400 transition-colors hover:bg-ink-750 hover:text-gold-300 active:scale-90"
      >
        <IconPlus size={14} className="mx-auto" />
      </button>
    </div>
  );
}

/* ----------------------------------- Badge ---------------------------------- */

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-bold tracking-wide whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------ Bar ----------------------------------- */

export function Bar({
  value,
  max,
  colorClass = "bg-gold-500",
  className,
}: {
  value: number;
  max: number;
  colorClass?: string;
  className?: string;
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-ink-700/80", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-700 ease-out", colorClass)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ----------------------------------- Modal ---------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-ink-950/75 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "anim-scale-in relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg border border-line bg-ink-850 shadow-2xl shadow-black/60 sm:rounded-lg",
          wide ? "sm:max-w-2xl" : "sm:max-w-md",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-parch-100">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-parch-500">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Chiudi finestra"
            className="-mt-1 -mr-1 cursor-pointer rounded-md p-1.5 text-parch-500 transition-colors hover:bg-ink-750 hover:text-parch-100"
          >
            <IconX size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-line-soft bg-ink-900/50 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Elimina",
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Mantieni
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[15px] leading-relaxed text-parch-300">{body}</p>
    </Modal>
  );
}

/* -------------------------------- Empty state ------------------------------- */

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "anim-fade-up flex flex-col items-center rounded-lg border border-dashed border-line bg-ink-900/40 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-600/40 bg-gold-500/10 text-gold-400">
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-parch-100">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-parch-500">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* --------------------------------- Skeleton --------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-ink-750/80", className)} />;
}

/* -------------------------------- Page header ------------------------------- */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="anim-fade-up mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-wide text-parch-100 sm:text-[28px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[15px] text-parch-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
