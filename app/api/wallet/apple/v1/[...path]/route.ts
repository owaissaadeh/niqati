import { q } from "@/lib/db";
import { appleConf, authorized, passResponse } from "@/lib/wallet/apple";
import { cardById, type WalletCard } from "@/lib/wallet/data";
export const dynamic = "force-dynamic";
/**
 * الواجهة اللي بيحكي معها الآيفون حسب مواصفات أبل:
 * devices/{جهاز}/registrations/{نوع}/{بطاقة} تسجيل وإلغاء، وبدون رقم البطاقة بترجع اللي تغيّر، وpasses/{نوع}/{بطاقة} آخر نسخة.
 */
type Ctx = { params: Promise<{ path: string[] }> };
const no = (status: number) => new Response(null, { status });
const okId = (s: string | undefined) => !!s && /^[\w.-]{1,100}$/.test(s);

async function owned(req: Request, type: string, serial: string): Promise<WalletCard | null> {
  if (type !== appleConf()?.type || !/^[0-9a-f-]{36}$/.test(serial)) return null;
  const c = await cardById(serial);
  return c && authorized(req.headers.get("authorization"), c.token) ? c : null;
}

export async function POST(req: Request, { params }: Ctx) {
  const [a, device, b, type, serial] = (await params).path;
  if (a === "log") return no(200);
  if (a !== "devices" || b !== "registrations" || !okId(device) || !serial) return no(404);
  const c = await owned(req, type, serial);
  if (!c) return no(401);
  const token = (await req.json().catch(() => null))?.pushToken;
  if (typeof token !== "string" || !/^[0-9a-fA-F]{16,200}$/.test(token)) return no(400);
  const [r] = await q(
    `insert into apple_passes(device, card_id, push_token) values ($1,$2,$3)
     on conflict (device, card_id) do update set push_token=excluded.push_token returning (xmax = 0) fresh`,
    [device, c.id, token],
  );
  return no(r.fresh ? 201 : 200);
}
export async function DELETE(req: Request, { params }: Ctx) {
  const [a, device, b, type, serial] = (await params).path;
  if (a !== "devices" || b !== "registrations" || !serial) return no(404);
  const c = await owned(req, type, serial);
  if (!c) return no(401);
  await q("delete from apple_passes where device=$1 and card_id=$2", [device, c.id]);
  return no(200);
}
export async function GET(req: Request, { params }: Ctx) {
  const [a, x, y, type] = (await params).path;
  if (a === "passes" && y) {
    const c = await owned(req, x, y);
    if (!c) return no(401);
    const since = Date.parse(req.headers.get("if-modified-since") ?? "");
    if (since >= Math.floor(c.wallet_ms / 1000) * 1000) return no(304);
    return passResponse(c);
  }
  if (a === "devices" && y === "registrations" && okId(x) && type === appleConf()?.type) {
    const since = Number(new URL(req.url).searchParams.get("passesUpdatedSince")) || 0;
    const rows = await q<{ id: string; ms: number }>(
      `select c.id, floor(extract(epoch from c.wallet_at)*1000)::float8 ms from apple_passes a join cards c on c.id=a.card_id
       where a.device=$1 and floor(extract(epoch from c.wallet_at)*1000) > $2::float8`,
      [x, since],
    );
    if (!rows.length) return no(204);
    return Response.json({ serialNumbers: rows.map((r) => r.id), lastUpdated: String(Math.max(...rows.map((r) => r.ms))) });
  }
  return no(404);
}
