import type { MissionCategory } from "@/features/gamification/domain/activity";

export type CardKind = "science" | "safety" | "gear" | "badge";
export type Card = {
  id: string;
  kind: CardKind;
  category: MissionCategory;
  suit: "♠" | "♥" | "♦" | "♣";
  title: string;
  body: string;
  /** Named source; facts without a source are not allowed in the deck. */
  source: string;
  /** Unlocked by the Community Jackpot (tier index). */
  tier?: number;
};

/**
 * Curated, sourced deck. Figures are only included when the source states them.
 * Gear cards are generated at runtime from the Decathlon data (see server/cards.ts).
 */
export const BASE_DECK: Card[] = [
  { id: "sci-plastic-flow", kind: "science", category: "learning", suit: "♠", title: "A truckload a minute", body: "An estimated 11 million tonnes of plastic entered the ocean in 2016, a flow that could nearly triple by 2040 without action.", source: "Pew Charitable Trusts & SYSTEMIQ, “Breaking the Plastic Wave” (2020)" },
  { id: "sci-microplastics", kind: "science", category: "learning", suit: "♠", title: "What is a microplastic?", body: "Microplastics are plastic pieces smaller than 5 mm. Plastic does not decompose like organic matter: it breaks into ever smaller fragments.", source: "NOAA Marine Debris Program" },
  { id: "sci-butts", kind: "science", category: "environmental", suit: "♣", title: "The smallest, most common litter", body: "Cigarette butts have been among the items most collected during the International Coastal Cleanup for decades.", source: "Ocean Conservancy, International Coastal Cleanup reports" },
  { id: "sci-ghost-nets", kind: "science", category: "environmental", suit: "♣", title: "Ghost nets", body: "Fishing nets make up at least 46% of the mass of plastic in the Great Pacific Garbage Patch.", source: "Lebreton et al., Scientific Reports (2018)" },
  { id: "sci-oxygen", kind: "science", category: "learning", suit: "♠", title: "Every second breath", body: "Scientists estimate that roughly half of the oxygen produced on Earth comes from the ocean, mostly from phytoplankton.", source: "NOAA National Ocean Service" },
  { id: "sci-bathing-season", kind: "science", category: "environmental", suit: "♣", title: "Summer-only monitoring", body: "In the EU, official bathing-water monitoring is required during the bathing season — surfers are in the water all year round.", source: "EU Bathing Water Directive 2006/7/EC; Surfrider Foundation Europe" },
  { id: "sci-surfers-health", kind: "science", category: "surf_knowledge", suit: "♥", title: "Surfers' health", body: "About a third of surfers say they have already had an ear infection, gastroenteritis or skin irritation after a session.", source: "Surfrider Foundation Europe (Nuit de l'Info brief)" },
  { id: "sci-surfrider-origin", kind: "science", category: "community", suit: "♦", title: "Born on a wave", body: "Surfrider Foundation Europe was founded in Biarritz in 1990 by surfers worried about their playground.", source: "Surfrider Foundation Europe (Nuit de l'Info brief)" },
  { id: "sci-sunscreen", kind: "science", category: "surf_knowledge", suit: "♥", title: "Sunscreen and reefs", body: "Hawaii banned the sale of sunscreens containing oxybenzone or octinoxate from 2021 because of concerns for coral reefs.", source: "State of Hawaii, Act 104 (2018)" },
  { id: "safety-rip", kind: "safety", category: "surf_knowledge", suit: "♥", title: "Caught in a rip current?", body: "Don't fight it. Stay calm, float, and swim parallel to the shore to get out of the current — then head back to land.", source: "NOAA / United States Lifesaving Association" },
  { id: "safety-hazard", kind: "safety", category: "environmental", suit: "♥", title: "Hands off unknown waste", body: "Never touch syringes, chemical drums or unknown objects on the beach. Keep people away and alert the authorities.", source: "Ocean Pulse safety framework" },
  { id: "safety-rain", kind: "safety", category: "surf_knowledge", suit: "♥", title: "After heavy rain", body: "Runoff can carry pollutants to the coast after heavy rain. Avoid surfing or swimming near storm-drain outlets.", source: "US EPA, beach advisories guidance" },
  { id: "badge-first-wave", kind: "badge", category: "community", suit: "♦", title: "Badge hint: First Wave", body: "Your first validated contribution unlocks it — a session, a confirmed observation or a verified attendance.", source: "Ocean Pulse rules" },
  { id: "badge-guardian", kind: "badge", category: "community", suit: "♦", title: "Badge hint: Beach Guardian", body: "Three beach cleanups with attendance confirmed by an organizer.", source: "Ocean Pulse rules" },
  { id: "deep-ocean-depth", kind: "science", category: "learning", suit: "♠", title: "Deep Ocean card", body: "Microplastics have been found from surface waters down to the deepest ocean trenches.", source: "UNEP, “From Pollution to Solution” (2021)", tier: 2 },
];

export const SUITS = ["♠", "♥", "♦", "♣"] as const;
