import { asc } from "drizzle-orm";
import { spots } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";

export type SpotOption = { id: string; name: string; city: string; country: string; lat: number; lng: number };

export async function listSpots(db: DbOrTx): Promise<SpotOption[]> {
  return db
    .select({ id: spots.id, name: spots.name, city: spots.city, country: spots.country, lat: spots.lat, lng: spots.lng })
    .from(spots)
    .orderBy(asc(spots.country), asc(spots.city));
}
