import { count, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { BOOTSTRAP_SQL } from "@/db/bootstrap-sql";

const g = globalThis as typeof globalThis & {
  __emberfallEnsureSeed?: Promise<void>;
};

/**
 * Self-healing bootstrap, safe to call from any server entry point:
 *  1. if the schema is missing (fresh/wiped database) → create the tables;
 *  2. if there are no users yet → seed the demo campaign.
 * Runs at most once per process; failures never break the caller.
 */
export function ensureSeed(): Promise<void> {
  if (!g.__emberfallEnsureSeed) {
    g.__emberfallEnsureSeed = (async () => {
      try {
        const check = await db.execute(
          sql`SELECT to_regclass('public.users') AS r`,
        );
        const row = check.rows[0] as { r: string | null } | undefined;
        if (!row?.r) {
          console.log("[ensure-seed] Schema missing — creating tables…");
          await db.execute(sql.raw(BOOTSTRAP_SQL));
        }
        const [c] = await db.select({ n: count() }).from(users);
        if ((c?.n ?? 0) === 0) {
          console.log("[ensure-seed] Empty database — seeding demo data…");
          const { runSeed } = await import("@/db/seed-data");
          await runSeed();
        }
      } catch (err) {
        // Never take the app down because of a bootstrap hiccup.
        console.error("[ensure-seed] skipped:", err);
        g.__emberfallEnsureSeed = undefined;
      }
    })();
  }
  return g.__emberfallEnsureSeed;
}
