import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

/** Liveness + database check. Returns counts only, never user data. */
export async function GET() {
  await connection();
  try {
    const db = await getDb();
    const [row] = await db.select({ users: sql<number>`count(*)::int` }).from(users);
    return Response.json({
      status: "ok",
      database: process.env.DATABASE_URL ? "postgres" : "pglite",
      users: row.users,
    });
  } catch (error) {
    console.error("[health] database check failed", error instanceof Error ? error.message : error);
    return Response.json({ status: "error", database: "unavailable" }, { status: 503 });
  }
}
