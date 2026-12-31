import { execFileSync } from "node:child_process";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import http2 from "node:http2";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { q } from "@/lib/db";
import { applyOp, createCard } from "@/lib/loyalty";
import { sendCampaign } from "@/lib/messages";
import { walletErase, walletSync } from "@/lib/wallet";
import { applePush, passAuth, pkpass } from "@/lib/wallet/apple";
import { cardById, cardByToken } from "@/lib/wallet/data";
import { googleSaveUrl } from "@/lib/wallet/google";
import { mark, strip } from "@/lib/wallet/art";
import * as ws from "@/app/api/wallet/apple/v1/[...path]/route";

const dir = mkdtempSync(path.join(tmpdir(), "wal-"));
const ssl = (...a: string[]) => execFileSync("openssl", a, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const TYPE = "pass.jo.test";

beforeAll(() => {
  ssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "k.pem", "-out", "c.pem", "-days", "2", "-subj", "/CN=test");
  process.env.APP_URL = "https://test.jo";
  process.env.GOOGLE_WALLET_ISSUER_ID = "338800";
  process.env.GOOGLE_WALLET_KEY = Buffer.from(JSON.stringify({ client_email: "w@x.iam", private_key: privateKey })).toString("base64");
  process.env.APPLE_PASS_TYPE_ID = TYPE;
  process.env.APPLE_TEAM_ID = "TEAM123456";
  process.env.APPLE_PASS_CERT = execFileSync("cat", [path.join(dir, "c.pem")]).toString("base64");
  process.env.APPLE_PASS_KEY = execFileSync("cat", [path.join(dir, "k.pem")]).toString();
});
afterEach(() => vi.unstubAllGlobals());

let n = 0;
async function setup(prog: Record<string, unknown> = {}) {
  const [m] = await q("insert into merchants(name, slug, trial_ends_at) values ('كافيه النخلة', $1, now() + interval '30 days') returning id, name", ["w" + ++n]);
  const cols = { kind: "stamps", goal: 8, reward: "قهوة على حسابنا", cooldown_min: 0, theme: "shemagh", ...prog };
  const k = Object.keys(cols);
  await q(`insert into programs(merchant_id, ${k.join(",")}) values ($1, ${k.map((_, i) => "$" + (i + 2)).join(",")})`, [m.id, ...Object.values(cols)]);
  const { token } = (await createCard({ merchantId: m.id, name: "سارة أحمد", phone: "96279" + String(++n).padStart(7, "0"), birthday: null, marketing: true }))!;
  return { m: m as any, c: (await cardByToken(token))!, earn: async () => applyOp({ merchantId: m.id, userId: null, cardId: (await cardByToken(token))!.id, op: { kind: "earn", amountFils: 5000 }, opKey: "w" + ++n }) };
}
/** جوجل وهمية: بتحفظ اللي بيوصلها. */
function fakeGoogle(hasUsers = true) {
  const store = new Map<string, any>();
  const calls: { method: string; path: string; body: any }[] = [];
  vi.stubGlobal("fetch", async (u: string, o: any) => {
    if (String(u).includes("oauth2")) return Response.json({ access_token: "t", expires_in: 3600 });
    const p = String(u).split("/walletobjects/v1/")[1];
    const body = JSON.parse(o.body);
    calls.push({ method: o.method, path: p, body });
    if (o.method === "POST" && !p.includes("/")) return store.set(`${p}/${body.id}`, body), Response.json(body);
    const key = p.replace("/addMessage", "");
    if (!store.has(key)) return Response.json({ error: { message: "nope" } }, { status: 404 });
    if (o.method === "PATCH") store.set(key, { ...store.get(key), ...body });
    return Response.json({ ...store.get(key), hasUsers });
  });
  return { store, calls };
}

