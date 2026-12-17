import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { schema } from "@portfolio/db";
import { createPortfolioClient } from "@portfolio/portfolio-sdk";
import { createContainer, getDb } from "@portfolio/server/container";
import { HttpCacheInvalidator } from "./cache";
import { env } from "./env";

export { auditLog, getDb, githubToken, localUploads, tables } from "@portfolio/server/container";

/**
 * Built lazily, once per server instance. The public pages' cache lives in the
 * public app, so the admin asks it to expire what a write touched.
 */
export const sdk = createPortfolioClient(() =>
  createContainer({
    cache: new HttpCacheInvalidator({
      endpoint: `${env.SITE_URL}/api/revalidate`,
      secret: env.REVALIDATE_SECRET,
    }),
  }),
);

/** Better Auth's database adapter over the same client and the auth tables. */
export const authDatabase = () =>
  drizzleAdapter(getDb(), {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  });
