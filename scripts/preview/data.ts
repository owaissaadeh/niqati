/** بيطلّع بيانات المحل التجريبي لنسخة العرض. */
import { writeFileSync } from "node:fs";
import { q } from "../../lib/db";
const [m] = await q("select id, name from merchants where slug='demo2026'");
const [program] = await q("select * from programs where merchant_id=$1", [m.id]);
const customers = await q("select id, token, name, phone, balance, visits, rewards from cards where merchant_id=$1 order by (name='سارة') desc, abs(balance-5), created_at", [m.id]);
const ev = await q("select id, card_id, kind, delta, created_at at from events where merchant_id=$1 and undone_at is null order by id desc", [m.id]);
for (const c of customers) c.events = ev.filter((e) => e.card_id === c.id).slice(0, 8).map(({ card_id, ...e }) => (void card_id, e));
writeFileSync(process.argv[2], JSON.stringify({ shop: m.name, program, customers }));
process.exit(0);
