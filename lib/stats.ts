import { q } from "./db";

export async function dashboard(merchantId: string, days: number) {
  const [s] = await q(
    `with e as (select card_id, kind from events where merchant_id=$1 and undone_at is null and created_at > now() - make_interval(days => $2)),
     v as (select card_id from e where kind in ('earn','use') group by card_id)
     select (select count(*) from cards where merchant_id=$1)::int customers,
       (select count(*) from cards where merchant_id=$1 and created_at > now() - make_interval(days => $2))::int joined,
       (select count(*) from e where kind in ('earn','use'))::int visits,
       (select count(*) from e where kind = 'redeem')::int redeemed,
       (select count(*) from v)::int active,
       (select count(*) from v join cards c on c.id=v.card_id where c.visits >= 2)::int returned,
       (select count(*) from cards c join programs p on p.merchant_id=c.merchant_id
          where c.merchant_id=$1 and c.last_visit_at < now() - make_interval(days => p.winback_days))::int absent,
       (select count(*) from cards c join programs p on p.merchant_id=c.merchant_id
          where c.merchant_id=$1 and p.kind <> 'units' and c.balance >= p.goal)::int ready`,
    [merchantId, days],
  );
  const daily = await q<{ d: string; n: number }>(
    `select to_char(g,'YYYY-MM-DD') d, count(e.id)::int n
     from generate_series((now() at time zone 'Asia/Amman')::date - ($2::int - 1), (now() at time zone 'Asia/Amman')::date, interval '1 day') g
     left join events e on e.merchant_id=$1 and e.undone_at is null and e.kind in ('earn','use')
       and (e.created_at at time zone 'Asia/Amman')::date = g::date
     group by g order by g`,
    [merchantId, days],
  );
  const hours = await q<{ h: number; n: number }>(
    `select extract(hour from created_at at time zone 'Asia/Amman')::int h, count(*)::int n from events
     where merchant_id=$1 and undone_at is null and kind in ('earn','use') and created_at > now() - make_interval(days => $2)
     group by 1`,
    [merchantId, days],
  );
  return { ...(s as Record<"customers" | "joined" | "visits" | "redeemed" | "active" | "returned" | "absent" | "ready", number>), daily, quiet: quietWindow(hours) };
}

/** أهدأ 3 ساعات متتالية بين أول وآخر ساعة فيها حركة. أقل من 30 زيارة ما بيكفي للحكم. */
export function quietWindow(hours: { h: number; n: number }[]): { from: number; to: number; n: number; total: number } | null {
  const total = hours.reduce((a, b) => a + b.n, 0);
  if (total < 30) return null;
  const by = new Map(hours.map((x) => [x.h, x.n]));
  const first = Math.min(...by.keys());
  const last = Math.max(...by.keys());
  if (last - first < 5) return null;
  let best: { from: number; to: number; n: number; total: number } | null = null;
  for (let h = first; h + 2 <= last; h++) {
    const n = (by.get(h) ?? 0) + (by.get(h + 1) ?? 0) + (by.get(h + 2) ?? 0);
    if (!best || n < best.n) best = { from: h, to: h + 3, n, total };
  }
  return best;
}
