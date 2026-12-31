/**
 * اختبار كامل للرحلة على نسخة البناء وبقاعدة مؤقتة: npm run build && npm run e2e
 * بده Playwright متوفر على الجهاز. SHOTS=مجلد لحفظ الصور.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import QRCode from "qrcode";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const PORT = 3911;
const B = `http://localhost:${PORT}`;
const tmp = mkdtempSync(path.join(tmpdir(), "e2e-"));
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
// شهادة وهمية لمحفظة أبل، وجوجل بمفتاح وهمي لأنه ما بنتصل فيها هون.
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", path.join(tmp, "k"), "-out", path.join(tmp, "c"), "-days", "2", "-subj", "/CN=e2e"], { stdio: "ignore" });
const wallet = { APPLE_PASS_TYPE_ID: "pass.e2e", APPLE_TEAM_ID: "E2E", APPLE_PASS_CERT: readFileSync(path.join(tmp, "c"), "base64"), APPLE_PASS_KEY: readFileSync(path.join(tmp, "k"), "base64"), GOOGLE_WALLET_ISSUER_ID: "1", GOOGLE_WALLET_KEY: JSON.stringify({ client_email: "e2e", private_key: "x" }) };
const srv = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", PORT], { env: { ...process.env, PGLITE_DIR: path.join(tmp, "pg"), DATABASE_URL: process.env.E2E_DATABASE_URL ?? "", CRON_SECRET: "s3cret", APP_URL: B, ...wallet }, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
srv.stdout.on("data", (d) => (log += d));
srv.stderr.on("data", (d) => (log += d));

let n = 0;
const ok = (c, m) => { if (!c) throw new Error("✗ " + m); n++; console.log("✓ " + m); };
/** فيديو وهمي للكاميرا فيه رمز QR. */
function fakeCam(text, file) {
  const q = QRCode.create(text), N = q.modules.size, W = 640, H = 480, s = Math.floor(400 / (N + 8)), ox = (W - N * s) >> 1, oy = (H - N * s) >> 1;
  const Y = Buffer.alloc(W * H, 235);
  for (let y = 0; y < N * s; y++) for (let x = 0; x < N * s; x++) if (q.modules.get((y / s) | 0, (x / s) | 0)) Y[(oy + y) * W + ox + x] = 16;
  const f = Buffer.concat([Buffer.from("FRAME\n"), Y, Buffer.alloc((W * H) / 2, 128)]);
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), f, f, f]));
}
const browsers = [];
const errors = [];
async function open(opts = {}, args = []) {
  const b = await chromium.launch({ args });
  browsers.push(b);
  const c = await b.newContext({ locale: "ar-JO", timezoneId: "Asia/Amman", reducedMotion: "reduce", ...opts });
  c.setDefaultTimeout(8000);
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(`${p.url()}: ${m.text()}`));
  p.on("dialog", (d) => d.accept());
  return p;
}
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const noOverflow = async (p, name) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `ما في سكرول أفقي: ${name}`);
const shot = async (p, name, full = true) => { await noOverflow(p, name); if (shots) await p.screenshot({ path: path.join(shots, name + ".png"), fullPage: full }); };
const bal = (p, v) => p.waitForFunction((v) => document.querySelector("[data-testid=balance]")?.textContent === v, v);

