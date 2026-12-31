/** تفعيل اشتراك بعد استلام الحوالة: npm run activate -- <slug> <months> */
import { q } from "../lib/db";
const [slug, months] = process.argv.slice(2);
const n = Number(months);
if (!slug || !Number.isInteger(n) || n < 1 || n > 36) {
  console.error("الاستعمال: npm run activate -- <slug> <months>");
  process.exit(1);
}
const [m] = await q(
  `update merchants set paid_until = greatest(now(), trial_ends_at, paid_until) + make_interval(months => $2)
   where slug=$1 returning name, to_char(paid_until,'YYYY-MM-DD') until`,
  [slug, n],
);
console.log(m ? `${m.name}: مفعّل لغاية ${m.until}` : "ما في محل بهالرمز");
process.exit(m ? 0 : 1);
