import { cookies } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Form } from "@/components/form";
import { LoyaltyCard } from "@/components/loyalty-card";
import { q } from "@/lib/db";
import type { Program } from "@/lib/program";
import { join } from "@/app/actions";
export const metadata: Metadata = { title: "خذ بطاقتك", robots: { index: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ deleted?: string }> }) {
  const { slug } = await params;
  const [m] = await q<Program & { name: string }>("select m.name, p.* from merchants m join programs p on p.merchant_id=m.id where m.slug=$1", [slug]);
  if (!m) notFound();
  const mine = (await cookies()).get(`card_${slug}`)?.value;
  if (mine) {
    const [c] = await q("select token from cards where token=$1 and merchant_id=$2", [mine, m.merchant_id]);
    if (c) redirect(`/c/${c.token}`);
  }
  return (
    <main className="pass">
      {(await searchParams).deleted && <p className="msg ok">انحذفت بطاقتك وبياناتك من عند {m.name}.</p>}
      <LoyaltyCard shop={m.name} balance={0} program={m} />
      <div><h1 style={{ fontSize: 24 }}>خذ بطاقتك من {m.name}</h1><p className="mute">بتفتح على موبايلك مباشرة، بدون تطبيق.</p></div>
      <Form action={join.bind(null, slug)} submit="افتح بطاقتي">
        <label className="field"><span>اسمك</span><input name="name" required maxLength={60} autoComplete="given-name" /></label>
        <label className="field"><span>رقم موبايلك</span><input name="phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="079 123 4567" dir="ltr" /></label>
        <label className="field"><span>تاريخ ميلادك (اختياري)</span><input name="birthday" type="date" /><small>بس عشان نهنيك بعيدك إذا وافقت على العروض.</small></label>
        <label className="check"><input type="checkbox" name="marketing" /><span>بدي توصلني عروض {m.name} (اختياري)</span></label>
      </Form>
      {m.terms && <p className="small mute">{m.terms}</p>}
      <p className="small mute">{m.name} بيحتفظ باسمك ورقمك وزياراتك لتشغيل البطاقة. <Link href="/privacy">الخصوصية</Link></p>
    </main>
  );
}
