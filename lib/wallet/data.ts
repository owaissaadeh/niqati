import { q } from "../db";
import type { Program } from "../program";

/** عنوان الموقع لازم يكون ثابت، لأن جوجل وأبل بيرجعوا يطلبوا منه الصور والتحديثات. */
export const siteUrl = () => (process.env.APP_URL ?? "").replace(/\/$/, "");
/** بنقبل النص مباشرة أو base64، لأن خانات المتغيرات بتخرّب الأسطر أحيانًا. */
export const secret = (v: string | undefined) => (!v ? "" : /^\s*(\{|-----BEGIN)/.test(v) ? v.replaceAll("\\n", v.trim().startsWith("{") ? "\\n" : "\n") : Buffer.from(v, "base64").toString("utf8"));

export interface WalletCard {
  id: string;
  token: string;
  name: string;
  balance: number;
  wallet_ms: number;
  google_at: Date | null;
  offer: string | null;
  merchant_id: string;
  shop: string;
  slug: string;
  p: Program;
}
const SQL = `select c.id, c.token, c.name, c.balance, c.google_at, floor(extract(epoch from c.wallet_at)*1000)::float8 wallet_ms,
  case when c.marketing then (select body from messages x where x.card_id=c.id order by x.id desc limit 1) end offer,
  c.merchant_id, m.name shop, m.slug, to_jsonb(p) p
  from cards c join merchants m on m.id=c.merchant_id join programs p on p.merchant_id=c.merchant_id`;
export const cardById = async (id: string) => (await q<WalletCard>(`${SQL} where c.id=$1`, [id]))[0];
export const cardByToken = async (token: string) => (await q<WalletCard>(`${SQL} where c.token=$1`, [token]))[0];
export const cardsByIds = (ids: string[]) => q<WalletCard>(`${SQL} where c.id = any($1::uuid[])`, [ids]);
