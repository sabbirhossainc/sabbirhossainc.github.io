import { createDb, dbEnvFromProcess } from "../src/client";
import { featureFlag } from "../src/schema";

/**
 * End-to-end runs exercise Bangla, so the flag goes live in the throwaway
 * local database before the build (pages are prerendered per flag state).
 * Never point this at a real database: it refuses anything but a file.
 */
const env = dbEnvFromProcess();
if (!env.url.startsWith("file:")) throw new Error("e2e-bn-live only runs on a local file database");
const db = createDb(env);
await db
  .insert(featureFlag)
  .values({ key: "locale.bn", state: "live" })
  .onConflictDoUpdate({ target: featureFlag.key, set: { state: "live" } });
console.log("locale.bn is live in", env.url);
