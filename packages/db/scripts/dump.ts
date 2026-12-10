import { createClient } from "@libsql/client";
import { dump } from "../src/dump";

// Writes a SQL dump to stdout: `pnpm --filter @portfolio/db db:dump > dump.sql`
const url = process.env.DATABASE_URL ?? "file:local.db";
const client = createClient({
  url,
  ...(process.env.DATABASE_AUTH_TOKEN ? { authToken: process.env.DATABASE_AUTH_TOKEN } : {}),
});
let bytes = 0;
for await (const chunk of dump(client)) {
  bytes += chunk.length;
  process.stdout.write(chunk);
}
console.error(`Dumped ${url.startsWith("file:") ? url : "remote database"}: ${bytes} characters`);
