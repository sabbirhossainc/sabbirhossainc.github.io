import { localUploads } from "@/server/container";

/** Serves local uploads (development and e2e only; production uses Vercel Blob URLs). */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...key]">) {
  const store = localUploads();
  if (!store) return new Response("Not found", { status: 404 });
  const { key } = await ctx.params;
  const obj = await store.read(key.join("/")).catch(() => null);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(obj.body), {
    headers: { "content-type": obj.mime, "x-content-type-options": "nosniff" },
  });
}
