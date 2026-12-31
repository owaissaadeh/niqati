import { randomBytes } from "node:crypto";
import { q, tx, type Q } from "./db";
import type { Program } from "./program";

export interface Card {
  id: string;
  merchant_id: string;
  token: string;
  name: string;
  phone: string;
  birthday: string | null;
  balance: number;
  visits: number;
  rewards: number;
  spent_fils: number;
  last_visit_at: Date | null;
  marketing: boolean;
  created_at: Date;
}
export const CARD_COLS = `c.id, c.merchant_id, c.token, c.name, c.phone, c.birthday::text birthday, c.balance, c.visits,
  c.rewards, c.spent_fils::float8 spent_fils, c.last_visit_at, c.marketing, c.created_at`;

export type Op =
  | { kind: "earn"; amountFils?: number; force?: boolean }
  | { kind: "redeem" }
  | { kind: "topup"; units: number }
  | { kind: "use" };

export type Code = "not_found" | "inactive" | "cooldown" | "amount" | "not_ready" | "empty" | "wrong_kind" | "nothing_to_undo";
export class LoyaltyError extends Error {
  constructor(public code: Code, message: string) {
    super(message);
  }
}

export const UNDO_MINUTES = 10;
export const newToken = () => randomBytes(18).toString("base64url");
export const isActive = (m: { trial_ends_at: Date; paid_until: Date | null }, now = new Date()) =>
  m.trial_ends_at > now || (m.paid_until !== null && m.paid_until > now);

/** سجل العمليات هو المرجع، وأرقام البطاقة بتنحسب منه من جديد بعد كل عملية. */
async function recompute(t: Q, cardId: string): Promise<Card> {
  const [c] = await t<Card>(
    `update cards c set
       balance = s.balance, visits = s.visits, rewards = s.rewards, spent_fils = s.spent, last_visit_at = s.last
     from (
       select coalesce(sum(delta),0)::int balance,
              count(*) filter (where kind in ('earn','use'))::int visits,
              count(*) filter (where kind = 'redeem')::int rewards,
              coalesce(sum(amount_fils),0)::bigint spent,
              max(created_at) filter (where kind in ('earn','use','redeem')) last
       from events where card_id = $1 and undone_at is null
     ) s where c.id = $1 returning ${CARD_COLS}`,
    [cardId],
  );
  return c;
}

/**
 * بينفّذ عملية وحدة على بطاقة. opKey بيجي من شاشة الماسح: لو انضغط الزر مرتين أو انقطع النت
 * وانبعث الطلب من جديد، بترجع نفس النتيجة بدون ختم ثاني.
 */
