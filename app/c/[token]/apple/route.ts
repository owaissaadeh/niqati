import { allow } from "@/lib/db";
import { appleOn, passResponse } from "@/lib/wallet/apple";
import { cardByToken, siteUrl } from "@/lib/wallet/data";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const c = appleOn() ? await cardByToken((await params).token) : null;
  if (!c) return new Response(null, { status: 404 });
  try {
    if (!(await allow(`wallet:${c.id}`, 20, 3600))) throw new Error("too many");
    return await passResponse(c);
  } catch (e: any) {
    console.error("apple wallet failed", e?.message);
    return Response.redirect(`${siteUrl()}/c/${c.token}?wallet=fail`, 303);
  }
}