let code = 0;
try {
  for (let i = 0; ; i++) { try { if ((await fetch(B)).ok) break; } catch {} if (i > 60) throw new Error("الخادم ما اشتغل"); await new Promise((r) => setTimeout(r, 250)); }

  const owner = await open({ viewport: { width: 1280, height: 860 } });
  await owner.goto(B + "/signup");
  await owner.fill("[name=shop]", "كافيه الاختبار");
  await owner.fill("[name=name]", "نور صاحبة المحل");
  await owner.fill("[name=email]", "Owner@Test.jo");
  await owner.fill("[name=password]", "pass-word-1");
  await owner.click("form button");
  await owner.waitForURL("**/app/card**");
  ok(true, "تسجيل محل جديد");
  await owner.fill("[name=goal]", "3");
  await owner.check("[value=zaatar]");
  await owner.fill("[name=terms]", "على الحجم الوسط");
  await owner.click("text=احفظ البطاقة");
  await owner.waitForSelector("text=انحفظت البطاقة");
  ok((await owner.inputValue("[name=goal]")) === "3" && (await owner.isChecked("[value=zaatar]")), "حفظ التصميم وما ضاعت القيم");
  await owner.reload();
  ok((await owner.inputValue("[name=terms]")) === "على الحجم الوسط", "التصميم محفوظ بعد التحديث");
  await owner.fill("[name=goal]", "50");
  await owner.locator("form.panel").evaluate((f) => (f.noValidate = true));
  await owner.click("text=احفظ البطاقة");
  await owner.waitForSelector("text=بين 3 و12");
  ok(true, "الخادم بيرفض عدد أختام مش منطقي");
  await owner.goto(B + "/app/staff");
  await owner.fill("[name=name]", "ليث الكاشير");
  await owner.fill("[name=email]", "staff@test.jo");
  await owner.locator("section:has-text('ضيف موظف') [name=password]").fill("staff-pass-1");
  await owner.click("text=ضيفه");
  await owner.waitForSelector("text=انضاف ليث");
  ok(true, "إضافة موظف");
  await owner.goto(B + "/app/poster");
  const joinUrl = await owner.locator(".head a").getAttribute("href");

  const cust = await open(phone);
  await cust.goto(joinUrl);
  await shot(cust, "join");
  await cust.fill("[name=name]", "سارة أحمد");
  await cust.fill("[name=phone]", "0611111111");
  await cust.click("form button");
  await cust.waitForSelector("text=077 أو 078");
  ok((await cust.inputValue("[name=name]")) === "سارة أحمد", "رقم غلط بينرفض والاسم ما بضيع");
  await cust.fill("[name=phone]", "٠٧٩١٢٣٤٥٦٧");
  await cust.check("[name=marketing]");
  await cust.click("form button");
  await cust.waitForURL("**/c/**");
  const cardUrl = cust.url();
  ok(/\/c\/[\w-]{24}$/.test(cardUrl), "الزبون أخذ بطاقته بأرقام عربية");
  await cust.goto(joinUrl);
  ok(cust.url() === cardUrl, "مسح رمز المحل مرة ثانية بيرجعه لبطاقته");

  for (const [device, mine, other] of [["iPhone 15", "apple", "google"], ["Pixel 7", "google", "apple"]]) {
    const w = await open(devices[device]);
    await w.goto(cardUrl);
    ok((await w.locator(`a[href$="/${mine}"]`).count()) === 1 && (await w.locator(`a[href$="/${other}"]`).count()) === 0, `${device} بيشوف محفظته بس`);
    await w.locator(".wallets").scrollIntoViewIfNeeded();
    await shot(w, "wallet-" + mine);
  }
  const pk = await fetch(cardUrl + "/apple");
  ok(pk.headers.get("content-type") === "application/vnd.apple.pkpass" && (await pk.arrayBuffer()).byteLength > 20000, "ملف محفظة أبل بينزل");
  const logo = await fetch(`${B}/api/wallet/logo/${joinUrl.split("/j/")[1]}`);
  ok(logo.headers.get("content-type") === "image/png", "صورة المحل لمحفظة جوجل");

  const thief = await open(phone);
  await thief.goto(joinUrl);
  await thief.fill("[name=name]", "حدا ثاني");
  await thief.fill("[name=phone]", "0791234567");
  await thief.click("form button");
  await thief.waitForSelector("text=إله بطاقة عنا من قبل");
  ok(!thief.url().includes("/c/"), "كتابة رقم غيرك ما بتفتح بطاقته");

  const cam = path.join(tmp, "cam.y4m");
  fakeCam(cardUrl, cam);
  const staff = await open({ ...phone, permissions: ["camera"] }, ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${cam}`]);
  await staff.goto(B + "/login");
  await staff.fill("[name=email]", "staff@test.jo");
  await staff.fill("[name=password]", "wrong-pass");
  await staff.click("form button");
  await staff.waitForSelector("text=الإيميل أو كلمة السر غلط");
  await staff.fill("[name=password]", "staff-pass-1");
  await staff.click("form button");
  await staff.waitForURL("**/app/scan");
  await shot(staff, "scan-idle");
  await staff.goto(B + "/app/customers");
  ok(staff.url().endsWith("/app/scan"), "الموظف ما بيقدر يفتح صفحة الزباين");
  await staff.click("text=افتح الكاميرا");
  await staff.waitForSelector("text=سارة أحمد");
  ok(true, "الكاميرا قرأت رمز البطاقة");
  await staff.click("text=ضيف ختم");
  await bal(staff, "1");
  await cust.waitForSelector('[aria-label="1 من 3 أختام"]');
  ok(true, "الختم طلع على بطاقة الزبون لحاله");
  await staff.click("text=ضيف ختم");
  await staff.waitForSelector("text=قبل أقل من 5 دقيقة");
  ok((await staff.locator("text=ضيف على أي حال").count()) === 0, "مهلة التكرار شغالة والموظف ما بيتجاوزها");

  await owner.goto(B + "/app/scan?c=" + cardUrl.split("/c/")[1]);
  await owner.waitForSelector("text=سارة أحمد");
  for (const v of ["2", "3"]) {
    await owner.click("text=ضيف ختم");
    await owner.click("text=ضيف على أي حال");
    await bal(owner, v);
  }
  if (shots) await owner.screenshot({ path: path.join(shots, "scan-ready.png") });
  await owner.click("text=سلّم المكافأة");
  await bal(owner, "0");
  await owner.click("text=تراجع عن آخر عملية");
  await bal(owner, "3");
  ok(true, "المالك تجاوز المهلة، سلّم المكافأة وتراجع عنها");
  await cust.waitForSelector("text=مكافأتك جاهزة");
  await shot(cust, "card-ready");

  await owner.goto(B + "/app/campaigns");
  await owner.click("text=كل الزباين");
  await owner.click("text=ابعث العرض");
  await owner.waitForSelector("text=انبعثت لـ 1 زبون");
  await cust.waitForSelector("text=سارة، إلك خصم 20%");
  ok(true, "العرض وصل بطاقة الزبون باسمه");
  await cust.click(".check input");
  await cust.waitForFunction(() => !document.querySelector(".offer") && !document.querySelector(".check input").checked);
  ok(true, "سحب الموافقة بيخفي العروض");
  await owner.goto(B + "/app/card");
  ok((await owner.locator("[type=radio][value=points]").count()) === 0, "نوع البرنامج مقفول بعد أول عملية");
  const csv = await owner.evaluate(() => fetch("/app/customers/export").then((r) => r.text()));
  ok(csv.includes("سارة أحمد") && csv.includes("079 123 4567"), "تصدير الزباين");

  ok((await fetch(B + "/api/cron/daily")).status === 401, "المهمة اليومية محمية");
  ok((await fetch(B + "/api/cron/daily", { headers: { authorization: "Bearer s3cret" } })).status === 200, "المهمة اليومية شغالة");
  const mf = await (await fetch(cardUrl + "/manifest.webmanifest")).json();
  ok(cardUrl.endsWith(mf.start_url) && mf.name === "كافيه الاختبار", "ملف التثبيت على الشاشة الرئيسية");
  ok((await (await fetch(B + "/app", { redirect: "manual" })).status) === 307, "اللوحة بدها دخول");

  await owner.goto(B + "/app/staff");
  await owner.click("text=وقّف");
  await owner.waitForSelector("text=موقوف");
  await staff.goto(B + "/app/scan");
  ok(staff.url().endsWith("/login"), "توقيف الموظف بيطلعه فورًا");
  await cust.click("text=احذف بطاقتي");
  await cust.waitForSelector("text=انحذفت بطاقتك");
  ok((await fetch(cardUrl)).status === 404, "الزبون حذف بياناته");

  // النقاط والرصيد المسبق من الواجهة
  for (const [sector, mail] of [["restaurant", "food@test.jo"], ["carwash", "wash@test.jo"]]) {
    const o = await open({ viewport: { width: 1280, height: 860 } });
    await o.goto(B + "/signup");
    await o.fill("[name=shop]", "محل " + sector);
    await o.selectOption("[name=sector]", sector);
    await o.fill("[name=name]", "المالك");
    await o.fill("[name=email]", mail);
    await o.fill("[name=password]", "pass-word-1");
    await o.click("form button");
    await o.waitForURL("**/app/card**");
    await o.goto(B + "/app/poster");
    const url = await o.locator(".head a").getAttribute("href");
    const c = await open(phone);
    await c.goto(url);
    await c.fill("[name=name]", "خالد");
    await c.fill("[name=phone]", "0781234567");
    await c.click("form button");
    await c.waitForURL("**/c/**");
    await o.goto(B + "/app/scan");
    await o.fill("[name=phone]", "078 123 4567");
    await o.click("text=دوّر >> nth=-1");
    await o.waitForSelector("h1:has-text('خالد')");
    if (sector === "restaurant") {
      await o.locator("[inputmode=decimal]").fill("3.75");
      await o.click("text=ضيف النقاط");
      await bal(o, "37");
      await c.waitForSelector(".lcard-big b:text-is('37')");
      ok(true, "النقاط: فاتورة 3.75 دينار صارت 37 نقطة عند الزبون");
    } else {
      await o.click("text=اشحن");
      await bal(o, "10");
      await o.click("text=اخصم غسلة");
      await bal(o, "9");
      ok(true, "الرصيد المسبق: شحن 10 وخصم وحدة");
    }
  }

  for (const pth of ["/", "/signup", "/login", "/privacy", "/terms"]) { await cust.goto(B + pth); await noOverflow(cust, pth); }
  ok(errors.length === 0, "ما في أخطاء بالمتصفح" + (errors.length ? "\n" + errors.join("\n") : ""));
  console.log(`\n${n} فحص نجح`);
} catch (e) {
  code = 1;
  console.error(e.message, "\nأخطاء المتصفح:", errors, "\nسجل الخادم:\n" + log.slice(-2500));
  if (shots) for (const [i, b] of browsers.entries()) await b.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(shots, `fail-${i}.png`) }).catch(() => {});
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  srv.kill();
  rmSync(tmp, { recursive: true, force: true });
  process.exit(code);
}
