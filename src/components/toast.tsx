"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { IconAlert, IconCheck, IconSkull, IconSparkle } from "@/components/icons";

type Tone = "gold" | "success" | "danger" | "arcane";

type Toast = {
  id: number;
  title: string;
  body?: string;
  tone: Tone;
};

type ToastContextValue = {
  push: (t: Omit<Toast, "id">) => void;
};

const ToastContext = createContext<ToastContextValue>({ push: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const toneStyles: Record<Tone, { ring: string; icon: React.ReactNode }> = {
  gold: {
    ring: "border-gold-500/50 text-gold-300",
    icon: <IconSparkle size={16} />,
  },
  success: {
    ring: "border-moss-500/50 text-moss-300",
    icon: <IconCheck size={16} />,
  },
  danger: {
    ring: "border-blood-500/50 text-blood-300",
    icon: <IconSkull size={16} />,
  },
  arcane: {
    ring: "border-arcane-500/50 text-arcane-300",
    icon: <IconAlert size={16} />,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3800);
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => {
          const s = toneStyles[t.tone];
          return (
            <div
              key={t.id}
              className={cn(
                "anim-toast pointer-events-auto flex items-start gap-3 rounded-md border bg-ink-850/95 px-3.5 py-3 shadow-xl shadow-black/40 backdrop-blur",
                s.ring,
              )}
            >
              <span className="mt-0.5 shrink-0">{s.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-parch-100">{t.title}</p>
                {t.body && (
                  <p className="mt-0.5 text-[13px] leading-snug text-parch-400">
                    {t.body}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
