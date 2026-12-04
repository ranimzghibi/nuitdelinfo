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
    // Only the driver, a system error code (e.g. EROFS, ENOENT) and the missing
    // file's name: enough to diagnose a deployment without its logs, never a
    // message or a full path. Drizzle wraps driver errors: look along `cause`.
    let code: unknown;
    let file: string | undefined;
    for (let e = error as { code?: unknown; path?: unknown; cause?: unknown } | null, depth = 0; e && !code && depth < 5; depth++) {
      code = e.code;
      if (typeof e.path === "string") file = e.path.split(/[\\/]/).pop();
      e = e.cause as typeof e;
    }
    return Response.json(
      {
        status: "error",
        database: "unavailable",
        driver: process.env.DATABASE_URL ? "postgres" : "pglite",
        ...(typeof code === "string" && /^[A-Z0-9_]{2,40}$/.test(code) ? { code } : {}),
        ...(file && /^[\w.-]{1,80}$/.test(file) ? { file } : {}),
      },
      { status: 503 },
    );
  }
}
