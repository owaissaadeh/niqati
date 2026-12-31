import { q } from "@/lib/db";
import { THEMES, type Theme } from "@/lib/program";
/** لما الزبون يضيف البطاقة على الشاشة الرئيسية، بتفتح على بطاقته هو باسم المحل. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [c] = await q("select m.name, p.theme from cards c join merchants m on m.id=c.merchant_id join programs p on p.merchant_id=m.id where c.token=$1", [token]);
  if (!c) return new Response(null, { status: 404 });
  const t = THEMES[c.theme as Theme];
  return Response.json(
    { name: c.name, short_name: c.name, id: `/c/${token}`, start_url: `/c/${token}`, scope: "/", display: "standalone", dir: "rtl", lang: "ar", background_color: "#F7F5EE", theme_color: t.bg, icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })) },
    { headers: { "content-type": "application/manifest+json", "cache-control": "private, no-store" } },
  );
}
