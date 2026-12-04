import { inArray } from "drizzle-orm";
import { confirmReport, createReport, verifyReport } from "@/features/environmental-reports/server/service";
import { reportSchema } from "@/features/environmental-reports/schema";
import { logSession } from "@/features/surf-sessions/server/service";
import { sessionSchema } from "@/features/surf-sessions/schema";
import { environmentalReports, surfSessions } from "../schema";
import type { SeedContext } from "./index";
import { SEED_SPOTS, type SpotKey } from "./spots";

/** Small deterministic PRNG so the demo dataset is identical on every machine. */
function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const REPORTS: Array<{ who: string; spot: SpotKey; category: string; description: string; daysAgo: number; confirmers: string[]; verify?: string }> = [
  { who: "amira", spot: "hammamet", category: "beach_litter", description: "Plastic bottles and caps along the high-tide line, north of the lifeguard tower.", daysAgo: 2, confirmers: ["lina", "youssef"] },
  { who: "youssef", spot: "hammamet", category: "floating_litter", description: "Several plastic bags floating between the swimming area and the reef.", daysAgo: 5, confirmers: ["amira"], verify: "lina" },
  { who: "sami", spot: "sousse", category: "beach_litter", description: "Cigarette butts concentrated around the promenade stairs.", daysAgo: 4, confirmers: ["amira"] },
  { who: "amira", spot: "sousse", category: "polluted_water", description: "Brownish water with foam near the outlet after the rain (visual observation only).", daysAgo: 9, confirmers: ["sami"] },
  { who: "marc", spot: "biarritz", category: "floating_litter", description: "Pieces of fishing net drifting in the line-up after the swell.", daysAgo: 3, confirmers: ["ines"] },
  { who: "ines", spot: "anglet", category: "bad_smell", description: "Sewage-like smell near the river mouth this morning.", daysAgo: 7, confirmers: ["marc"], verify: "marc" },
  { who: "ines", spot: "biarritz", category: "beach_litter", description: "Lots of small plastic fragments mixed with seaweed.", daysAgo: 12, confirmers: [] },
  { who: "lina", spot: "hammamet", category: "other", description: "Abandoned barbecue and glass bottles at the dune access.", daysAgo: 15, confirmers: ["youssef"] },
  { who: "marc", spot: "hossegor", category: "beach_litter", description: "Polystyrene pieces scattered over 100 m after the storm.", daysAgo: 18, confirmers: ["ines"] },
  { who: "sami", spot: "marsa", category: "polluted_water", description: "Oily film visible on the surface near the jetty (visual only).", daysAgo: 21, confirmers: [] },
  { who: "youssef", spot: "kelibia", category: "beach_litter", description: "Fishing line and hooks tangled in the rocks at the south end.", daysAgo: 26, confirmers: ["lina"] },
  { who: "amira", spot: "hammamet", category: "beach_litter", description: "Cigarette butts and snack wrappers around the beach bar.", daysAgo: 30, confirmers: ["youssef"] },
  { who: "marc", spot: "lacanau", category: "floating_litter", description: "Plastic crates floating offshore, drifting south.", daysAgo: 34, confirmers: [] },
  { who: "lina", spot: "tabarka", category: "beach_litter", description: "Plastic bags caught in the rocks below the fort.", daysAgo: 38, confirmers: ["amira"] },
];

const SESSION_SPOTS: Record<string, SpotKey[]> = {
  lina: ["hammamet", "hammamet", "kelibia"],
  youssef: ["hammamet", "sousse"],
  amira: ["hammamet", "sousse"],
  marc: ["biarritz", "anglet", "hossegor", "lacanau"],
  ines: ["biarritz", "anglet"],
  sami: ["sousse", "marsa"],
};

export async function seedObservations({ db, now, userIds: u, spotIds: s }: SeedContext): Promise<void> {
  const rand = prng(42);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const sessionIds: string[] = [];

  for (const [who, spots] of Object.entries(SESSION_SPOTS)) {
    for (let i = 0; i < 5; i++) {
      const daysAgo = 1 + Math.floor(rand() * 40);
      const start = new Date(now.getTime() - daysAgo * 86_400_000);
      start.setUTCHours(6 + Math.floor(rand() * 9), [0, 15, 30, 45][Math.floor(rand() * 4)], 0, 0);
      const end = new Date(start.getTime() + (45 + Math.floor(rand() * 8) * 15) * 60_000);
      const input = sessionSchema.parse({
        spotId: s[pick(spots)],
        startedAt: start,
        endedAt: end,
        waveSize: pick(["small", "medium", "medium", "big"]),
        wind: pick(["offshore", "cross", "onshore", "none"]),
        waterClarity: pick(["clear", "clear", "murky"]),
        peopleEstimate: 3 + Math.floor(rand() * 30),
        activities: ["surf", ...(rand() > 0.5 ? ["swimming"] : []), ...(rand() > 0.8 ? ["fishing"] : [])],
        swimmers: Math.floor(rand() * 25),
        practitioners: 2 + Math.floor(rand() * 20),
        boatsFishing: Math.floor(rand() * 3),
        boatsLeisure: Math.floor(rand() * 4),
        boatsSailing: Math.floor(rand() * 2),
        productsUsed: ["sunscreen", ...(rand() > 0.7 ? ["moisturizer"] : [])],
      });
      sessionIds.push((await logSession(db, u[who], input, end)).id);
    }
  }

  const reportIds: string[] = [];
  for (const r of REPORTS) {
    const observedAt = new Date(now.getTime() - r.daysAgo * 86_400_000);
    const spot = SEED_SPOTS.find((x) => x.key === r.spot)!;
    const input = reportSchema.parse({
      category: r.category,
      description: r.description,
      spotId: s[r.spot],
      lat: spot.lat + (rand() - 0.5) * 0.01,
      lng: spot.lng + (rand() - 0.5) * 0.01,
      observedAt,
    });
    const { id } = await createReport(db, u[r.who], input, observedAt);
    reportIds.push(id);
    for (const c of r.confirmers) await confirmReport(db, u[c], id);
    if (r.verify) await verifyReport(db, u[r.verify], id);
  }

  await db.update(surfSessions).set({ isDemo: true }).where(inArray(surfSessions.id, sessionIds));
  await db.update(environmentalReports).set({ isDemo: true }).where(inArray(environmentalReports.id, reportIds));
}
