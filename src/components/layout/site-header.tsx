import { MapPinned, Megaphone, Waves } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/display";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

type SiteHeaderProps = {
  /** Session-dependent area; streamed behind Suspense so the shell stays static. */
  userArea: ReactNode;
  /** Over a full-bleed hero: no paper background, the photo shows through. */
  transparent?: boolean;
};

/**
 * The reference's header: emblem and wordmark centred, a tiny tracked nav row
 * under it; the account area sits on the right.
 */
export function SiteHeader({ userArea, transparent = false }: SiteHeaderProps) {
  return (
    <header className={cn("top-0 z-40 w-full", transparent ? "absolute" : "sticky border-b border-line bg-white/90 backdrop-blur-md")}>
      <a href="#main" className="label-caps sr-only bg-ink px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-auto lg:flex-col lg:justify-start lg:gap-2 lg:pt-4 lg:pb-3">
        <Logo />
        <NavLinks />
        <div className="flex items-center gap-1 lg:absolute lg:top-5 lg:right-6">
          <Suspense fallback={<Skeleton className="h-9 w-24" />}>{userArea}</Suspense>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

const SHORTCUTS = [
  { href: "/surf/new", label: "Log a surf session", icon: Waves },
  { href: "/reports/new", label: "Report an observation", icon: Megaphone },
  { href: "/explore", label: "Open the coast map", icon: MapPinned },
] as const;

/** The reference's vertical icon rail, carrying real shortcuts instead of social links. */
export function ShortcutRail() {
  return (
    <nav aria-label="Shortcuts" className="fixed top-1/2 left-5 z-30 hidden -translate-y-1/2 flex-col gap-5 xl:flex">
      {SHORTCUTS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-label={label} title={label} className="group relative grid size-8 place-items-center text-ink transition-colors hover:text-teal-600">
          <Icon className="size-4" aria-hidden />
          <span className="label-caps pointer-events-none absolute left-10 bg-ink px-2 py-1 whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {label}
          </span>
        </Link>
      ))}
      <span className="mx-auto mt-1 h-16 w-px bg-ink/30" aria-hidden />
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-white pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="chapter-word text-5xl text-ink sm:text-7xl">Ocean Pulse</p>
          <p className="label-caps mt-3 text-teal-600">Surf. Connect. Protect.</p>
        </div>
        <div className="max-w-md text-xs leading-relaxed text-muted md:text-right">
          <p>Community observations are visual reports, not scientific water-quality analyses. Points and rewards have no monetary value.</p>
          <p className="mt-3 flex gap-5 md:justify-end">
            <Link href="/credits" className="label-caps text-ink hover:text-teal-600">
              Photo credits
            </Link>
            <Link href="/explore" className="label-caps text-ink hover:text-teal-600">
              Explore
            </Link>
            <Link href="/campaigns" className="label-caps text-ink hover:text-teal-600">
              Campaigns
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
