import Link from "next/link";
import { cn } from "@/lib/utils";

/** Emblem: a single pulse riding a wave line. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" aria-hidden className={cn("h-6 w-10", className)}>
      <path d="M1 15c4 0 4-4 8-4s4 4 8 4 4-11 6-11 3 15 6 15 4-4 6-4 3 1 4 1" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Emblem above a heavy wordmark, centred like the reference's logo. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 text-ink lg:flex-col lg:gap-0.5", className)} aria-label="Ocean Pulse home">
      <LogoMark className="text-teal-600" />
      <span className="font-display text-lg leading-none font-black tracking-tight uppercase [font-variation-settings:'wdth'_110] lg:text-[1.05rem]">Ocean Pulse</span>
    </Link>
  );
}
