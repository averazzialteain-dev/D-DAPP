import "dotenv/config";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { characters, users } from "@/db/schema";
import { insertDemoContent } from "@/db/seed-data";

/**
 * Ripristina i dati della campagna demo SOLO se l'account demo non ha eroi.
 * Non tocca mai gli account reali creati con login/registrazione.
 */
async function main() {
  const [demo] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "demo@dnd.com"))
    .limit(1);

  if (!demo) {
    console.log("Account demo non trovato: nulla da fare.");
    return;
  }

  const [row] = await db
    .select({ n: count() })
    .from(characters)
    .where(eq(characters.userId, demo.id));

  if ((row?.n ?? 0) > 0) {
    console.log(`Il demo ha già ${row?.n} eroi: nessun ripristino necessario.`);
    return;
  }

  console.log("Ripristino campagna demo…");
  await insertDemoContent(demo.id);
  console.log("Fatto.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
