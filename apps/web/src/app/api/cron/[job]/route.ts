import { timingSafeEqual } from "node:crypto";
import { githubToken, sdk } from "@/server/container";
import { env } from "@/server/env";

/**
 * Signed cron jobs, called by GitHub Actions with `Authorization: Bearer
 * $CRON_SECRET` (Vercel Hobby crons run once a day at most).
 *   sync    daily: GitHub sync for every synced project, then deploy status
 *   rollup  nightly: analytics rollup and the 90-day prune
 *   publish every 15 minutes: scheduled articles whose time has come
 * Without CRON_SECRET the routes don't exist (404).
 */
const JOBS = {
  sync: async () => {
    const token = await githubToken();
    return { synced: await sdk.system.syncAll(token), deploys: await sdk.system.refreshDeploys() };
  },
  rollup: () => sdk.system.analyticsMaintenance(),
  publish: () => sdk.system.publishDue(),
} as const;

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

async function run(req: Request, ctx: RouteContext<"/api/cron/[job]">) {
  const secret = env.CRON_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const sent = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!same(sent, secret)) return new Response("Unauthorized", { status: 401 });
  const { job } = await ctx.params;
  if (!(job in JOBS)) return new Response("Not found", { status: 404 });
  try {
    const result = await JOBS[job as keyof typeof JOBS]();
    return Response.json({ ok: true, job, result });
  } catch (err) {
    console.error("[cron]", job, err);
    return Response.json({ ok: false, job }, { status: 500 });
  }
}

export { run as GET, run as POST };
