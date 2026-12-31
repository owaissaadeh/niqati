"use server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import { brand } from "@/lib/brand";
import { allow, q, tx } from "@/lib/db";
import { clientIp, endSession, origin, requireOwner, requireUser, startSession } from "@/lib/auth";
import { checkPassword, hashPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { parseJod } from "@/lib/format";
import { applyOp, CARD_COLS, createCard, LoyaltyError, undoLast, type Card, type Op } from "@/lib/loyalty";
import { ICONS, SECTORS, THEMES, type Program, type Sector, type Theme } from "@/lib/program";
import { SEGMENTS, sendCampaign, type Segment } from "@/lib/messages";
import { pushTo, validEndpoint } from "@/lib/push";
import { walletErase, walletProgram, walletSync } from "@/lib/wallet";

export type FormState = { error?: string; ok?: string } | null;
const fail = (error: string): FormState => ({ error });
const text = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max, msg);
const email = z.string().trim().toLowerCase().max(200).pipe(z.email("الإيميل مش مزبوط."));
const password = z.string().min(8, "كلمة السر لازم تكون 8 خانات أو أكثر.").max(200, "كلمة السر طويلة زيادة.");
const issue = (e: z.ZodError) => e.issues[0]?.message ?? "في خطأ بالمعلومات.";
const uniqueViolation = (e: any) => e?.code === "23505";