describe("محفظة جوجل", () => {
  it("بتنشئ البطاقة وبترجع رابط موقّع وقصير", async () => {
    const g = fakeGoogle();
    const { c, m } = await setup();
    const url = await googleSaveUrl(c);
    expect(url.startsWith("https://pay.google.com/gp/v/save/")).toBe(true);
    expect(url.length).toBeLessThan(1800);
    const [h, p, s] = url.split("/save/")[1].split(".");
    expect(createVerify("RSA-SHA256").update(`${h}.${p}`).verify(publicKey, s, "base64url")).toBe(true);
    const claims = JSON.parse(Buffer.from(p, "base64url").toString());
    expect(claims).toMatchObject({ iss: "w@x.iam", aud: "google", typ: "savetowallet", payload: { loyaltyObjects: [{ id: `338800.c_${c.id}` }] } });
    expect(g.store.get(`loyaltyClass/338800.m_${m.id}`)).toMatchObject({ programName: "كافيه النخلة", reviewStatus: "UNDER_REVIEW" });
    expect(g.store.get(`loyaltyObject/338800.c_${c.id}`)).toMatchObject({ loyaltyPoints: { balance: { string: "0 / 8" } }, barcode: { type: "QR_CODE", value: `https://test.jo/c/${c.token}` } });
  });
  it("الختم بيتحدّث، والعرض بيوصل كإشعار، والحذف بيمسح الاسم", async () => {
    const g = fakeGoogle();
    const { c, m, earn } = await setup();
    await googleSaveUrl(c);
    await q("update cards set google_at=now() where id=$1", [c.id]);
    await earn();
    expect([...(await walletSync([c.id]))]).toEqual([c.id]);
    expect(g.store.get(`loyaltyObject/338800.c_${c.id}`).loyaltyPoints.balance.string).toBe("1 / 8");
    const r = await sendCampaign(m, "all", "{الاسم}، خصم اليوم 20%");
    expect(r).toEqual({ sent: 1, pushed: 1 });
    expect(g.calls.at(-1)).toMatchObject({ path: `loyaltyObject/338800.c_${c.id}/addMessage`, body: { message: { body: "سارة، خصم اليوم 20%", messageType: "TEXT_AND_NOTIFY" } } });
    await walletErase({ id: c.id, google_at: new Date() });
    expect(JSON.stringify(g.store.get(`loyaltyObject/338800.c_${c.id}`))).not.toContain("سارة");
  });
  it("اللي ما حفظها ما بينحسب واصل، وفشل جوجل ما بيوقف الختم", async () => {
    fakeGoogle(false);
    const { c } = await setup();
    await googleSaveUrl(c);
    await q("update cards set google_at=now() where id=$1", [c.id]);
    expect((await walletSync([c.id])).size).toBe(0);
    vi.stubGlobal("fetch", async () => { throw new Error("down"); });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await walletSync([c.id])).size).toBe(0);
  });
});

