import { createSign } from "node:crypto";
import { num } from "../format";
import { balanceLabel, statusText, THEMES } from "../program";
import { secret, siteUrl, type WalletCard } from "./data";

const API = "https://walletobjects.googleapis.com/walletobjects/v1";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function conf() {
  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID?.trim();
  if (!issuer || !siteUrl()) return null;
  try {
    const k = JSON.parse(secret(process.env.GOOGLE_WALLET_KEY));
    return k.client_email && k.private_key ? { issuer, email: k.client_email as string, key: k.private_key as string } : null;
  } catch {
    return null;
  }
}
export const googleOn = () => conf() !== null;

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(claims: object, key: string) {
  const head = `${b64({ alg: "RS256", typ: "JWT" })}.${b64(claims)}`;
  return `${head}.${createSign("RSA-SHA256").update(head).sign(key, "base64url")}`;
}

let cached: { token: string; until: number; email: string } | null = null;
async function accessToken(c: NonNullable<ReturnType<typeof conf>>) {
  if (cached && cached.email === c.email && cached.until > Date.now()) return cached.token;
  const iat = Math.floor(Date.now() / 1000);
  const assertion = jwt({ iss: c.email, scope: "https://www.googleapis.com/auth/wallet_object.issuer", aud: TOKEN_URL, iat, exp: iat + 3600 }, c.key);
  const r = await fetch(TOKEN_URL, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }), signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`google token ${r.status}`);
  const j = await r.json();
  cached = { token: j.access_token, until: Date.now() + (j.expires_in - 120) * 1000, email: c.email };
  return cached.token;
}
async function call(method: string, path: string, body: object): Promise<{ status: number; json: any }> {
  const c = conf()!;
  const r = await fetch(`${API}/${path}`, { method, headers: { authorization: `Bearer ${await accessToken(c)}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) });
  const json = await r.json().catch(() => null);
  if (!r.ok && r.status !== 404 && r.status !== 409) throw new Error(`google ${method} ${path.split("/")[0]} ${r.status}: ${json?.error?.message ?? ""}`);
  return { status: r.status, json };
}
/** بنعدّل، وإذا مش موجود بننشئه. لو طلبين أنشأوه بنفس اللحظة بنرجع نعدّل. */
async function upsert(kind: "loyaltyClass" | "loyaltyObject", body: { id: string }) {
  const path = `${kind}/${body.id}`;
  const a = await call("PATCH", path, body);
  if (a.status !== 404) return a.json;
  const b = await call("POST", kind, body);
  return b.status === 409 ? (await call("PATCH", path, body)).json : b.json;
}

const classId = (merchantId: string) => `${conf()!.issuer}.m_${merchantId}`;
const objectId = (cardId: string) => `${conf()!.issuer}.c_${cardId}`;
const img = (uri: string, ar: string) => ({ sourceUri: { uri }, contentDescription: { defaultValue: { language: "ar", value: ar } } });

export function classBody(c: Pick<WalletCard, "merchant_id" | "shop" | "slug" | "p">) {
  // رقم التصميم بالرابط حتى جوجل ما تضل عارضة الشعار القديم.
  const v = Buffer.from(`${c.p.theme}-${c.p.icon}-${c.p.logo?.length ?? 0}`).toString("base64url");
  return {
    id: classId(c.merchant_id),
    issuerName: c.shop,
    programName: c.shop,
    programLogo: img(`${siteUrl()}/api/wallet/logo/${c.slug}?v=${v}`, c.shop),
    hexBackgroundColor: THEMES[c.p.theme].bg,
    reviewStatus: "UNDER_REVIEW",
    countryCode: "JO",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
  };
}
export function objectBody(c: WalletCard) {
  const p = c.p;
  const url = `${siteUrl()}/c/${c.token}`;
  const v = [p.kind, p.goal, p.theme, p.icon, c.balance].join("-");
  return {
    id: objectId(c.id),
    classId: classId(c.merchant_id),
    state: "ACTIVE",
    accountName: c.name,
    loyaltyPoints: { label: balanceLabel(p), balance: { string: p.kind === "units" ? num(c.balance) : `${num(c.balance)} / ${num(p.goal)}` } },
    barcode: { type: "QR_CODE", value: url },
    heroImage: img(`${siteUrl()}/api/wallet/strip/${c.id}?v=${v}`, statusText(p, c.balance)),
    textModulesData: [
      { id: "reward", header: p.kind === "units" ? "الرصيد" : "المكافأة", body: p.reward },
      { id: "status", header: "وضع بطاقتك", body: statusText(p, c.balance) },
      ...(p.terms ? [{ id: "terms", header: "الشروط", body: p.terms }] : []),
    ],
    linksModuleData: { uris: [{ id: "card", uri: url, description: "افتح بطاقتك" }] },
  };
}

/** بننشئ البطاقة عند جوجل أول، فالرابط بيضل قصير ومضمون. */
export async function googleSaveUrl(c: WalletCard): Promise<string> {
  const k = conf()!;
  await upsert("loyaltyClass", classBody(c));
  await upsert("loyaltyObject", objectBody(c));
  const claims = { iss: k.email, aud: "google", typ: "savetowallet", iat: Math.floor(Date.now() / 1000), origins: [siteUrl()], payload: { loyaltyObjects: [{ id: objectId(c.id), classId: classId(c.merchant_id) }] } };
  return `https://pay.google.com/gp/v/save/${jwt(claims, k.key)}`;
}
export const googleClass = (c: WalletCard) => upsert("loyaltyClass", classBody(c));

/** بترجع true إذا البطاقة محفوظة فعلًا بمحفظة الزبون. */
export async function googleUpdate(c: WalletCard, message?: string): Promise<boolean> {
  const r = await call("PATCH", `loyaltyObject/${objectId(c.id)}`, objectBody(c));
  if (r.status === 404 || !r.json?.hasUsers) return false;
  if (message) {
    const now = Date.now();
    await call("POST", `loyaltyObject/${objectId(c.id)}/addMessage`, {
      message: { id: `m${now}`, header: c.shop, body: message, messageType: "TEXT_AND_NOTIFY", displayInterval: { start: { date: new Date(now).toISOString() }, end: { date: new Date(now + 14 * 864e5).toISOString() } } },
    });
  }
  return true;
}
/** جوجل ما بتسمح بحذف البطاقة، فبننهيها وبنمسح بيانات الزبون منها. */
export async function googleErase(cardId: string) {
  await call("PATCH", `loyaltyObject/${objectId(cardId)}`, { state: "EXPIRED", accountName: "محذوف", barcode: null, heroImage: null, messages: [], textModulesData: [], linksModuleData: null });
}
