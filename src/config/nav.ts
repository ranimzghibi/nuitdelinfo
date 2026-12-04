import type { Route } from "next";

export type NavItem = { href: Route; label: string; icon: NavIcon; mobile?: boolean };
export type NavIcon = "home" | "explore" | "campaigns" | "groups" | "challenges" | "gear" | "quest" | "me";

/** Primary navigation (brief §8 + Ocean Quest, which the CGI brief requires to be discoverable). */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/explore", label: "Explore", icon: "explore", mobile: true },
  { href: "/campaigns", label: "Campaigns", icon: "campaigns", mobile: true },
  { href: "/groups", label: "Groups", icon: "groups" },
  { href: "/challenges", label: "Challenges", icon: "challenges" },
  { href: "/gear", label: "Smart Gear", icon: "gear", mobile: true },
  { href: "/quest", label: "Quest", icon: "quest", mobile: true },
  { href: "/me", label: "My Profile", icon: "me", mobile: true },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
