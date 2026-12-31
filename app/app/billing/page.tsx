import { requireOwner } from "@/lib/auth";
import { isActive } from "@/lib/loyalty";
import { brand } from "@/lib/brand";
import { day } from "@/lib/format";
export default async function Page() {
  const me = await requireOwner();
  const paid = me.paid_until && me.paid_until > new Date();
  const end = paid ? me.paid_until! : me.trial_ends_at;
  return (
    <>
      <div className="head"><h1>الاشتراك</h1></div>
      <div className="stack" style={{ maxWidth: 620 }}>
        <section className="panel"><h2>{paid ? "اشتراكك شغال" : isActive(me) ? "إنت بالفترة المجانية" : "اشتراكك منتهي"}</h2><p>{isActive(me) ? "بينتهي" : "انتهى"} يوم {day(end)}.</p></section>
        <section className="panel"><h2>جدّد</h2><p><b className="num">{brand.priceMonthly}</b> دنانير بالشهر، أو <b className="num">{brand.priceYearly}</b> دينار بالسنة.</p>
          {brand.cliqAlias ? <p style={{ marginTop: 12 }}>حوّل كليك على <b className="ltr">{brand.cliqAlias}</b> واكتب بالملاحظة <b className="ltr">{me.slug}</b>. بنفعّل اشتراكك بعد ما نتأكد من الحوالة.</p> : <p className="mute" style={{ marginTop: 12 }}>الدفع لسا ما تفعّل. تواصل معنا لتجديد اشتراكك.</p>}
          {brand.whatsapp && <p style={{ marginTop: 14 }}><a className="btn" href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(`بدي أجدد اشتراك ${me.merchant} (${me.slug})`)}`}>كلمنا واتساب</a></p>}
        </section>
      </div>
    </>
  );
}
