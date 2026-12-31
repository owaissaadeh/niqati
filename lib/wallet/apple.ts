import { createHash, timingSafeEqual } from "node:crypto";
import http2 from "node:http2";
import forge from "node-forge";
import { num } from "../format";
import { balanceLabel, statusText, THEMES } from "../program";
import { mark, strip } from "./art";
import { secret, siteUrl, type WalletCard } from "./data";
import { WWDR_G4 } from "./wwdr";
import { zip } from "./zip";

export function appleConf() {
  const type = process.env.APPLE_PASS_TYPE_ID?.trim();
  const team = process.env.APPLE_TEAM_ID?.trim();
  const cert = secret(process.env.APPLE_PASS_CERT);
  const key = secret(process.env.APPLE_PASS_KEY);
  const wwdr = secret(process.env.APPLE_WWDR_CERT) || WWDR_G4;
  return type && team && cert && key && wwdr && siteUrl() ? { type, team, cert, key, wwdr } : null;
}
export const appleOn = () => appleConf() !== null;

/** مشتق من رمز البطاقة السري، فما بنحتاج نخزن سر ثاني. */
export const passAuth = (cardToken: string) => createHash("sha256").update(`apple-pass:${cardToken}`).digest("hex");
export function authorized(header: string | null, cardToken: string) {
  const want = Buffer.from(`ApplePass ${passAuth(cardToken)}`);
  const got = Buffer.from(header ?? "");
  return got.length === want.length && timingSafeEqual(got, want);
}

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")})`;
export function passJson(c: WalletCard) {
  const k = appleConf()!;
  const p = c.p;
  const t = THEMES[p.theme];
  const url = `${siteUrl()}/c/${c.token}`;
  const qr = { format: "PKBarcodeFormatQR", message: url, messageEncoding: "iso-8859-1" };
  return {
    formatVersion: 1,
    passTypeIdentifier: k.type,
    teamIdentifier: k.team,
    serialNumber: c.id,
    organizationName: c.shop,
    description: `بطاقة ولاء ${c.shop}`,
    logoText: c.shop,
    backgroundColor: rgb(t.bg),
    foregroundColor: rgb(t.fg),
    labelColor: rgb(t.ink),
    webServiceURL: `${siteUrl()}/api/wallet/apple`,
    authenticationToken: passAuth(c.token),
    sharingProhibited: true,
    barcodes: [qr],
    storeCard: {
      headerFields: [{ key: "balance", label: balanceLabel(p), value: p.kind === "units" ? num(c.balance) : `${num(c.balance)}/${num(p.goal)}`, changeMessage: "رصيدك صار %@" }],
      primaryFields: [],
      secondaryFields: [
        { key: "reward", label: p.kind === "units" ? "الرصيد" : "المكافأة", value: p.reward },
        { key: "status", label: "وضع بطاقتك", value: statusText(p, c.balance) },
      ],
      auxiliaryFields: [{ key: "holder", label: "الاسم", value: c.name.split(" ")[0] }],
      backFields: [
        // تغيّر هالحقل هو اللي بيطلّع إشعار العرض على الآيفون.
        { key: "offer", label: "آخر عرض", value: c.offer ?? "ما في عروض حاليًا", changeMessage: "%@" },
        ...(p.terms ? [{ key: "terms", label: "الشروط", value: p.terms }] : []),
        { key: "link", label: "بطاقتك وبياناتك", value: url },
      ],
    },
  };
}

function sign(manifest: Buffer): Buffer {
  const k = appleConf()!;
  const cert = forge.pki.certificateFromPem(k.cert);
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifest.toString("binary"));
  p7.addCertificate(cert);
  p7.addCertificate(forge.pki.certificateFromPem(k.wwdr));
  p7.addSigner({
    key: k.key,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() as unknown as string },
    ],
  });
  p7.sign({ detached: true });
  return Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), "binary");
}
export async function pkpass(c: WalletCard): Promise<Buffer> {
  const [i1, i2, i3, l2, l3, s2, s3] = await Promise.all([mark(c.p, 29), mark(c.p, 58), mark(c.p, 87), mark(c.p, 100), mark(c.p, 150), strip(c.p, c.balance, 750, 288), strip(c.p, c.balance, 1125, 432)]);
  const files: Record<string, Buffer> = {
    "pass.json": Buffer.from(JSON.stringify(passJson(c))),
    "icon.png": i1, "icon@2x.png": i2, "icon@3x.png": i3, "logo@2x.png": l2, "logo@3x.png": l3, "strip@2x.png": s2, "strip@3x.png": s3,
  };
  const manifest = Buffer.from(JSON.stringify(Object.fromEntries(Object.entries(files).map(([n, b]) => [n, createHash("sha1").update(b).digest("hex")]))));
  return zip({ ...files, "manifest.json": manifest, signature: sign(manifest) });
}
export const passResponse = async (c: WalletCard) =>
  new Response(new Uint8Array(await pkpass(c)), { headers: { "content-type": "application/vnd.apple.pkpass", "content-disposition": 'attachment; filename="card.pkpass"', "last-modified": new Date(c.wallet_ms).toUTCString(), "cache-control": "private, no-store" } });

/** إشعار فاضي لأبل، والموبايل بيرجع يطلب البطاقة منا. بترجع الأجهزة اللي وصلها واللي انحذفت منها البطاقة. */
export async function applePush(tokens: string[], url = "https://api.push.apple.com"): Promise<{ sent: string[]; gone: string[] }> {
  const out = { sent: [] as string[], gone: [] as string[] };
  if (!tokens.length) return out;
  const k = appleConf()!;
  const s = http2.connect(url, { cert: k.cert, key: k.key });
  let broken: Error | null = null;
  s.on("error", (e) => (broken = e));
  try {
    for (let i = 0; i < tokens.length; i += 50) {
      if (broken) throw broken;
      await Promise.all(
        tokens.slice(i, i + 50).map(
          (t) =>
            new Promise<void>((done) => {
              const r = s.request({ ":method": "POST", ":path": `/3/device/${t}`, "apns-topic": k.type });
              let status = 0;
              r.setTimeout(8000, () => r.close());
              r.on("response", (h) => (status = Number(h[":status"])));
              r.on("error", () => {});
              r.on("close", () => {
                if (status === 200) out.sent.push(t);
                else if (status === 410) out.gone.push(t);
                else console.error("apple push failed", status);
                done();
              });
              r.resume();
              r.end("{}");
            }),
        ),
      );
    }
  } finally {
    s.close();
  }
  return out;
}
