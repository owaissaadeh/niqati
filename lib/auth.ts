import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { q } from "./db";
import { sha256 } from "./password";

const COOKIE = "session";
const DAYS = 30;

export interface Me {
  id: string;
  name: string;
  email: string;
  role: "owner" | "staff";
  merchant_id: string;
  merchant: string;
  slug: string;
  trial_ends_at: Date;
  paid_until: Date | null;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions(token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))", [sha256(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: (await origin()).startsWith("https:"), path: "/", maxAge: DAYS * 86400 });
}
export async function endSession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) await q("delete from sessions where token_hash=$1", [sha256(t)]);
  c.delete(COOKIE);
}
export const getMe = cache(async (): Promise<Me | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [u] = await q<Me>(
    `select u.id, u.name, u.email, u.role, u.merchant_id, m.name merchant, m.slug, m.trial_ends_at, m.paid_until
     from sessions s join users u on u.id=s.user_id join merchants m on m.id=u.merchant_id
     where s.token_hash=$1 and s.expires_at > now() and u.active`,
    [sha256(t)],
  );
  return u ?? null;
});
export async function requireUser(): Promise<Me> {
  return (await getMe()) ?? redirect("/login");
}
export async function requireOwner(): Promise<Me> {
  const me = await requireUser();
  if (me.role !== "owner") redirect("/app/scan");
  return me;
}

/** عنوان الموقع لروابط QR. بالإنتاج حدّد APP_URL حتى ما نعتمد على ترويسة الطلب. */
export async function origin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
export async function clientIp(): Promise<string> {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
