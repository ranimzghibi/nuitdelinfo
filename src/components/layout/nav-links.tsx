"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { isActive, NAV_ITEMS } from "@/config/nav";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

/*
 * The pathname is URL data: reading it outside <Suspense> would tie the shared
 * App Shell to one URL. Each nav renders its links statically as the fallback
 * and only the active highlight streams in.
 */

function DesktopList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-7">
      {NAV_ITEMS.filter((item) => item.href !== "/").map((item) => {
        const active = pathname !== null && isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "label-caps relative py-1 text-[0.64rem] transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100",
                active ? "text-teal-600 after:scale-x-100" : "text-ink hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveDesktopList() {
  return <DesktopList pathname={usePathname()} />;
}

/** Desktop navigation with an aria-current active state. */
export function NavLinks() {
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <Suspense fallback={<DesktopList pathname={null} />}>
        <ActiveDesktopList />
      </Suspense>
    </nav>
  );
}

function TabList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="mx-auto grid max-w-lg grid-cols-5">
      {NAV_ITEMS.filter((item) => item.mobile).map((item) => {
        const active = pathname !== null && isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold tracking-[0.12em] uppercase", active ? "text-teal-600" : "text-muted")}
            >
              <NavIcon name={item.icon} className="size-5" />
              {item.label === "My Profile" ? "Me" : item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveTabList() {
  return <TabList pathname={usePathname()} />;
}

/** Bottom tab bar for phones (5 most used destinations). */
export function MobileTabBar() {
  return (
    <nav
      aria-label="Quick"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <Suspense fallback={<TabList pathname={null} />}>
        <ActiveTabList />
      </Suspense>
    </nav>
  );
}

export function SheetList({ pathname, onNavigate }: { pathname: string | null; onNavigate: () => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname !== null && isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn("label-caps flex items-center gap-3 border-b border-line px-1 py-4", active ? "text-teal-600" : "text-ink hover:text-teal-600")}
            >
              <NavIcon name={item.icon} className="size-5" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActiveSheetList({ onNavigate }: { onNavigate: () => void }) {
  return <SheetList pathname={usePathname()} onNavigate={onNavigate} />;
}
