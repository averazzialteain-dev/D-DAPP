import { cn } from "@/lib/utils";

/**
 * Marchio Emberfall — drago dorato.
 * L'immagine ha già lo sfondo nero, quindi si fonde con il tema scuro.
 */
export function Logo({
  size = 40,
  className,
  glow = false,
}: {
  size?: number;
  className?: string;
  glow?: boolean;
}) {
  return (
    <img
      src="/images/logo.png"
      alt="Emberfall"
      width={size}
      height={size}
      className={cn(
        "shrink-0 rounded-full object-cover select-none",
        glow && "shadow-[0_0_22px_-6px_rgb(216_189_133/0.65)]",
        className,
      )}
    />
  );
}

/** Marchio + nome, usato in sidebar e schermate di accesso. */
export function BrandLogo({
  size = 40,
  tagline = "Registro di Campagna",
  titleClass,
  taglineClass,
  glow = false,
  className,
}: {
  size?: number;
  tagline?: string | null;
  titleClass?: string;
  taglineClass?: string;
  glow?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <Logo size={size} glow={glow} />
      <span className="min-w-0">
        <span
          className={cn(
            "font-display block leading-tight font-black tracking-wide text-parch-100",
            titleClass ?? "text-[17px]",
          )}
        >
          Emberfall
        </span>
        {tagline && (
          <span
            className={cn(
              "block font-semibold tracking-[0.18em] text-gold-500 uppercase",
              taglineClass ?? "text-[11px]",
            )}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
