import { createDb, dbEnvFromProcess } from "../src/client";
import { seed } from "../src/seed";

const env = dbEnvFromProcess();
const { inserted } = await seed(createDb(env));
console.log(
  `Seeded ${env.url.startsWith("file:") ? env.url : "remote database"}: ${inserted} new rows`,
);
