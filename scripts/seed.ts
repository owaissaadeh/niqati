/** بيانات تجريبية للتطوير المحلي بس: npm run seed */
import { randomUUID } from "node:crypto";
import { q } from "../lib/db";
import { hashPassword } from "../lib/password";
import { newToken } from "../lib/loyalty";

if (process.env.DATABASE_URL && !process.argv.includes("--force")) {
  console.error("في DATABASE_URL. البيانات التجريبية للقاعدة المحلية بس.");
  process.exit(1);
}
const NAMES = "سارة خالد نور ليث رنا عمر دانا يزن هبة زيد لين كريم ميس فارس تالا سيف جود رامي سلمى بشار".split(" ");
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

await q("delete from merchants where slug='demo2026'");
const [m] = await q("insert into merchants(name,slug,sector,city,trial_ends_at,created_at) values ('قهوة الدوّار','demo2026','cafe','عمّان', now()+interval '30 days', now()-interval '60 days') returning id");
await q("insert into programs(merchant_id,kind,goal,reward,theme,icon,winback_msg,birthday_msg) values ($1,'stamps',8,'قهوة على حسابنا','shemagh','cup','{الاسم}، اشتقنالك! مُرّ علينا هالأسبوع.','كل عام وانت بخير يا {الاسم}!')", [m.id]);
const pass = await hashPassword("demo-pass-2026");
const users: string[] = [];
for (const [e, n, r] of [["owner@demo.test", "أحمد التجريبي", "owner"], ["staff@demo.test", "موظف الكاشير", "staff"]])
  users.push((await q("insert into users(merchant_id,email,pass_hash,name,role) values ($1,$2,$3,$4,$5) returning id", [m.id, e, pass, n, r]))[0].id);
const weights = [0, 0, 0, 0, 0, 0, 0, 5, 9, 9, 7, 5, 4, 3, 2, 1, 2, 5, 7, 9, 8, 6, 3, 0];
const hour = () => { let x = rnd() * weights.reduce((a, b) => a + b); return weights.findIndex((w) => (x -= w) < 0); };
for (let i = 0; i < 64; i++) {
  const joined = Math.floor(rnd() * 58) + 1;
  const [c] = await q("insert into cards(merchant_id,token,name,phone,marketing,created_at) values ($1,$2,$3,$4,$5, now()-make_interval(days=>$6)) returning id", [m.id, newToken(), NAMES[i % 20], "96279" + String(i * 137).padStart(7, "0"), rnd() > 0.35, joined]);
  const quits = rnd() < 0.3 ? joined * 0.6 : 0;
  let bal = 0;
  for (let d = joined; d > Math.max(quits, 1); d -= 1 + rnd() * 9) {
    const at = `(date_trunc('day', now() at time zone 'Asia/Amman') - make_interval(days=>${Math.floor(d)}) + make_interval(hours=>${hour()}, mins=>${Math.floor(rnd() * 60)})) at time zone 'Asia/Amman'`;
    const add = (kind: string, delta: number, plus = "") => q(`insert into events(merchant_id,card_id,user_id,kind,delta,op_key,created_at) values ($1,$2,$3,$4,$5,$6, ${at} ${plus})`, [m.id, c.id, users[rnd() > 0.3 ? 1 : 0], kind, delta, randomUUID()]);
    await add("earn", 1);
    if (++bal === 8) { await add("redeem", -8, "+ interval '1 minute'"); bal = 0; }
  }
  await q(`update cards set balance=s.b, visits=s.v, rewards=s.r, last_visit_at=s.l from (select coalesce(sum(delta),0)::int b, count(*) filter (where kind='earn')::int v, count(*) filter (where kind='redeem')::int r, max(created_at) l from events where card_id=$1) s where id=$1`, [c.id]);
}
console.log("جاهز. ادخل بـ owner@demo.test أو staff@demo.test وكلمة السر demo-pass-2026");
process.exit(0);
