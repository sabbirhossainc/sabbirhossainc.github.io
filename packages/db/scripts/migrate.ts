import { migrate } from "drizzle-orm/libsql/migrator";
import { createDb, dbEnvFromProcess } from "../src/client";

const env = dbEnvFromProcess();
await migrate(createDb(env), {
  migrationsFolder: new URL("../drizzle", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
});
console.log(`Migrated ${env.url.startsWith("file:") ? env.url : "remote database"}`);
