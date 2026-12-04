"use client";

import { Clover, Volume2, VolumeX, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { feelingLuckyAction } from "../server/actions";
import { play, setSoundEnabled, soundEnabled } from "./sound";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

/** Casino sounds toggle (off by default, remembered in this browser). */
export function SoundToggle() {
  const on = useSyncExternalStore(subscribe, soundEnabled, () => false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-pressed={on}
      onClick={() => {
        setSoundEnabled(!on);
        listeners.forEach((l) => l());
        if (!on) play("tick");
      }}
    >
      {on ? <Volume2 /> : <VolumeX />} Sounds {on ? "on" : "off"}
    </Button>
  );
}

/** “Feeling lucky”: random discovery mode — a door to a random campaign, observation or product. */
export function FeelingLucky({ variant = "secondary" as "secondary" | "outline" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          play("tick");
          const res = await feelingLuckyAction({});
          if (res.ok) router.push(res.data.href as Parameters<typeof router.push>[0]);
          else toast.error(res.error);
        })
      }
    >
      <Clover /> {pending ? "Shuffling…" : "Feeling lucky"}
    </Button>
  );
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** Easter egg: the Konami code reveals the “Royal Flush of the Seas”. */
export function EasterEgg() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let i = 0;
    const onKey = (e: KeyboardEvent) => {
      if (open && e.key === "Escape") return setOpen(false);
      i = e.key.toLowerCase() === KONAMI[i].toLowerCase() ? i + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (i === KONAMI.length) {
        i = 0;
        setOpen(true);
        play("win");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Royal Flush of the Seas" className="fixed inset-0 z-[60] flex items-center justify-center bg-paper p-6 backdrop-blur-sm">
      <div className="relative max-w-md rounded-sm border border-gold-600/40 bg-white p-8 text-center shadow-glow">
        <button type="button" onClick={() => setOpen(false)} className="absolute top-3 right-3 rounded-full p-2 hover:bg-paper" aria-label="Close">
          <X className="size-5" />
        </button>
        <p className="text-5xl tracking-widest" aria-hidden>
          🐢 🐬 🐙 🦀 🐠
        </p>
        <h2 className="mt-4 font-display text-3xl text-gold-600">Royal Flush of the Seas!</h2>
        <p className="mt-3 text-sm text-muted">
          You found the secret hand. There is no prize money in Ocean Pulse — the real jackpot is a cleaner coast. Go spin the Mission
          Wheel and bring a friend to the next cleanup.
        </p>
      </div>
    </div>
  );
}
