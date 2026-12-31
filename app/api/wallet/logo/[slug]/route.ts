import { q } from "@/lib/db";
import type { Program } from "@/lib/program";
import { mark } from "@/lib/wallet/art";
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const [p] = await q<Program>("select p.* from programs p join merchants m on m.id=p.merchant_id where m.slug=$1", [(await params).slug]);
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await mark(p, 660)), { headers: { "content-type": "image/png", "cache-control": "public, max-age=300" } });
}