export async function applyOp(a: { merchantId: string; userId: string | null; cardId: string; op: Op; opKey: string }): Promise<{ card: Card; delta: number; repeated: boolean }> {
  return tx(async (t) => {
    const [card] = await t<Card>(`select ${CARD_COLS} from cards c where c.id=$1 and c.merchant_id=$2 for update`, [a.cardId, a.merchantId]);
    if (!card) throw new LoyaltyError("not_found", "ما لقينا هاي البطاقة عندك.");

    const [dup] = await t("select delta, card_id from events where merchant_id=$1 and op_key=$2", [a.merchantId, a.opKey]);
    if (dup) {
      if (dup.card_id !== card.id) throw new LoyaltyError("not_found", "صار خطأ بالعملية. امسح البطاقة من جديد.");
      return { card, delta: dup.delta, repeated: true };
    }

    const [p] = await t<Program & { trial_ends_at: Date; paid_until: Date | null }>(
      "select p.*, m.trial_ends_at, m.paid_until from programs p join merchants m on m.id=p.merchant_id where p.merchant_id=$1",
      [a.merchantId],
    );
    const { op } = a;
    const prepaid = p.kind === "units";
    if (prepaid !== (op.kind === "topup" || op.kind === "use")) throw new LoyaltyError("wrong_kind", "هاي العملية مش متاحة بنوع برنامجك.");
    // الزبون ما بيخسر حقه إذا التاجر ما جدّد: الاستلام والاستهلاك بضلوا شغالين.
    if ((op.kind === "earn" || op.kind === "topup") && !isActive(p)) throw new LoyaltyError("inactive", "اشتراكك منتهي. جدّده عشان ترجع تضيف، والزباين بقدروا يستلموا مكافآتهم عادي.");

    let delta: number;
    let amount: number | null = null;
    if (op.kind === "earn") {
      if (p.cooldown_min > 0 && !op.force) {
        const [recent] = await t(
          "select 1 from events where card_id=$1 and kind='earn' and undone_at is null and created_at > now() - make_interval(mins => $2) limit 1",
          [card.id, p.cooldown_min],
        );
        if (recent) throw new LoyaltyError("cooldown", `هالبطاقة انضافلها قبل أقل من ${p.cooldown_min} دقيقة.`);
      }
      amount = op.amountFils ?? null;
      if (p.kind === "points") {
        if (!amount || amount <= 0 || !Number.isInteger(amount)) throw new LoyaltyError("amount", "اكتب قيمة الفاتورة.");
        delta = Math.floor((amount * p.points_per_jod) / 1000);
        if (delta < 1) throw new LoyaltyError("amount", "قيمة الفاتورة أقل من نقطة وحدة.");
      } else delta = 1;
    } else if (op.kind === "redeem") {
      if (card.balance < p.goal) throw new LoyaltyError("not_ready", "المكافأة لسا ما جهزت.");
      delta = -p.goal;
    } else if (op.kind === "topup") {
      if (!Number.isInteger(op.units) || op.units < 1 || op.units > 500) throw new LoyaltyError("amount", "عدد الباقة لازم يكون بين 1 و500.");
      delta = op.units;
    } else {
      if (card.balance < 1) throw new LoyaltyError("empty", "رصيد الزبون خالص. اشحنله باقة جديدة.");
      delta = -1;
    }
    await t(
      "insert into events(merchant_id, card_id, user_id, kind, delta, amount_fils, op_key) values ($1,$2,$3,$4,$5,$6,$7)",
      [a.merchantId, card.id, a.userId, op.kind, delta, amount, a.opKey],
    );
    return { card: await recompute(t, card.id), delta, repeated: false };
  });
}

/** التراجع لآخر عملية بس، وخلال 10 دقايق. الموظف بيتراجع عن عمليته هو، والمالك عن أي عملية. */
export async function undoLast(a: { merchantId: string; userId: string; owner: boolean; cardId: string }): Promise<Card> {
  return tx(async (t) => {
    const [card] = await t("select id from cards where id=$1 and merchant_id=$2 for update", [a.cardId, a.merchantId]);
    if (!card) throw new LoyaltyError("not_found", "ما لقينا هاي البطاقة عندك.");
    const [e] = await t(
      `select id, user_id, created_at > now() - make_interval(mins => $2) fresh from events
       where card_id=$1 and undone_at is null order by id desc limit 1`,
      [a.cardId, UNDO_MINUTES],
    );
    if (!e || !e.fresh || (!a.owner && e.user_id !== a.userId)) throw new LoyaltyError("nothing_to_undo", `ما في عملية بتقدر تتراجع عنها. التراجع متاح ${UNDO_MINUTES} دقايق بعد العملية.`);
    await t("update events set undone_at=now(), undone_by=$2 where id=$1", [e.id, a.userId]);
    return recompute(t, a.cardId);
  });
}

export async function createCard(a: { merchantId: string; name: string; phone: string; birthday: string | null; marketing: boolean }): Promise<{ token: string } | null> {
  const [r] = await q<{ token: string }>(
    `insert into cards(merchant_id, token, name, phone, birthday, marketing, marketing_at)
     values ($1,$2,$3,$4,$5,$6, case when $6 then now() end)
     on conflict (merchant_id, phone) do nothing returning token`,
    [a.merchantId, newToken(), a.name, a.phone, a.birthday, a.marketing],
  );
  return r ?? null;
}
