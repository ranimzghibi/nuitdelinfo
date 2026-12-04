import { Cog, GraduationCap, Leaf, UsersRound, Waves, type LucideIcon } from "lucide-react";
import type { MediaSlot } from "@/config/media";
import { CATEGORY_LABEL, type MissionCategory } from "@/features/gamification/domain/activity";
import { WHEEL_CATEGORIES } from "../domain/wheel";

/** Wheel order = the server's segment index order. */
export const ORDER: MissionCategory[] = WHEEL_CATEGORIES;

export const CATEGORY_COLOR: Record<MissionCategory, string> = {
  environmental: "#2BB5A7",
  learning: "#1B4D72",
  community: "#CE8A2E",
  surf_knowledge: "#087E95",
  smart_gear: "#B5543F",
};

/** Readable on dark water (labels, rings, glows). */
export const CATEGORY_GLOW: Record<MissionCategory, string> = {
  environmental: "#5fe0d2",
  learning: "#8ec3ef",
  community: "#f3c969",
  surf_knowledge: "#7fd3dc",
  smart_gear: "#f59a82",
};

export const CATEGORY_ICON: Record<MissionCategory, LucideIcon> = {
  environmental: Leaf,
  learning: GraduationCap,
  community: UsersRound,
  surf_knowledge: Waves,
  smart_gear: Cog,
};

export const CATEGORY_PHOTO: Record<MissionCategory, MediaSlot> = {
  environmental: "plastic-beach",
  learning: "turtle",
  community: "cleanup-bags",
  surf_knowledge: "surfer-wave",
  smart_gear: "lagoon",
};

export const SHORT_LABEL: Record<MissionCategory, string> = Object.fromEntries(
  ORDER.map((c) => [c, CATEGORY_LABEL[c].replace(" Mission", "")]),
) as Record<MissionCategory, string>;

const DESTINATIONS: Array<[RegExp, string]> = [
  [/^\/reports\/new/, "New observation"],
  [/^\/reports/, "Observations"],
  [/^\/surf/, "Surf log"],
  [/^\/quest#cards/, "Mystery Cards"],
  [/^\/explore/, "Explore"],
  [/^\/campaigns/, "Campaigns"],
  [/^\/groups/, "Groups"],
  [/^\/gear\/compare/, "Gear comparison"],
  [/^\/gear/, "Smart Gear"],
];

/** Human name of the page a mission sends you to. */
export function destinationLabel(href: string): string {
  return DESTINATIONS.find(([re]) => re.test(href))?.[1] ?? href;
}

// Rounded so server (Node) and browser trig agree during hydration.
export const r3 = (n: number) => Math.round(n * 1000) / 1000;