/* ───── الحساب ───── */

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const p = z
    .object({
      shop: text(2, 60, "اكتب اسم المحل."),
      sector: z.enum(Object.keys(SECTORS) as [Sector, ...Sector[]], "اختار نوع المحل."),
      city: z.string().trim().max(40),
      name: text(2, 60, "اكتب اسمك."),
      email,
      password,
      // اختيارات جاية من الصفحة الرئيسية. أي قيمة غلط بنتجاهلها وبنرجع لاختيار نوع المحل.
      theme: z.enum(Object.keys(THEMES) as [Theme, ...Theme[]]).optional().catch(undefined),
      icon: z.enum(ICONS).optional().catch(undefined),
      kind: z.enum(["stamps", "points", "units"]).optional().catch(undefined),
      goal: z.coerce.number().int().min(3).max(12).optional().catch(undefined),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(issue(p.error));
  if (!(await allow(`signup:${await clientIp()}`, 8, 3600))) return fail("محاولات كثيرة. جرّب بعد ساعة.");
  const d = p.data;
  const s = SECTORS[d.sector];
  const kind = d.kind ?? s.kind;
  const goal = kind === "stamps" ? d.goal ?? (s.kind === "stamps" ? s.goal : 8) : kind === s.kind ? s.goal : kind === "points" ? 300 : 10;
  const hash = await hashPassword(d.password);
  let userId: string;
  try {
    userId = await tx(async (t) => {
      const [m] = await t(
        "insert into merchants(name, slug, sector, city, trial_ends_at) values ($1,$2,$3,$4, now() + make_interval(days => $5)) returning id",
        [d.shop, slug(), d.sector, d.city, brand.trialDays],
      );
      await t(
        `insert into programs(merchant_id, kind, goal, reward, icon, theme, winback_msg, birthday_msg) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [m.id, kind, goal, s.reward, d.icon ?? s.icon, d.theme ?? "shemagh", "{الاسم}، اشتقنالك! مُرّ علينا هالأسبوع.", "كل عام وانت بخير يا {الاسم}! إلك هدية عنا اليوم."],
      );
      const [u] = await t("insert into users(merchant_id, email, pass_hash, name, role) values ($1,$2,$3,$4,'owner') returning id", [m.id, d.email, hash, d.name]);
      return u.id;
    });
  } catch (e) {
    if (uniqueViolation(e)) return fail("هالإيميل مسجّل من قبل. سجّل دخول.");
    throw e;
  }
  await startSession(userId);
  redirect("/app/card?new=1");
}
/** بدون أحرف متشابهة، لأن الرابط ممكن ينكتب باليد. */
function slug() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...randomBytes(8)].map((b) => a[b % a.length]).join("");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const mail = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const ip = await clientIp();
  if (!(await allow(`login:${mail}`, 10, 900)) || !(await allow(`login-ip:${ip}`, 50, 900))) return fail("محاولات كثيرة. استنى ربع ساعة وجرّب.");
  const [u] = await q("select id, pass_hash, role, active from users where email=$1", [mail]);
  const ok = await checkPassword(String(fd.get("password") ?? "").slice(0, 200), u?.pass_hash);
  if (!ok || !u.active) return fail("الإيميل أو كلمة السر غلط.");
  await startSession(u.id);
  redirect(u.role === "owner" ? "/app" : "/app/scan");
}
export async function logout() {
  await endSession();
  redirect("/login");
}

/* ───── الزبون ───── */

export async function join(slugValue: string, _: FormState, fd: FormData): Promise<FormState> {
  const [m] = await q("select id from merchants where slug=$1", [String(slugValue)]);
  if (!m) return fail("هالرابط مش شغال.");
  const name = text(2, 60, "اكتب اسمك.").safeParse(fd.get("name"));
  if (!name.success) return fail(issue(name.error));
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!phone) return fail("رقم الموبايل لازم يبلّش بـ 077 أو 078 أو 079.");
  const b = String(fd.get("birthday") ?? "");
  let birthday: string | null = null;
  if (b) {
    const dt = new Date(b + "T00:00:00Z");
    if (!/^\d{4}-\d\d-\d\d$/.test(b) || isNaN(+dt) || dt.toISOString().slice(0, 10) !== b || dt > new Date() || dt.getUTCFullYear() < 1900) return fail("تاريخ الميلاد مش مزبوط.");
    birthday = b;
  }
  // الحد واسع لأن زباين المحل كلهم ممكن يكونوا على نفس الواي فاي.
  if (!(await allow(`join:${m.id}:${await clientIp()}`, 80, 600))) return fail("في ضغط على التسجيل. جرّب بعد شوي.");
  const c = await createCard({ merchantId: m.id, name: name.data, phone, birthday, marketing: fd.get("marketing") === "on" });
  // ما بنفتح بطاقة موجودة بمجرد كتابة الرقم، لأنه أي حدا ممكن يكتب رقم غيره.
  if (!c) return fail("هالرقم إله بطاقة عنا من قبل. احكي للكاشير يفتحلك إياها برقمك.");
  (await cookies()).set(`card_${slugValue}`, c.token, { httpOnly: true, sameSite: "lax", path: "/j", maxAge: 86400 * 365 });
  redirect(`/c/${c.token}`);
}

export async function setMarketing(token: string, on: boolean) {
  await q("update cards set marketing=$2, marketing_at=now() where token=$1", [String(token), on === true]);
  revalidatePath(`/c/${token}`);
}
export async function savePush(token: string, sub: unknown): Promise<boolean> {
  const p = z.object({ endpoint: z.string().max(1000).refine(validEndpoint), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }).safeParse(sub);
  if (!p.success) return false;
  const r = await q(
    `insert into push_subs(endpoint, card_id, p256dh, auth) select $2, id, $3, $4 from cards where token=$1
     on conflict (endpoint) do update set card_id=excluded.card_id, p256dh=excluded.p256dh, auth=excluded.auth returning 1`,
    [String(token), p.data.endpoint, p.data.keys.p256dh, p.data.keys.auth],
  );
  return r.length === 1;
}
export async function deleteMyCard(token: string) {
  const [c] = await q("delete from cards c using merchants m where c.token=$1 and m.id=c.merchant_id returning m.slug, c.id, c.google_at", [String(token)]);
  if (c) after(() => walletErase(c as any));
  if (c) (await cookies()).set(`card_${c.slug}`, "", { path: "/j", maxAge: 0 });
  redirect(c ? `/j/${c.slug}?deleted=1` : "/");
}

/* ───── الماسح ───── */

export type ScanCard = Pick<Card, "id" | "name" | "phone" | "balance" | "visits" | "rewards"> & { qr: string };
export type ScanResult = { ok: true; card: ScanCard; delta?: number } | { ok: false; code?: string; error: string };

async function present(c: Card): Promise<ScanCard> {
  const qr = await QRCode.toString(`${await origin()}/c/${c.token}`, { type: "svg", margin: 1 });
  return { id: c.id, name: c.name, phone: c.phone, balance: c.balance, visits: c.visits, rewards: c.rewards, qr };
}
export async function lookup(input: string): Promise<ScanResult> {
  const me = await requireUser();
  const s = String(input).trim().slice(0, 500);
  const phone = normalizePhone(s);
  const token = s.match(/(?:\/c\/|^)([A-Za-z0-9_-]{24})(?:$|[/?#])/)?.[1];
  if (!phone && !token) return { ok: false, error: "هاد مش رمز بطاقة ولا رقم موبايل أردني." };
  const [c] = await q<Card>(`select ${CARD_COLS} from cards c where c.merchant_id=$1 and ${phone ? "c.phone" : "c.token"}=$2`, [me.merchant_id, phone ?? token]);
  if (!c) return { ok: false, error: phone ? "ما في بطاقة بهالرقم. خلّي الزبون يمسح رمز التسجيل." : "هالبطاقة مش من محلك." };
  return { ok: true, card: await present(c) };
}
export async function doOp(cardId: string, raw: { kind: Op["kind"]; amount?: string; units?: number; force?: boolean }, opKey: string): Promise<ScanResult> {
  const me = await requireUser();
  const p = z.object({ id: z.uuid(), kind: z.enum(["earn", "redeem", "topup", "use"]), key: z.uuid(), units: z.number().int().optional() }).safeParse({ id: cardId, kind: raw?.kind, key: opKey, units: raw?.units });
  if (!p.success) return { ok: false, error: "صار خطأ. امسح البطاقة من جديد." };
  let op: Op;
  if (p.data.kind === "earn") {
    const amountFils = raw.amount ? parseJod(String(raw.amount)) : undefined;
    if (amountFils === null) return { ok: false, code: "amount", error: "قيمة الفاتورة مش مزبوطة. مثال: 3.75" };
    op = { kind: "earn", amountFils, force: raw.force === true && me.role === "owner" };
  } else if (p.data.kind === "topup") op = { kind: "topup", units: p.data.units ?? 0 };
  else op = { kind: p.data.kind };
  return guard(async () => {
    const r = await applyOp({ merchantId: me.merchant_id, userId: me.id, cardId, op, opKey });
    if (!r.repeated) {
      const body = { earn: `انضافلك ${r.delta === 1 ? "واحد" : r.delta}. رصيدك صار ${r.card.balance}.`, redeem: "استلمت مكافأتك. صحتين!", topup: `انشحن رصيدك. صار ${r.card.balance}.`, use: `انخصمت وحدة. باقيلك ${r.card.balance}.` }[op.kind];
      after(() => Promise.all([pushTo([{ cardId: r.card.id, title: me.merchant, body, url: `/c/${r.card.token}` }]), walletSync([r.card.id])]));
    }
    return { ok: true, card: await present(r.card), delta: r.delta };
  });
}
export async function undo(cardId: string): Promise<ScanResult> {
  const me = await requireUser();
  if (!z.uuid().safeParse(cardId).success) return { ok: false, error: "صار خطأ." };
  return guard(async () => {
    const card = await undoLast({ merchantId: me.merchant_id, userId: me.id, owner: me.role === "owner", cardId });
    after(() => walletSync([card.id]));
    return { ok: true, card: await present(card) };
  });
}
async function guard(fn: () => Promise<ScanResult>): Promise<ScanResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof LoyaltyError) return { ok: false, code: e.code, error: e.message };
    throw e;
  }
}

/* ───── إعدادات المالك ───── */

const GOAL = { stamps: [3, 12], points: [10, 100000], units: [1, 500] } as const;
export async function saveProgram(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireOwner();
  const p = z
    .object({
      shop: text(2, 60, "اكتب اسم المحل."),
      kind: z.enum(["stamps", "points", "units"]),
      goal: z.coerce.number("العدد مش مزبوط.").int("العدد لازم يكون صحيح."),
      points_per_jod: z.coerce.number().int().min(1, "النقاط على كل دينار لازم تكون 1 أو أكثر.").max(1000, "النقاط على كل دينار كثيرة زيادة."),
      reward: text(2, 60, "اكتب المكافأة."),
      unit_label: text(2, 20, "اكتب اسم الوحدة، مثل: غسلة."),
      terms: z.string().trim().max(400, "الشروط طويلة. خليها أقل من 400 حرف."),
      theme: z.enum(Object.keys(THEMES) as [keyof typeof THEMES]),
      icon: z.enum(ICONS),
      cooldown_min: z.coerce.number().int().min(0).max(1440, "المهلة لازم تكون أقل من يوم."),
      logo: z.string().max(200_000, "الشعار حجمه كبير.").regex(/^(|data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+)$/, "الشعار لازم يكون صورة."),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(issue(p.error));
  const d = p.data;
  const [lo, hi] = GOAL[d.kind];
  if (d.goal < lo || d.goal > hi) return fail(`العدد لازم يكون بين ${lo} و${hi}.`);
  const err = await tx(async (t) => {
    const [cur] = await t<Program>("select * from programs where merchant_id=$1 for update", [me.merchant_id]);
    if (cur.kind !== d.kind) {
      const [used] = await t("select 1 from events where merchant_id=$1 limit 1", [me.merchant_id]);
      if (used) return "ما بنقدر نغيّر نوع البرنامج بعد ما بلّشت تضيف لزباينك، لأن أرصدتهم بتتلخبط.";
    }
    await t(
      `update programs set kind=$2, goal=$3, points_per_jod=$4, reward=$5, unit_label=$6, terms=$7, theme=$8, icon=$9, cooldown_min=$10, logo=nullif($11,'') where merchant_id=$1`,
      [me.merchant_id, d.kind, d.goal, d.points_per_jod, d.reward, d.unit_label, d.terms, d.theme, d.icon, d.cooldown_min, d.logo],
    );
    await t("update merchants set name=$2 where id=$1", [me.merchant_id, d.shop]);
    return null;
  });
  if (err) return fail(err);
  after(() => walletProgram(me.merchant_id));
  revalidatePath("/app", "layout");
  return { ok: "انحفظت البطاقة." };
}

export async function campaign(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireOwner();
  const seg = String(fd.get("segment"));
  if (!Object.hasOwn(SEGMENTS, seg)) return fail("اختار مين بدك تبعثله.");
  const b = text(5, 200, "الرسالة لازم تكون بين 5 و200 حرف.").safeParse(fd.get("body"));
  if (!b.success) return fail(issue(b.error));
  if (!(await allow(`campaign:${me.merchant_id}`, 5, 86400))) return fail("وصلت حد 5 حملات باليوم. كثرة الرسائل بتزعج الزباين.");
  const r = await sendCampaign({ id: me.merchant_id, name: me.merchant }, seg as Segment, b.data);
  revalidatePath("/app/campaigns");
  if (!r.sent) return fail("ما في زباين موافقين على العروض بهالمجموعة.");
  return { ok: `انبعثت لـ ${r.sent} زبون، ووصل إشعار لـ ${r.pushed} منهم. الباقي بشوفها لما يفتح بطاقته.` };
}
export async function saveAutomation(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireOwner();
  const p = z
    .object({
      winback_days: z.coerce.number().int().min(3, "الأيام لازم تكون بين 3 و180.").max(180, "الأيام لازم تكون بين 3 و180."),
      winback_msg: text(5, 200, "رسالة الغياب لازم تكون بين 5 و200 حرف."),
      birthday_msg: text(5, 200, "رسالة الميلاد لازم تكون بين 5 و200 حرف."),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(issue(p.error));
  await q("update programs set winback_on=$2, winback_days=$3, winback_msg=$4, birthday_on=$5, birthday_msg=$6 where merchant_id=$1", [
    me.merchant_id, fd.get("winback_on") === "on", p.data.winback_days, p.data.winback_msg, fd.get("birthday_on") === "on", p.data.birthday_msg,
  ]);
  revalidatePath("/app/campaigns");
  return { ok: "انحفظت الرسائل التلقائية." };
}

export async function addStaff(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireOwner();
  const p = z.object({ name: text(2, 60, "اكتب اسم الموظف."), email, password }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(issue(p.error));
  try {
    await q("insert into users(merchant_id,email,pass_hash,name,role) values ($1,$2,$3,$4,'staff')", [me.merchant_id, p.data.email, await hashPassword(p.data.password), p.data.name]);
  } catch (e) {
    if (uniqueViolation(e)) return fail("هالإيميل مستخدم من قبل.");
    throw e;
  }
  revalidatePath("/app/staff");
  return { ok: `انضاف ${p.data.name}.` };
}
export async function setStaffActive(id: string, on: boolean) {
  const me = await requireOwner();
  await q("update users set active=$3 where id=$1 and merchant_id=$2 and role='staff'", [id, me.merchant_id, on === true]);
  if (!on) await q("delete from sessions s using users u where s.user_id=u.id and u.id=$1 and u.merchant_id=$2 and u.role='staff'", [id, me.merchant_id]);
  revalidatePath("/app/staff");
}
export async function setStaffPassword(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await requireOwner();
  const p = password.safeParse(fd.get("password"));
  if (!p.success) return fail(issue(p.error));
  const r = await q("update users set pass_hash=$3 where id=$1 and merchant_id=$2 and role='staff' returning id", [id, me.merchant_id, await hashPassword(p.data)]);
  if (r.length) await q("delete from sessions where user_id=$1", [id]);
  return { ok: "تغيّرت كلمة السر." };
}
export async function deleteCustomer(id: string) {
  const me = await requireOwner();
  if (z.uuid().safeParse(id).success) {
    const [c] = await q("delete from cards where id=$1 and merchant_id=$2 returning id, google_at", [id, me.merchant_id]);
    if (c) after(() => walletErase(c as any));
  }
  redirect("/app/customers");
}
