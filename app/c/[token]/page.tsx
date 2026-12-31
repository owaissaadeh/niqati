import QRCode from "qrcode";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/form";
import { LoyaltyCard } from "@/components/loyalty-card";
import { MarketingToggle, PushButton } from "@/components/small";
import { Brand } from "@/components/brand";
import { Refresh } from "@/components/refresh";
import { WalletButtons } from "@/components/wallet";
import { getMe, origin } from "@/lib/auth";
import { q } from "@/lib/db";
import { CARD_COLS, type Card } from "@/lib/loyalty";
import { pushKey } from "@/lib/push";
import { dateTime, num } from "@/lib/format";
import type { Program } from "@/lib/program";
import { deleteMyCard } from "@/app/actions";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  return { title: "بطاقتي", robots: { index: false }, manifest: `/c/${encodeURIComponent((await params).token)}/manifest.webmanifest` };
}
const LABEL: Record<string, string> = { redeem: "استلمت مكافأتك", topup: "شحن باقة", use: "استخدمت وحدة" };
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ wallet?: string }> }) {
  const { token } = await params;
  const [c] = await q<Card & { shop: string }>(`select ${CARD_COLS}, m.name shop from cards c join merchants m on m.id=c.merchant_id where c.token=$1`, [token]);
  if (!c) notFound();
  const [[p], ev, msgs, me] = await Promise.all([
    q<Program>("select * from programs where merchant_id=$1", [c.merchant_id]),
    q("select id, kind, delta, created_at from events where card_id=$1 and undone_at is null order by id desc limit 8", [c.id]),
    q("select id, body from messages where card_id=$1 and expires_at > now() order by id desc limit 2", [c.id]),
    getMe(),
  ]);
  const svg = await QRCode.toString(`${await origin()}/c/${c.token}`, { type: "svg", margin: 1 });
  return (
    <main className="pass">
      <Refresh />
      {me?.merchant_id === c.merchant_id && <Link className="btn" href={`/app/scan?c=${c.token}`}>إنت من المحل؟ افتحها بالماسح</Link>}
      {c.marketing && msgs.map((m) => <p key={m.id} className="offer">{m.body}</p>)}
      <LoyaltyCard shop={c.shop} holder={c.name.split(" ")[0]} balance={c.balance} program={p}>
        <div className="qr" role="img" aria-label="رمز بطاقتك" dangerouslySetInnerHTML={{ __html: svg }} />
      </LoyaltyCard>
      <p className="mute" style={{ textAlign: "center" }}>اعرض الرمز للكاشير، أو أعطيه رقم موبايلك.</p>
      <WalletButtons token={c.token} failed={(await searchParams).wallet === "fail"} />
      {pushKey && <PushButton token={c.token} vapid={pushKey} />}
      <section className="panel"><h2>زياراتك</h2>
        {ev.length ? <ul className="ledger">{ev.map((e) => <li key={e.id}><span>{e.kind === "earn" ? (p.kind === "stamps" ? "ختم جديد" : "نقاط جديدة") : LABEL[e.kind]}<br /><small className="mute">{dateTime(e.created_at)}</small></span><b className="num ltr">{e.delta > 0 ? "+" : ""}{num(e.delta)}</b></li>)}</ul> : <p className="mute">أول زيارة بتظهر هون.</p>}
      </section>
      {p.terms && <p className="small mute">{p.terms}</p>}
      <section className="panel stack"><MarketingToggle token={c.token} on={c.marketing} />
        <ConfirmButton action={deleteMyCard.bind(null, c.token)} text={`تحذف بطاقتك وبياناتك من ${c.shop}؟ رح تخسر رصيدك${c.balance ? ` (${c.balance})` : ""} وما بنقدر نرجعه.`}>احذف بطاقتي وبياناتي</ConfirmButton></section>
      <p className="small mute">بيانات بطاقتك عند {c.shop}. <Link href="/privacy">الخصوصية</Link></p>
      <Link className="brand" href="/"><Brand /></Link>
    </main>
  );
}
