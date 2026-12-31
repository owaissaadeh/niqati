import { Form } from "@/components/form";
import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import { SEGMENTS, SEGMENT_SQL, type Segment } from "@/lib/messages";
import type { Program } from "@/lib/program";
import { dateTime, num } from "@/lib/format";
import { campaign, saveAutomation } from "@/app/actions";
export default async function Page() {
  const me = await requireOwner();
  const [p] = await q<Program>("select * from programs where merchant_id=$1", [me.merchant_id]);
  const keys = Object.keys(SEGMENTS) as Segment[];
  const [n] = await q(`select ${keys.map((k) => `(count(*) filter (where ${SEGMENT_SQL[k]}))::int "${k}"`).join(", ")}, (select count(*) from cards where merchant_id=$1 and not marketing)::int no
    from cards c join programs p on p.merchant_id=c.merchant_id where c.merchant_id=$1 and c.marketing`, [me.merchant_id]);
  const past = await q(
    `select k.*, (select count(distinct e.card_id) from messages x join events e on e.card_id=x.card_id and e.undone_at is null and e.kind in ('earn','use')
       and e.created_at between x.created_at and x.created_at + interval '7 days' where x.campaign_id=k.id)::int came
     from campaigns k where merchant_id=$1 order by created_at desc limit 20`, [me.merchant_id]);
  return (
    <>
      <div className="head"><h1>العروض</h1></div>
      <div className="split">
        <div className="stack">
          <section className="panel"><h2>ابعث عرض</h2>
            <Form action={campaign} submit="ابعث العرض" confirmText="تبعث العرض هسا؟">
              <fieldset><legend>لمين؟</legend><div className="opt">{keys.map((k) => <label key={k}><input type="radio" name="segment" value={k} defaultChecked={k === "absent"} /><span>{SEGMENTS[k]}{k === "absent" && ` من ${p.winback_days} يوم أو أكثر`}<small>{num(n[k])} زبون</small></span></label>)}</div></fieldset>
              <label className="field"><span>الرسالة</span><textarea name="body" required minLength={5} maxLength={200} defaultValue="{الاسم}، إلك خصم 20% اليوم من 3 لـ 6 العصر." /><small>{"{الاسم}"} بيتبدّل باسم الزبون. العرض بضل على بطاقته أسبوعين.</small></label>
            </Form>
            {n.no > 0 && <p className="small mute" style={{ marginTop: 12 }}>في {num(n.no)} زبون ما وافقوا على العروض، وما رح يوصلهم إشي.</p>}
          </section>
          <section className="panel"><h2>عروض سابقة</h2>
            {past.length ? <ul className="ledger">{past.map((k) => <li key={k.id}><span>{k.body}<br /><small className="mute">{dateTime(k.created_at)}، {SEGMENTS[k.segment as Segment]}</small></span><span style={{ textAlign: "end", whiteSpace: "nowrap" }}>انبعث لـ <b className="num">{num(k.sent)}</b><br /><small>زارك منهم خلال أسبوع: <b className="num">{num(k.came)}</b></small></span></li>)}</ul> : <p className="mute">ما بعثت عروض لسا.</p>}
          </section>
        </div>
        <section className="panel"><h2>رسائل تلقائية</h2>
          <Form action={saveAutomation} submit="احفظ" btn="btn quiet">
            <label className="check"><input type="checkbox" name="winback_on" defaultChecked={p.winback_on} /><span>ذكّر الزبون لما يغيب</span></label>
            <label className="field"><span>بعد كم يوم غياب؟</span><input name="winback_days" type="number" min={3} max={180} defaultValue={p.winback_days} dir="ltr" required /></label>
            <label className="field"><span>رسالة الغياب</span><textarea name="winback_msg" maxLength={200} defaultValue={p.winback_msg} required /></label>
            <label className="check"><input type="checkbox" name="birthday_on" defaultChecked={p.birthday_on} /><span>هنّيه بعيد ميلاده</span></label>
            <label className="field"><span>رسالة الميلاد</span><textarea name="birthday_msg" maxLength={200} defaultValue={p.birthday_msg} required /></label>
          </Form>
        </section>
      </div>
    </>
  );
}
