import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { dashboard } from "@/lib/stats";
import { num, day } from "@/lib/format";

const hour = (h: number) => (h === 0 || h === 24 ? "12 بالليل" : h < 12 ? `${h} الصبح` : h < 15 ? `${h === 12 ? 12 : h - 12} الظهر` : h < 18 ? `${h - 12} العصر` : h < 21 ? `${h - 12} المسا` : `${h - 12} بالليل`);
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const me = await requireOwner();
  const days = [7, 30, 90].includes(Number((await searchParams).d)) ? Number((await searchParams).d) : 30;
  const s = await dashboard(me.merchant_id, days);
  const max = Math.max(1, ...s.daily.map((x) => x.n));
  if (!s.customers)
    return (
      <>
        <div className="head"><h1>أهلًا {me.name.split(" ")[0]}</h1></div>
        <div className="panel empty"><img src="/brand/sack.webp" alt="" /><h2 style={{ margin: 0 }}>لسا ما عندك زباين مسجلين</h2><p className="mute">اطبع ملصق التسجيل وحطه على الكاونتر، وأول زبون بمسحه بطلع هون.</p><div className="row"><Link className="btn" href="/app/poster">افتح الملصق</Link><Link className="btn line" href="/app/card">عدّل البطاقة</Link></div></div>
      </>
    );
  return (
    <>
      <div className="head">
        <h1>أهلًا {me.name.split(" ")[0]}</h1>
        <div className="seg">{[7, 30, 90].map((d) => <Link key={d} href={`/app?d=${d}`} aria-current={d === days}>آخر {d} {d === 7 ? "أيام" : "يوم"}</Link>)}</div>
      </div>
      <div className="stack">
        <div className="stats tint">
          <div>الزيارات<b>{num(s.visits)}</b><img src="/3d/s/cup.webp" alt="" /></div>
          <div>زباين زاروك<b>{num(s.active)}</b><img src="/3d/shop.webp" alt="" /></div>
          <div>رجعوا أكثر من مرة<b>{s.active ? Math.round((s.returned / s.active) * 100) : 0}%</b><img src="/3d/s/star.webp" alt="" /></div>
          <div>مكافآت انسلمت<b>{num(s.redeemed)}</b><img src="/3d/gift.webp" alt="" /></div>
        </div>
        <div className="split">
          <section className="panel">
            <h2>الزيارات كل يوم</h2>
            <div className="bars" role="group" aria-label={`الزيارات اليومية، أعلى يوم ${max}`}>
              {s.daily.map((x) => <div key={x.d} className="slot" tabIndex={0} aria-label={`${day(x.d)}: ${x.n}`}><i style={{ height: `${(x.n / max) * 88}%` }} /><span>{day(x.d)}: {num(x.n)}</span></div>)}
            </div>
            <div className="axis"><span dir="rtl">{day(s.daily[0].d)}</span><span dir="rtl">أعلى يوم: {num(max)}</span><span dir="rtl">اليوم</span></div>
            <details style={{ border: 0 }}><summary className="small" style={{ padding: "12px 0 0" }}>الأرقام بجدول</summary>
              <table><thead><tr><th>اليوم</th><th>الزيارات</th></tr></thead><tbody>{s.daily.filter((x) => x.n).reverse().map((x) => <tr key={x.d}><td>{day(x.d)}</td><td className="num">{num(x.n)}</td></tr>)}</tbody></table>
            </details>
          </section>
          <section className="panel stack">
            <div><h2>لازم تنتبهلهم</h2>
              <ul className="ledger">
                <li><Link href="/app/customers?seg=absent">غابوا عنك</Link><b className="num">{num(s.absent)}</b></li>
                <li><Link href="/app/customers?seg=ready">مكافأتهم جاهزة</Link><b className="num">{num(s.ready)}</b></li>
                <li><span>انضموا بهالفترة</span><b className="num">{num(s.joined)}</b></li>
                <li><span>كل المسجلين</span><b className="num">{num(s.customers)}</b></li>
              </ul>
            </div>
            <div><h2>أهدأ وقت عندك</h2>{s.quiet ? <p>من {hour(s.quiet.from)} لـ {hour(s.quiet.to)}، فيه {num(s.quiet.n)} من {num(s.quiet.total)} زيارة. <Link href="/app/campaigns">ابعث عرض لهالوقت</Link></p> : <p className="mute">بنحسبه لما يصير عندك 30 زيارة موزعة على اليوم.</p>}</div>
          </section>
        </div>
      </div>
    </>
  );
}
