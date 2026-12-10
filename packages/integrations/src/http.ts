import { DomainError } from "@portfolio/portfolio-sdk";

export type Fetch = typeof fetch;

/** GET JSON with a timeout. Provider failures become DomainErrors with safe messages. */
export async function getJson<T>(
  f: Fetch,
  url: string,
  init: RequestInit & { what: string; allow404?: boolean } = { what: "The service" },
): Promise<{ status: number; data: T | null; headers: Headers }> {
  const { what, allow404, ...rest } = init;
  let res: Response;
  try {
    res = await f(url, { ...rest, method: "GET", signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new DomainError("CONFLICT", `${what} did not answer. Try again in a moment.`);
  }
  if (res.status === 304) return { status: 304, data: null, headers: res.headers };
  if (res.status === 404 && allow404) return { status: 404, data: null, headers: res.headers };
  if (res.status === 401 || res.status === 403)
    throw new DomainError(
      res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0"
        ? "RATE_LIMITED"
        : "VALIDATION",
      res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0"
        ? `${what} rate limit reached. Try again later.`
        : `${what} refused the token. Check that it is valid and has not expired.`,
    );
  if (res.status === 429) throw new DomainError("RATE_LIMITED", `${what} rate limit reached.`);
  if (!res.ok) throw new DomainError("CONFLICT", `${what} returned an error (${res.status}).`);
  return { status: res.status, data: (await res.json()) as T, headers: res.headers };
}
