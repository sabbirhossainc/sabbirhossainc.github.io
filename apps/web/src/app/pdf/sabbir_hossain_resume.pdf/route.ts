import { connection } from "next/server";
import { sdk } from "@/server/container";

/** The public résumé path, kept from v1; the file is managed in the admin's Profile page. */
export async function GET() {
  await connection();
  const r = await sdk.public.resume();
  if (!r) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(r.body), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'inline; filename="sabbir_hossain_resume.pdf"',
      "cache-control": "public, max-age=300",
    },
  });
}
