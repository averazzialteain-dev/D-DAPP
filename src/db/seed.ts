import "dotenv/config";
import { runSeed } from "@/db/seed-data";

console.log("Seeding Emberfall…");
runSeed()
  .then(() => {
    console.log("");
    console.log("  Demo login  → demo@dnd.com / dragonfire");
    console.log("  DM login    → dm@dnd.com / beholder");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
