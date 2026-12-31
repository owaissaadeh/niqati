import * as webpush from "web-push";
import { q } from "./db";

const pub = process.env.VAPID_PUBLIC_KEY;
const priv = process.env.VAPID_PRIVATE_KEY;
export const pushKey = pub && priv ? pub : null;
if (pub && priv) webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://example.com", pub, priv);

/** خدمات الإشعارات المعروفة بس، حتى ما حدا يستعمل الاشتراك ليخلي خادمنا يبعث طلبات لعناوين داخلية. */
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
export function validEndpoint(u: string): boolean {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.port && HOSTS.some((h) => h.test(x.hostname));
  } catch {
    return false;
  }
}

/** بترجع البطاقات اللي وصلها إشعار فعلًا. فشل الإشعار ما بيوقف العملية الأساسية. */
export async function pushTo(items: { cardId: string; title: string; body: string; url: string }[]): Promise<Set<string>> {
  if (!pushKey || !items.length) return new Set();
  const by = new Map(items.map((i) => [i.cardId, i]));
  const subs = await q("select * from push_subs where card_id = any($1::uuid[])", [[...by.keys()]]);
  const reached = new Set<string>();
  for (let i = 0; i < subs.length; i += 25) {
    await Promise.all(
      subs.slice(i, i + 25).map(async (s) => {
        const m = by.get(s.card_id)!;
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title: m.title, body: m.body, url: m.url }),
            { TTL: 86400, timeout: 8000 },
          );
          reached.add(s.card_id);
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) await q("delete from push_subs where endpoint=$1", [s.endpoint]);
          else console.error("push failed", e?.statusCode ?? e?.message);
        }
      }),
    );
  }
  return reached;
}
