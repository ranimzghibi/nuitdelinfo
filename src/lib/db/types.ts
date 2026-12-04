import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

export type Schema = typeof schema;

/** Driver-agnostic database handle (PGlite locally, postgres-js with DATABASE_URL). */
export type Db = PgDatabase<PgQueryResultHKT, Schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Services accept either, so callers can compose them inside one transaction. */
export type DbOrTx = Db | Tx;
