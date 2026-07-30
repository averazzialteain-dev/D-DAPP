"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SafeUser } from "@/db/schema";
import { api } from "@/lib/api";
import { cn, initials } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Logo } from "@/components/logo";
import {
  IconBook,
  IconCompass,
  IconD20,
  IconLogout,
  IconMap,
  IconMenu,
  IconPack,
  IconSword,
  IconUsers,
  IconX,
} from "@/components/icons";

const NAV = [
  {
    group: "Avventura",
    items: [
      { href: "/dashboard", label: "Pianificazione", icon: IconCompass },
      { href: "/adventure", label: "Avventure DM AI", icon: IconD20 },
    ],
  },
  {
    group: "Compagni",
    items: [
      { href: "/characters", label: "Eroi", icon: IconSword },
      { href: "/party", label: "Party & Multigiocatore", icon: IconUsers },
    ],
  },
  {
    group: "Cronaca",
    items: [{ href: "/quests", label: "Registro Quest", icon: IconMap }],
  },
  {
    group: "Arcano & Loot",
    items: [
      { href: "/spellbook", label: "Libro delle Formule", icon: IconBook },
      { href: "/inventory", label: "Inventario del Gruppo", icon: IconPack },
    ],
  },
];

function Brand() {
  return (
    <Link href="/dashboard" className="group flex items-center gap-3 px-1">
      <Logo
        size={40}
        className="transition-transform duration-300 group-hover:scale-105"
        glow
      />
      <span>
        <span className="font-display block text-[17px] leading-tight font-black tracking-wide text-parch-100">
          Emberfall
        </span>
        <span className="block text-[11px] font-semibold tracking-[0.18em] text-gold-500 uppercase">
          Registro di Campagna
        </span>
      </span>
    </Link>
  );
}

function SidebarContent({
  user,
  onNavigate,
}: {
  user: SafeUser;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { push } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await api.post("/api/auth/logout");
    } catch {}
    try {
      localStorage.removeItem("emberfall_token");
      document.cookie = "emberfall_token=; path=/; max-age=0; SameSite=None; Secure";
      document.cookie = "emberfall_token=; path=/; max-age=0; SameSite=Lax";
    } catch {}
    window.location.href = "/login";
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Brand />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => (
          <div key={group.group}>
            <p className="px-3 pb-1.5 text-[10.5px] font-extrabold tracking-[0.24em] text-parch-500/80 uppercase">
              {group.group}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-md px-3 py-2 text-[14.5px] font-semibold transition-all duration-150",
                        active
                          ? "bg-gold-500/10 text-gold-300"
                          : "text-parch-400 hover:bg-ink-800 hover:text-parch-100",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-500 transition-all duration-200",
                          active ? "opacity-100" : "opacity-0 group-hover:opacity-30",
                        )}
                      />
                      <Icon
                        size={18}
                        className={cn(
                          "transition-transform duration-200",
                          !active && "group-hover:scale-110",
                        )}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line-soft p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-arcane-500/40 bg-arcane-500/10 text-[13px] font-extrabold text-arcane-300">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-parch-100">{user.name}</p>
            <p className="truncate text-[12px] text-parch-500">{user.email}</p>
          </div>
          <button
            onClick={logout}
            disabled={loggingOut}
            aria-label="Esci"
            title="Esci e torna al login"
            className="cursor-pointer rounded-md p-2 text-parch-500 transition-colors hover:bg-blood-500/10 hover:text-blood-300 disabled:opacity-50"
          >
            <IconLogout size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  initialUser,
  children,
}: {
  initialUser: SafeUser | null;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<SafeUser | null>(() => {
    if (initialUser) return initialUser;
    try {
      const cached = localStorage.getItem("emberfall_user");
      if (cached) return JSON.parse(cached) as SafeUser;
    } catch {}
    return null;
  });
  const [checkingAuth, setCheckingAuth] = useState(false);

  useEffect(() => {
    if (initialUser) {
      setActiveUser(initialUser);
      try {
        localStorage.setItem("emberfall_user", JSON.stringify(initialUser));
      } catch {}
      return;
    }

    let token: string | null = null;
    try {
      token = localStorage.getItem("emberfall_token");
    } catch {}
    if (!token) {
      try {
        const match = document.cookie.match(/(?:^|;\s*)emberfall_token=([^;]+)/);
        if (match?.[1]) token = decodeURIComponent(match[1]);
      } catch {}
    }

    if (!token) {
      window.location.href = "/login";
      return;
    }

    api
      .get<{ user: SafeUser }>("/api/auth/me")
      .then((res) => {
        if (res?.user) {
          setActiveUser(res.user);
          try {
            localStorage.setItem("emberfall_user", JSON.stringify(res.user));
          } catch {}
        }
      })
      .catch(() => {});
  }, [initialUser]);

  if (checkingAuth || !activeUser) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink-950">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo size={58} glow />
          <p className="font-display text-sm font-bold tracking-wide text-parch-300">
            Verifica della sessione...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line-soft bg-ink-900/90 backdrop-blur lg:block">
        <SidebarContent user={activeUser} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <aside className="anim-scale-in absolute inset-y-0 left-0 w-[280px] border-r border-line bg-ink-900 shadow-2xl">
            <button
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-4 cursor-pointer rounded-md p-1.5 text-parch-500 hover:bg-ink-750 hover:text-parch-100"
            >
              <IconX size={18} />
            </button>
            <SidebarContent user={activeUser} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line-soft bg-ink-950/80 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="cursor-pointer rounded-md p-2 text-parch-400 hover:bg-ink-800 hover:text-parch-100 lg:hidden"
              >
                <IconMenu size={19} />
              </button>
              <p className="text-[13px] font-semibold tracking-[0.18em] text-parch-500 uppercase">
                {new Date().toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
