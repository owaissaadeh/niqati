import { Form, ConfirmButton } from "@/components/form";
import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import { num } from "@/lib/format";
import { addStaff, setStaffActive, setStaffPassword } from "@/app/actions";
export default async function Page() {
  const me = await requireOwner();
  const rows = await q(`select u.id, u.name, u.email, u.role, u.active,
     (select count(*) from events e where e.user_id=u.id and e.undone_at is null and e.created_at > now() - interval '30 days')::int ops
     from users u where merchant_id=$1 order by role, u.created_at`, [me.merchant_id]);
  return (
    <>
      <div className="head"><h1>الموظفين</h1></div>
      <div className="split">
        <section className="panel"><ul className="ledger">{rows.map((u) => (
          <li key={u.id} style={{ flexWrap: "wrap" }}><span>{u.name} {u.role === "owner" ? <span className="tag">المالك</span> : !u.active && <span className="tag off">موقوف</span>}<br /><small className="mute"><span className="ltr">{u.email}</span>، {num(u.ops)} عملية آخر 30 يوم</small></span>
            {u.role === "staff" && <div>{u.active ? <ConfirmButton action={setStaffActive.bind(null, u.id, false)} text={`توقف حساب ${u.name}؟ رح يطلع من كل الأجهزة.`}>وقّف</ConfirmButton> : <form action={setStaffActive.bind(null, u.id, true)}><button className="btn quiet sm">فعّل</button></form>}</div>}
            {u.role === "staff" && <details style={{ border: 0, width: "100%" }}><summary className="small" style={{ padding: 0 }}>غيّر كلمة السر</summary><Form action={setStaffPassword.bind(null, u.id)} submit="غيّرها" clear btn="btn quiet sm"><input name="password" type="password" minLength={8} required aria-label="كلمة السر الجديدة" autoComplete="new-password" dir="ltr" /></Form></details>}
          </li>))}</ul></section>
        <section className="panel"><h2>ضيف موظف</h2><p className="small mute" style={{ marginBottom: 14 }}>الموظف بشوف الماسح بس، وكل ختم بتسجّل باسمه.</p>
          <Form action={addStaff} submit="ضيفه" clear>
            <label className="field"><span>الاسم</span><input name="name" required maxLength={60} /></label>
            <label className="field"><span>الإيميل</span><input name="email" type="email" required dir="ltr" autoComplete="off" /></label>
            <label className="field"><span>كلمة السر</span><input name="password" type="password" required minLength={8} dir="ltr" autoComplete="new-password" /></label>
          </Form></section>
      </div>
    </>
  );
}
