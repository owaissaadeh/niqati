import { allow, q } from "@/lib/db";
import { cardByToken, siteUrl } from "@/lib/wallet/data";
import { googleOn, googleSaveUrl } from "@/lib/wallet/google";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const c = googleOn() ? await cardByToken((await params).token) : null;
  if (!c) return new Response(null, { status: 404 });
  try {
    if (!(await allow(`wallet:${c.id}`, 20, 3600))) throw new Error("too many");
    const url = await googleSaveUrl(c);
    await q("update cards set google_at=coalesce(google_at, now()) where id=$1", [c.id]);
    return Response.redirect(url, 303);
  } catch (e: any) {
    console.error("google wallet failed", e?.message);
    return Response.redirect(`${siteUrl()}/c/${c.token}?wallet=fail`, 303);
  }
}
