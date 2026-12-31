import { q } from "../db";
import { appleOn, applePush } from "./apple";
import { cardsByIds, type WalletCard } from "./data";
import { googleClass, googleErase, googleOn, googleUpdate } from "./google";

async function batches<T>(xs: T[], size: number, fn: (x: T) => Promise<void>) {
  for (let i = 0; i < xs.length; i += size) await Promise.all(xs.slice(i, i + size).map(fn));
}
/**
 * بتحدّث البطاقات المحفوظة بالمحافظ، ومع messages بتبعث العرض كإشعار. بترجع البطاقات اللي وصلها.
 * فشل المحفظة ما لازم يوقف الختم أو الحملة، فالأخطاء بتنسجل وبس.
 */
export async function walletSync(cardIds: string[], messages?: Map<string, string>): Promise<Set<string>> {
  const reached = new Set<string>();
  const [g, a] = [googleOn(), appleOn()];
  if (!cardIds.length || (!g && !a)) return reached;
  await q("update cards set wallet_at=greatest(now(), wallet_at + interval '1 millisecond') where id = any($1::uuid[])", [cardIds]);
  await Promise.all([
    g && (async () => {
      const cards = (await cardsByIds(cardIds)).filter((c) => c.google_at);
      await batches(cards, 10, async (c) => {
        try {
          if (await googleUpdate(c, messages?.get(c.id))) reached.add(c.id);
        } catch (e: any) {
          console.error("google wallet failed", e?.message);
        }
      });
    })(),
    a && (async () => {
      try {
        const regs = await q<{ card_id: string; push_token: string }>("select card_id, push_token from apple_passes where card_id = any($1::uuid[])", [cardIds]);
        const r = await applePush([...new Set(regs.map((x) => x.push_token))]);
        const sent = new Set(r.sent);
        for (const x of regs) if (sent.has(x.push_token)) reached.add(x.card_id);
        if (r.gone.length) await q("delete from apple_passes where push_token = any($1::text[])", [r.gone]);
      } catch (e: any) {
        console.error("apple wallet failed", e?.message);
      }
    })(),
  ]);
  return reached;
}

/** لما التاجر يغيّر تصميم بطاقته أو مكافأته. */
export async function walletProgram(merchantId: string) {
  if (!googleOn() && !appleOn()) return;
  const ids = (await q<{ id: string }>("select id from cards c where merchant_id=$1 and (google_at is not null or exists (select 1 from apple_passes a where a.card_id=c.id))", [merchantId])).map((r) => r.id);
  if (!ids.length) return;
  if (googleOn()) {
    try {
      const [c] = (await cardsByIds(ids.slice(0, 1))) as WalletCard[];
      if (c) await googleClass(c);
    } catch (e: any) {
      console.error("google wallet failed", e?.message);
    }
  }
  await walletSync(ids);
}
/** بعد حذف الزبون: بنمسح اسمه من جوجل. بطاقة أبل موجودة على موبايله هو بس. */
export async function walletErase(card: { id: string; google_at: Date | null }) {
  if (!card.google_at || !googleOn()) return;
  await googleErase(card.id).catch((e) => console.error("google wallet failed", e?.message));
}
