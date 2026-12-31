import { cardById } from "@/lib/wallet/data";
import { strip } from "@/lib/wallet/art";
/** صورة الأختام اللي بتعرضها جوجل. ما فيها أي معلومة عن الزبون. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = /^[0-9a-f-]{36}$/.test(id) ? await cardById(id) : null;
  if (!c) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await strip(c.p, c.balance, 1032, 336)), { headers: { "content-type": "image/png", "cache-control": "public, max-age=300" } });
}
