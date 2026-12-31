import { q } from "./db";
import { pushTo } from "./push";
import { walletSync } from "./wallet";

export const SEGMENTS = {
  all: "كل الزباين",
  absent: "الغايبين",
  ready: "مكافأتهم جاهزة",
  fresh: "انضموا هالأسبوع",
} as const;
export type Segment = keyof typeof SEGMENTS;

/** كل الشروط بتفترض: c = cards و p = programs. */
export const SEGMENT_SQL: Record<Segment, string> = {
  all: "true",
  absent: "c.last_visit_at is not null and c.last_visit_at < now() - make_interval(days => p.winback_days)",
  ready: "p.kind <> 'units' and c.balance >= p.goal",
  fresh: "c.created_at > now() - interval '7 days'",
};

export const personalize = (body: string, name: string) => body.replaceAll("{الاسم}", name.split(" ")[0]);

type Target = { id: string; name: string; token: string };
async function deliver(m: { id: string; name: string }, targets: Target[], body: string, source: "campaign" | "winback" | "birthday", campaignId: string | null) {
  if (!targets.length) return 0;
  const bodies = targets.map((t) => personalize(body, t.name));
  await q(
    `insert into messages(merchant_id, card_id, campaign_id, source, body, expires_at)
     select $1, x.card, $2, $3, x.body, now() + interval '14 days'
     from unnest($4::uuid[], $5::text[]) x(card, body)`,
    [m.id, campaignId, source, targets.map((t) => t.id), bodies],
  );
  const [web, wallet] = await Promise.all([
    pushTo(targets.map((t, i) => ({ cardId: t.id, title: m.name, body: bodies[i], url: `/c/${t.token}` }))),
    walletSync(targets.map((t) => t.id), new Map(targets.map((t, i) => [t.id, bodies[i]]))),
  ]);
  return new Set([...web, ...wallet]).size;
}

/** الحملات بتروح بس للي وافقوا على العروض. */
export async function sendCampaign(m: { id: string; name: string }, segment: Segment, body: string) {
  const targets = await q<Target>(
    `select c.id, c.name, c.token from cards c join programs p on p.merchant_id=c.merchant_id
     where c.merchant_id=$1 and c.marketing and ${SEGMENT_SQL[segment]}`,
    [m.id],
  );
  if (!targets.length) return { sent: 0, pushed: 0 };
  const [c] = await q("insert into campaigns(merchant_id, segment, body, sent) values ($1,$2,$3,$4) returning id", [m.id, segment, body, targets.length]);
  const pushed = await deliver(m, targets, body, "campaign", c.id);
  await q("update campaigns set pushed=$2 where id=$1", [c.id, pushed]);
  return { sent: targets.length, pushed };
}

/** مهمة يومية: رسالة وحدة لكل غياب، ورسالة وحدة لكل عيد ميلاد. آمنة لو اشتغلت أكثر من مرة. */
export async function runDaily() {
  const ms = await q(
    `select m.id, m.name, p.* from merchants m join programs p on p.merchant_id=m.id
     where (p.winback_on or p.birthday_on) and greatest(m.trial_ends_at, m.paid_until) > now()`,
  );
  let winback = 0;
  let birthday = 0;
  for (const m of ms) {
    if (m.winback_on && m.winback_msg) {
      const t = await q<Target>(
        `select c.id, c.name, c.token from cards c join programs p on p.merchant_id=c.merchant_id
         where c.merchant_id=$1 and c.marketing and ${SEGMENT_SQL.absent}
           and not exists (select 1 from messages x where x.card_id=c.id and x.source='winback' and x.created_at > c.last_visit_at)`,
        [m.id],
      );
      await deliver(m as any, t, m.winback_msg, "winback", null);
      winback += t.length;
    }
    if (m.birthday_on && m.birthday_msg) {
      const t = await q<Target>(
        `select c.id, c.name, c.token from cards c
         where c.merchant_id=$1 and c.marketing and c.birthday is not null
           and to_char(c.birthday,'MMDD') = to_char(now() at time zone 'Asia/Amman','MMDD')
           and not exists (select 1 from messages x where x.card_id=c.id and x.source='birthday' and x.created_at > now() - interval '300 days')`,
        [m.id],
      );
      await deliver(m as any, t, m.birthday_msg, "birthday", null);
      birthday += t.length;
    }
  }
  return { winback, birthday };
}