describe("محفظة أبل", () => {
  it("الملف مضغوط صح، والبصمات والتوقيع مزبوطين", async () => {
    const { c, earn } = await setup();
    await earn();
    writeFileSync(path.join(dir, "card.pkpass"), await pkpass((await cardById(c.id))!));
    ssl("version");
    execFileSync("python3", ["-I", "-c", `
import zipfile,json,hashlib
z=zipfile.ZipFile('card.pkpass');assert z.testzip() is None
m=json.loads(z.read('manifest.json'));names=set(z.namelist())
assert names==set(m)|{'manifest.json','signature'}
for k,v in m.items():assert hashlib.sha1(z.read(k)).hexdigest()==v
z.extractall('x')`], { cwd: dir });
    // التوقيع لازم يتأكد على محتوى manifest نفسه.
    ssl("smime", "-verify", "-inform", "DER", "-in", "x/signature", "-content", "x/manifest.json", "-CAfile", "c.pem", "-purpose", "any", "-out", "o");
    writeFileSync(path.join(dir, "bad.json"), "{}");
    expect(() => ssl("smime", "-verify", "-inform", "DER", "-in", "x/signature", "-content", "bad.json", "-CAfile", "c.pem", "-purpose", "any", "-out", "o")).toThrow();
    const pass = JSON.parse(execFileSync("cat", [path.join(dir, "x/pass.json")]).toString());
    expect(pass).toMatchObject({ serialNumber: c.id, passTypeIdentifier: TYPE, backgroundColor: "rgb(179,32,36)", webServiceURL: "https://test.jo/api/wallet/apple", authenticationToken: passAuth(c.token) });
    expect(pass.storeCard.headerFields[0].value).toBe("1/8");
  });
  it("تسجيل الجهاز، والتحديث، والإلغاء، ورفض الغريب", async () => {
    const { c, earn } = await setup();
    const auth = { authorization: `ApplePass ${passAuth(c.token)}` };
    const at = (p: string) => ({ params: Promise.resolve({ path: p.split("?")[0].split("/") }) });
    const req = (p: string, o: RequestInit = {}) => [new Request(`https://test.jo/api/wallet/apple/v1/${p}`, o), at(p)] as const;
    const reg = `devices/dev1/registrations/${TYPE}/${c.id}`;
    const body = JSON.stringify({ pushToken: "ab".repeat(32) });
    expect((await ws.POST(...req(reg, { method: "POST", body, headers: { authorization: "ApplePass nope" } }))).status).toBe(401);
    expect((await ws.POST(...req(reg, { method: "POST", body, headers: auth }))).status).toBe(201);
    expect((await ws.POST(...req(reg, { method: "POST", body, headers: auth }))).status).toBe(200);
    const list = await (await ws.GET(...req(`devices/dev1/registrations/${TYPE}`))).json();
    expect(list.serialNumbers).toEqual([c.id]);
    const since = `devices/dev1/registrations/${TYPE}?passesUpdatedSince=${list.lastUpdated}`;
    expect((await ws.GET(...req(since))).status).toBe(204);
    expect((await ws.GET(...req(`passes/${TYPE}/${c.id}`))).status).toBe(401);
    const got = await ws.GET(...req(`passes/${TYPE}/${c.id}`, { headers: auth }));
    expect(got.headers.get("content-type")).toBe("application/vnd.apple.pkpass");
    expect((await ws.GET(...req(`passes/${TYPE}/${c.id}`, { headers: { ...auth, "if-modified-since": got.headers.get("last-modified")! } }))).status).toBe(304);
    await earn();
    await q("update cards set wallet_at=now() where id=$1", [c.id]);
    expect((await ws.GET(...req(since))).status).toBe(200);
    expect((await ws.DELETE(...req(reg, { method: "DELETE", headers: auth }))).status).toBe(200);
    expect((await ws.GET(...req(`devices/dev1/registrations/${TYPE}`))).status).toBe(204);
  });
  it("إشعار أبل بيميّز الواصل من المحذوف", async () => {
    const topics: unknown[] = [];
    const srv = http2.createServer();
    srv.on("stream", (s, h) => { topics.push(h["apns-topic"]); s.respond({ ":status": String(h[":path"]).endsWith("dead") ? 410 : 200 }); s.end(); });
    await new Promise<void>((r) => srv.listen(0, r));
    const r = await applePush(["aa", "dead"], `http://localhost:${(srv.address() as any).port}`);
    srv.close();
    expect(r).toEqual({ sent: ["aa"], gone: ["dead"] });
    expect(topics).toEqual([TYPE, TYPE]);
  });
});

it("صور المحافظ بكل الأنواع والمقاسات", async () => {
  const shots = process.env.SHOTS;
  for (const [kind, goal, bal] of [["stamps", 3, 0], ["stamps", 8, 5], ["stamps", 11, 11], ["points", 300, 120], ["units", 10, 4]] as const) {
    const b = await strip({ kind, goal, theme: bal === 4 ? "petra" : "shemagh", icon: kind === "units" ? "drop" : "cup", logo: null }, bal, 1032, 336);
    expect(await sharp(b).metadata()).toMatchObject({ width: 1032, height: 336 });
    if (shots) writeFileSync(path.join(shots, `strip-${kind}-${goal}.png`), b);
  }
  // شعار تالف ما بيوقف البطاقة.
  expect((await sharp(await mark({ kind: "stamps", goal: 8, theme: "ink", icon: "bag", logo: "data:image/png;base64,AAAA" }, 87)).metadata()).width).toBe(87);
});
