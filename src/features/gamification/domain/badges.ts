import type { PointSource } from "./rules";

export type BadgeCode = "first_wave" | "beach_guardian" | "ocean_protector" | "community_hero" | "plastic_fighter";

export type BadgeDefinition = { code: BadgeCode; name: string; description: string; icon: string };

export const BADGES: BadgeDefinition[] = [
  { code: "first_wave", name: "First Wave", description: "Your first validated contribution.", icon: "waves" },
  {
    code: "beach_guardian",
    name: "Beach Guardian",
    description: "Verified attendance at 3 beach cleanups.",
    icon: "shield",
  },
  {
    code: "ocean_protector",
    name: "Ocean Protector",
    description: "5 observations confirmed by the community.",
    icon: "eye",
  },
  {
    code: "community_hero",
    name: "Community Hero",
    description: "Organized a campaign whose impact was verified.",
    icon: "heart-handshake",
  },
  {
    code: "plastic_fighter",
    name: "Plastic Fighter",
    description: "3 validated actions against plastic pollution.",
    icon: "recycle",
  },
];

/** Minimal view of a validated ledger row needed by the rules. */
export type LedgerFact = { source: PointSource; campaignType?: string; tags?: string[] };

const count = (facts: LedgerFact[], predicate: (f: LedgerFact) => boolean) => facts.filter(predicate).length;

/** Pure badge evaluation over validated ledger facts. */
export function earnedBadges(facts: LedgerFact[]): BadgeCode[] {
  const earned: BadgeCode[] = [];
  if (facts.length >= 1) earned.push("first_wave");
  if (count(facts, (f) => f.source === "campaign_attendance" && f.campaignType === "beach_cleanup") >= 3)
    earned.push("beach_guardian");
  if (count(facts, (f) => f.source === "report_submitted") >= 5) earned.push("ocean_protector");
  if (count(facts, (f) => f.source === "campaign_organized") >= 1) earned.push("community_hero");
  if (count(facts, (f) => f.tags?.includes("plastic") ?? false) >= 3) earned.push("plastic_fighter");
  return earned;
}
