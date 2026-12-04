import { asc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/current-user";
import { toCsv, pseudonym } from "@/lib/csv";
import { getDb } from "@/lib/db/client";
import { environmentalReports, spots, surfSessions } from "@/lib/db/schema";

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Anonymised open-data exports for the association (Surfrider brief: "extract
 * the data"). No names or emails — participants are HMAC pseudonyms.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/export/[dataset]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in to export data.", { status: 401 });
  const { dataset } = await params;
  const db = await getDb();
  const salt = process.env.EXPORT_PSEUDONYM_SALT || "ocean-pulse-export";
  let csv: string;

  if (dataset === "sessions.csv") {
    const rows = await db
      .select({ s: surfSessions, spot: spots.name, city: spots.city, country: spots.country })
      .from(surfSessions)
      .innerJoin(spots, eq(spots.id, surfSessions.spotId))
      .orderBy(asc(surfSessions.startedAt));
    csv = toCsv(
      ["city", "spot", "country", "participant", "date", "start_utc", "end_utc", "duration_hhmm", "people_in_water", "swimmers", "practitioners", "boats_fishing", "boats_leisure", "boats_sailing", "activities", "products_used", "wave_size", "wind", "water_clarity_visual", "demo_data"],
      rows.map(({ s, spot, city, country }) => [
        city, spot, country, pseudonym(s.userId, salt), s.startedAt.toISOString().slice(0, 10), s.startedAt, s.endedAt, hhmm(s.durationMinutes),
        s.peopleEstimate, s.swimmers, s.practitioners, s.boatsFishing, s.boatsLeisure, s.boatsSailing, s.activities, s.productsUsed,
        s.waveSize, s.wind, s.waterClarity, s.isDemo,
      ]),
    );
  } else if (dataset === "reports.csv") {
    const rows = await db
      .select({ r: environmentalReports, spot: spots.name, city: spots.city })
      .from(environmentalReports)
      .leftJoin(spots, eq(spots.id, environmentalReports.spotId))
      .orderBy(asc(environmentalReports.observedAt));
    csv = toCsv(
      ["observed_at_utc", "category", "status", "lat", "lng", "spot", "city", "hazardous", "has_photo", "reporter", "description", "nature", "demo_data"],
      rows.map(({ r, spot, city }) => [
        r.observedAt, r.category, r.status, r.lat.toFixed(4), r.lng.toFixed(4), spot, city, r.hazardous, Boolean(r.photo), pseudonym(r.userId, salt), r.description,
        "community visual observation (not a water-quality analysis)", r.isDemo,
      ]),
    );
  } else {
    return new Response("Unknown dataset.", { status: 404 });
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ocean-pulse-${dataset}"`,
      "Cache-Control": "no-store",
    },
  });
}
