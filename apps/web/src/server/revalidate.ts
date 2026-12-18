import "server-only";
import { timingSafeEqual } from "node:crypto";

export const MAX_TAGS = 50;
export const MAX_TAG_LENGTH = 128;

const noStore = { "cache-control": "no-store" };
const reply = (status: number, body?: string) =>
  new Response(body ?? null, { status, headers: noStore });

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * POST /api/revalidate (spec: content-cache-refresh). The admin app calls it
 * after a write with `Authorization: Bearer $REVALIDATE_SECRET` and
 * `{ "tags": [...] }`; each named tag is expired. Anything else is refused
 * before a single tag is touched.
 */
export async function handleRevalidate(
  req: Request,
  deps: { secret: string; expire: (tag: string) => void },
): Promise<Response> {
  if (req.method !== "POST")
    return new Response(null, { status: 405, headers: { ...noStore, allow: "POST" } });
  const auth = req.headers.get("authorization") ?? "";
  if (!deps.secret || !same(auth, `Bearer ${deps.secret}`)) return reply(401, "Unauthorized");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply(400, "Body must be JSON");
  }
  const tags = (body as { tags?: unknown } | null)?.tags;
  if (
    !Array.isArray(tags) ||
    tags.length === 0 ||
    tags.length > MAX_TAGS ||
    !tags.every((t) => typeof t === "string" && t.length > 0 && t.length <= MAX_TAG_LENGTH)
  )
    return reply(
      400,
      `"tags" must be 1-${MAX_TAGS} strings of at most ${MAX_TAG_LENGTH} characters`,
    );

  for (const tag of new Set(tags as string[])) deps.expire(tag);
  return reply(204);
}
