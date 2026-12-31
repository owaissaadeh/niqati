import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ConfirmButton } from "@/components/form";
import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import { CARD_COLS, type Card } from "@/lib/loyalty";
import { displayPhone } from "@/lib/phone";
import { ago, dateTime, jod, num } from "@/lib/format";
import { deleteCustomer } from "@/app/actions";
const LABEL: Record<string, string> = { earn: "إضافة", redeem: "استلام مكافأة", topup: "شحن باقة", use: "خصم وحدة" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireOwner();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [c] = await q<Card>(`select ${CARD_COLS} from cards c where c.id=$1 and c.merchant_id=$2`, [id, me.merchant_id]);
  if (!c) notFound();
  const ev = await q("select e.*, u.name by from events e left join users u on u.id=e.user_id where card_id=$1 order by e.id desc limit 100", [id]);
  const wa = `https://wa.me/${c.phone}?text=${encodeURIComponent(`مرحبا ${c.name.split(" ")[0]}، معك ${me.merchant}.`)}`;
  return (
    <>
      <div className="head"><div><h1>{c.name}</h1><span className="mute num ltr">{displayPhone(c.phone)}</span></div>
        <div className="row"><Link className="btn sm" href={`/app/scan?c=${c.token}`}>اختمله</Link>{c.marketing ? <a className="btn line sm" href={wa} target="_blank" rel="noopener">راسله واتساب</a> : <span className="tag off">مش موافق على العروض</span>}</div></div>
      <div className="stack">
        <div className="stats"><div>الرصيد<b>{num(c.balance)}</b></div><div>الزيارات<b>{num(c.visits)}</b></div><div>مكافآت استلمها<b>{num(c.rewards)}</b></div><div>{c.spent_fils > 0 ? <>مشترياته<b>{jod(c.spent_fils)}</b></> : <>آخر زيارة<b style={{ fontSize: 20, lineHeight: 2 }}>{ago(c.last_visit_at)}</b></>}</div></div>
        <section className="panel"><h2>السجل</h2>
          {ev.length ? <ul className="ledger">{ev.map((e) => <li key={e.id}><span className={e.undone_at ? "undone" : ""}>{LABEL[e.kind]}{e.amount_fils ? ` على فاتورة ${jod(e.amount_fils)} دينار` : ""}<br /><small className="mute">{dateTime(e.created_at)}، {e.by ?? "موظف محذوف"}{e.undone_at ? "، ملغية" : ""}</small></span><b className="num ltr">{e.delta > 0 ? "+" : ""}{num(e.delta)}</b></li>)}</ul> : <p className="mute">ما في عمليات بعد.</p>}
        </section>
        <ConfirmButton action={deleteCustomer.bind(null, c.id)} text={`تحذف ${c.name} وكل سجله؟ ما بنقدر نرجعه.`}>احذف الزبون</ConfirmButton>
      </div>
    </>
  );
}
