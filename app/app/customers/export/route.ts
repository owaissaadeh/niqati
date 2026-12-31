import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import { displayPhone } from "@/lib/phone";
/** الاسم بيكتبه الزبون، فأي قيمة بتبلّش برمز معادلة بنحط قبلها فاصلة عليا حتى ما ينفذها إكسل. */
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
};
export async function GET() {
  const me = await requireOwner();
  const rows = await q(
    `select name, phone, birthday::text birthday, balance, visits, rewards, spent_fils::float8 spent, marketing,
       to_char(last_visit_at at time zone 'Asia/Amman','YYYY-MM-DD') last, to_char(created_at at time zone 'Asia/Amman','YYYY-MM-DD') joined
     from cards where merchant_id=$1 order by created_at`,
    [me.merchant_id],
  );
  const lines = [["الاسم", "الموبايل", "الميلاد", "الرصيد", "الزيارات", "المكافآت", "المشتريات بالدينار", "موافق على العروض", "آخر زيارة", "تاريخ التسجيل"], ...rows.map((r) => [r.name, displayPhone(r.phone), r.birthday, r.balance, r.visits, r.rewards, (r.spent / 1000).toFixed(3), r.marketing ? "نعم" : "لا", r.last, r.joined])];
  return new Response("\uFEFF" + lines.map((l) => l.map(cell).join(",")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="customers.csv"', "cache-control": "no-store" },
  });
}
