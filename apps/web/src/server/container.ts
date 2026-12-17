import "server-only";
import { TurnstileCheck } from "@portfolio/integrations";
import { createPortfolioClient } from "@portfolio/portfolio-sdk";
import { createContainer, getDb } from "@portfolio/server/container";
import { NextCacheInvalidator } from "./cache";
import { env } from "./env";

export { getDb, githubToken, localUploads, tables } from "@portfolio/server/container";

/** Built lazily, once per server instance. The public site expires its own cache. */
export const sdk = createPortfolioClient(() =>
  createContainer({ cache: new NextCacheInvalidator() }),
);

/** Server-side Turnstile check for the contact form. */
export const humanCheck = new TurnstileCheck(env.TURNSTILE_SECRET_KEY);

