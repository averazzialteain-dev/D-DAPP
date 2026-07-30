import type { ReactNode } from "react";
import { IconD20, IconFlame, IconMoon } from "@/components/icons";
import { BrandLogo } from "@/components/logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Atmospheric panel */}
      <div className="relative hidden overflow-hidden border-r border-line-soft lg:block">
        <img
          src="/images/tavern.jpg"
          alt="A candlelit tavern table with dice and character sheets"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/45 to-ink-950/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-ink-950/70" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <BrandLogo
            size={56}
            glow
            tagline="Registro di Campagna"
            titleClass="text-xl"
            taglineClass="text-[11px] tracking-[0.24em]"
          />
          <div className="max-w-md">
            <p className="font-display text-[26px] leading-snug font-bold text-parch-100 text-shadow-ember">
              &ldquo;Ogni leggenda ha inizio con un nome vergato in fretta su una scheda spiegazzata.&rdquo;
            </p>
            <div className="mt-5 flex items-center gap-4 text-parch-400">
              <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                <IconFlame size={15} className="text-ember-400" /> Eroi &amp; Schede
              </span>
              <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                <IconMoon size={15} className="text-arcane-400" /> Imprese &amp; Arcano
              </span>
              <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                <IconD20 size={15} className="text-gold-400" /> Dadi con Memoria
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="anim-fade-up w-full max-w-[400px]">
          <BrandLogo
            size={44}
            tagline={null}
            titleClass="text-lg"
            className="mb-8 lg:hidden"
          />
          <h1 className="font-display text-[26px] font-extrabold text-parch-100">{title}</h1>
          <p className="mt-1.5 text-[15px] text-parch-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-6 text-center text-[14px] text-parch-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}
