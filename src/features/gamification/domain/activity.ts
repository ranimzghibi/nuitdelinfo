export type MissionCategory = "environmental" | "learning" | "community" | "surf_knowledge" | "smart_gear";

/** Events emitted by services (cannot be reported by the browser). */
export const SERVER_EVENTS = ["report.created", "report.confirmed", "session.logged", "campaign.joined", "group.joined"] as const;

/** Low-value events the browser may report (capped by the daily mission limit). */
export const CLIENT_EVENTS = ["gear.viewed", "gear.level_changed", "gear.compared", "dashboard.viewed", "card.read", "safety_card.read"] as const;

export type ActivityEvent = (typeof SERVER_EVENTS)[number] | (typeof CLIENT_EVENTS)[number];

export type MissionDef = {
  code: string;
  category: MissionCategory;
  title: string;
  description: string;
  triggerEvent: ActivityEvent;
  points: number;
  href: string;
};

/** Mirrors the rows shipped in the migration (a test keeps them in sync). */
export const MISSIONS: MissionDef[] = [
  { code: "env_report", category: "environmental", title: "Report an observation", description: "Put a piece of litter, a bad smell or discoloured water on the map.", triggerEvent: "report.created", points: 15, href: "/reports/new" },
  { code: "env_confirm", category: "environmental", title: "Confirm an observation", description: "Saw something another member reported? Confirm it.", triggerEvent: "report.confirmed", points: 10, href: "/reports" },
  { code: "env_session", category: "environmental", title: "Log a surf session", description: "Add your next session — Surfrider details welcome.", triggerEvent: "session.logged", points: 10, href: "/surf/new" },
  { code: "learn_card", category: "learning", title: "Flip a science card", description: "Reveal a Mystery Card with a sourced ocean fact.", triggerEvent: "card.read", points: 5, href: "/quest#cards" },
  { code: "learn_dashboard", category: "learning", title: "Read the pulse of the coast", description: "Open the Explore dashboard and its Ocean Insights.", triggerEvent: "dashboard.viewed", points: 5, href: "/explore" },
  { code: "com_campaign", category: "community", title: "Join a campaign", description: "Sign up for a cleanup, an awareness day or a surf day.", triggerEvent: "campaign.joined", points: 15, href: "/campaigns" },
  { code: "com_group", category: "community", title: "Join a group", description: "Team up with a local group.", triggerEvent: "group.joined", points: 10, href: "/groups" },
  { code: "surf_safety", category: "surf_knowledge", title: "Learn a water-safety tip", description: "Reveal a safety Mystery Card (rip currents, hazards…).", triggerEvent: "safety_card.read", points: 5, href: "/quest#cards" },
  { code: "gear_sheet", category: "smart_gear", title: "Read a Smart Gear sheet", description: "Open an adaptive product sheet.", triggerEvent: "gear.viewed", points: 5, href: "/gear" },
  { code: "gear_level", category: "smart_gear", title: "Change the knowledge level", description: "Switch a product sheet between Beginner and Expert.", triggerEvent: "gear.level_changed", points: 5, href: "/gear" },
  { code: "gear_compare", category: "smart_gear", title: "Compare two products", description: "Use the side-by-side comparison.", triggerEvent: "gear.compared", points: 5, href: "/gear/compare" },
];

export const CATEGORY_LABEL: Record<MissionCategory, string> = {
  environmental: "Environmental Mission",
  learning: "Learning Mission",
  community: "Community Mission",
  surf_knowledge: "Surf Knowledge",
  smart_gear: "Smart Gear Mission",
};
