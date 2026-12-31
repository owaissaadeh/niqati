import { timingSafeEqual } from "node:crypto";
import { runDaily } from "@/lib/messages";
import { sha256 } from "@/lib/password";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(Buffer.from(sha256(got)), Buffer.from(sha256(`Bearer ${secret}`)))) return new Response("unauthorized", { status: 401 });
  return Response.json(await runDaily());
}
