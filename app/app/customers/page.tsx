import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import { CARD_COLS, type Card } from "@/lib/loyalty";
import { SEGMENTS, SEGMENT_SQL, type Segment } from "@/lib/messages";
import { displayPhone } from "@/lib/phone";
import { ago, num } from "@/lib/format";
const PER = 50;
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; seg?: string; p?: string }> }) {
  const me = await requireOwner();
  const sp = await searchParams;
  const seg: Segment = sp.seg && Object.hasOwn(SEGMENTS, sp.seg) ? (sp.seg as Segment) : "all";
  const term = (sp.q ?? "").trim().slice(0, 60);
  const digits = term.replace(/\D/g, "").replace(/^0/, "");
  const page = Math.max(1, Math.min(10000, Number(sp.p) || 1));
  const rows = await q<Card & { total: number }>(
    `select ${CARD_COLS}, count(*) over()::int total from cards c join programs p on p.merchant_id=c.merchant_id
     where c.merchant_id=$1 and ${SEGMENT_SQL[seg]} and ($2='' or strpos(lower(c.name), lower($2))>0 or ($3<>'' and strpos(c.phone,$3)>0))
     order by c.last_visit_at desc nulls last, c.created_at desc limit ${PER} offset $4`,
    [me.merchant_id, term, digits, (page - 1) * PER],
  );
  const total = rows[0]?.total ?? 0;
  const link = (o: Record<string, string>) => "/app/customers?" + new URLSearchParams({ ...(term && { q: term }), ...(seg !== "all" && { seg }), ...o });
  return (
    <>
      <div className="head"><h1>الزباين</h1><a className="btn line sm" href="/app/customers/export">نزّلهم ملف</a></div>
      <div className="stack">
        <form className="row"><input name="q" defaultValue={term} placeholder="اسم أو رقم" aria-label="دوّر على زبون" style={{ maxWidth: 320 }} />{seg !== "all" && <input type="hidden" name="seg" value={seg} />}<button className="btn quiet">دوّر</button></form>
        <div className="seg">{(Object.keys(SEGMENTS) as Segment[]).map((s) => <Link key={s} href={`/app/customers${s === "all" ? "" : `?seg=${s}`}`} aria-current={s === seg}>{SEGMENTS[s]}</Link>)}</div>
        <div className="panel" style={{ padding: rows.length ? "6px 14px" : undefined }}>
          {rows.length ? (
            <div style={{ overflowX: "auto" }}><table className="people">
              <thead><tr><th>الزبون</th><th>الرقم</th><th>الرصيد</th><th className="opt-col">الزيارات</th><th>آخر زيارة</th></tr></thead>
              <tbody>{rows.map((c) => <tr key={c.id}><td><Link href={`/app/customers/${c.id}`}>{c.name}</Link></td><td className="num"><span className="ltr">{displayPhone(c.phone)}</span></td><td className="num">{num(c.balance)}</td><td className="num opt-col">{num(c.visits)}</td><td>{ago(c.last_visit_at)}</td></tr>)}</tbody>
            </table></div>
          ) : <div className="empty"><p>{term || seg !== "all" ? "ما في حدا بهالبحث." : "لسا ما في زباين مسجلين."}</p></div>}
        </div>
        {total > PER && <div className="row">{page > 1 && <Link className="btn line sm" href={link({ p: String(page - 1) })}>السابق</Link>}<span className="small mute">صفحة {page} من {Math.ceil(total / PER)}</span>{page * PER < total && <Link className="btn line sm" href={link({ p: String(page + 1) })}>التالي</Link>}</div>}
      </div>
    </>
  );
}
