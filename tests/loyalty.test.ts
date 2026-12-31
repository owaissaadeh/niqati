import { beforeAll, describe, expect, it } from "vitest";
import { q } from "@/lib/db";
import { applyOp, createCard, undoLast, type Op } from "@/lib/loyalty";
import { runDaily, sendCampaign } from "@/lib/messages";
import { quietWindow, dashboard } from "@/lib/stats";
import { normalizePhone, displayPhone } from "@/lib/phone";
import { parseJod, jod } from "@/lib/format";
import { hashPassword, checkPassword } from "@/lib/password";
import { validEndpoint } from "@/lib/push";

let n = 0;
async function setup(prog: Record<string, unknown> = {}, trial = "now() + interval '30 days'") {
  const [m] = await q(`insert into merchants(name, slug, trial_ends_at) values ('محل', $1, ${trial}) returning id, name`, ["s" + ++n]);
  const cols = { kind: "stamps", goal: 3, reward: "قهوة", cooldown_min: 0, ...prog };
  const k = Object.keys(cols);
  await q(`insert into programs(merchant_id, ${k.join(",")}) values ($1, ${k.map((_, i) => "$" + (i + 2)).join(",")})`, [m.id, ...Object.values(cols)]);
  const users: string[] = [];
  for (const role of ["owner", "staff"]) {
    const [u] = await q("insert into users(merchant_id,email,pass_hash,name,role) values ($1,$2,'x','ع',$3) returning id", [m.id, `${role}${n}@x.jo`, role]);
    users.push(u.id);
  }
  const card = async (marketing = true, phone = "9627900" + String(++n).padStart(5, "0")) => {
    const r = await createCard({ merchantId: m.id, name: "سارة أحمد", phone, birthday: null, marketing });
    return r ? (await q("select id from cards where token=$1", [r.token]))[0].id as string : null;
  };
  const run = (cardId: string, op: Op, opKey = "k" + ++n) => applyOp({ merchantId: m.id, userId: users[1], cardId, op, opKey });
  return { m: m as { id: string; name: string }, owner: users[0], staff: users[1], card, run };
}
const code = (p: Promise<unknown>) => p.then(() => "ok", (e) => e.code ?? String(e));

describe("الأختام", () => {
  it("بتكتمل وبتستلم وبضل الزيادة", async () => {
    const s = await setup();
    const c = (await s.card())!;
    expect(await code(s.run(c, { kind: "redeem" }))).toBe("not_ready");
    for (let i = 0; i < 4; i++) await s.run(c, { kind: "earn" });
    const r = await s.run(c, { kind: "redeem" });
    expect(r.card).toMatchObject({ balance: 1, visits: 4, rewards: 1 });
  });
  it("نفس المفتاح ما بيختم مرتين حتى لو بنفس اللحظة", async () => {
    const s = await setup();
    const c = (await s.card())!;
    const rs = await Promise.all([1, 2, 3].map(() => s.run(c, { kind: "earn" }, "same")));
    expect(rs.filter((r) => !r.repeated)).toHaveLength(1);
    expect(rs.every((r) => r.card.balance === 1)).toBe(true);
  });
  it("مهلة التكرار بتمنع، والمالك بيقدر يتجاوزها", async () => {
    const s = await setup({ cooldown_min: 5 });
    const c = (await s.card())!;
    await s.run(c, { kind: "earn" });
    expect(await code(s.run(c, { kind: "earn" }))).toBe("cooldown");
    expect((await s.run(c, { kind: "earn", force: true })).card.balance).toBe(2);
  });
  it("تاجر ما بيقدر يلمس بطاقة تاجر ثاني", async () => {
    const a = await setup();
    const b = await setup();
    const c = (await a.card())!;
    expect(await code(b.run(c, { kind: "earn" }))).toBe("not_found");
    expect(await code(undoLast({ merchantId: b.m.id, userId: b.owner, owner: true, cardId: c }))).toBe("not_found");
  });
  it("الاشتراك المنتهي بيمنع الختم وما بيمنع استلام المكافأة", async () => {
    const s = await setup();
    const c = (await s.card())!;
    for (let i = 0; i < 3; i++) await s.run(c, { kind: "earn" });
    await q("update merchants set trial_ends_at = now() - interval '1 day' where id=$1", [s.m.id]);
    expect(await code(s.run(c, { kind: "earn" }))).toBe("inactive");
    expect((await s.run(c, { kind: "redeem" })).card.balance).toBe(0);
    await q("update merchants set paid_until = now() + interval '1 day' where id=$1", [s.m.id]);
    expect((await s.run(c, { kind: "earn" })).card.balance).toBe(1);
  });
});

describe("النقاط والرصيد", () => {
  it("النقاط من قيمة الفاتورة بالفلس، بدون كسور", async () => {
    const s = await setup({ kind: "points", goal: 50, points_per_jod: 10 });
    const c = (await s.card())!;
    expect(await code(s.run(c, { kind: "earn" }))).toBe("amount");
    expect(await code(s.run(c, { kind: "earn", amountFils: 50 }))).toBe("amount");
    const r = await s.run(c, { kind: "earn", amountFils: 3750 });
    expect(r.delta).toBe(37);
    expect(r.card.spent_fils).toBe(3750);
  });
  it("الرصيد المسبق ما بينزل تحت الصفر", async () => {
    const s = await setup({ kind: "units", goal: 10 });
    const c = (await s.card())!;
    expect(await code(s.run(c, { kind: "use" }))).toBe("empty");
    expect(await code(s.run(c, { kind: "earn" }))).toBe("wrong_kind");
    await s.run(c, { kind: "topup", units: 1 });
    const rs = await Promise.all([1, 2].map(() => code(s.run(c, { kind: "use" }))));
    expect(rs.sort()).toEqual(["empty", "ok"]);
  });
});

describe("التراجع", () => {
  it("الموظف بيتراجع عن عمليته بس، والأرقام بترجع مزبوطة", async () => {
    const s = await setup();
    const c = (await s.card())!;
    await s.run(c, { kind: "earn" });
    await applyOp({ merchantId: s.m.id, userId: s.owner, cardId: c, op: { kind: "earn" }, opKey: "o" + n });
    const u = (userId: string, owner: boolean) => undoLast({ merchantId: s.m.id, userId, owner, cardId: c });
    expect(await code(u(s.staff, false))).toBe("nothing_to_undo");
    expect(await u(s.owner, true)).toMatchObject({ balance: 1, visits: 1 });
    expect(await u(s.staff, false)).toMatchObject({ balance: 0, visits: 0, last_visit_at: null });
  });
  it("بينتهي بعد 10 دقايق", async () => {
    const s = await setup();
    const c = (await s.card())!;
    await s.run(c, { kind: "earn" });
    await q("update events set created_at = now() - interval '11 minutes' where card_id=$1", [c]);
    expect(await code(undoLast({ merchantId: s.m.id, userId: s.owner, owner: true, cardId: c }))).toBe("nothing_to_undo");
  });
});

describe("الرسائل", () => {
  it("الحملة بتروح للموافقين بس وبتحط الاسم الأول", async () => {
    const s = await setup();
    const yes = (await s.card(true))!;
    await s.card(false);
    expect(await sendCampaign(s.m, "all", "أهلا {الاسم}")).toEqual({ sent: 1, pushed: 0 });
    expect(await q("select card_id, body from messages where merchant_id=$1", [s.m.id])).toEqual([{ card_id: yes, body: "أهلا سارة" }]);
  });
  it("رسالة الغياب مرة لكل غياب، وعيد الميلاد مرة بالسنة", async () => {
    const s = await setup({ winback_on: true, winback_days: 14, winback_msg: "وينك", birthday_on: true, birthday_msg: "كل عام وانت بخير" });
    const c = (await s.card())!;
    const no = (await s.card(false))!;
    await q("update cards set last_visit_at = now() - interval '20 days' where id = any($1::uuid[])", [[c, no]]);
    await q("update cards set birthday = (now() at time zone 'Asia/Amman')::date - interval '20 years' where id=$1", [c]);
    await runDaily();
    await runDaily();
    const rows = await q("select source from messages where merchant_id=$1 order by source", [s.m.id]);
    expect(rows.map((r) => r.source)).toEqual(["birthday", "winback"]);
  });
});

describe("الإحصائيات", () => {
  it("بتستثني العمليات الملغية", async () => {
    const s = await setup();
    const a = (await s.card())!;
    const b = (await s.card())!;
    await s.run(a, { kind: "earn" });
    await s.run(a, { kind: "earn" });
    await s.run(b, { kind: "earn" });
    await undoLast({ merchantId: s.m.id, userId: s.owner, owner: true, cardId: b });
    const d = await dashboard(s.m.id, 30);
    expect(d).toMatchObject({ customers: 2, visits: 2, active: 1, returned: 1, quiet: null });
    expect(d.daily).toHaveLength(30);
    expect(d.daily.at(-1)!.n).toBe(2);
  });
  it("أهدأ فترة", () => {
    const h = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((x) => ({ h: x, n: x >= 13 && x <= 15 ? 1 : 10 }));
    expect(quietWindow(h)).toMatchObject({ from: 13, to: 16, n: 3 });
    expect(quietWindow([{ h: 8, n: 5 }])).toBeNull();
  });
});

describe("أدوات", () => {
  it("أرقام الموبايل الأردنية", () => {
    for (const p of ["0791234567", "+962 79 123 4567", "00962791234567", "٠٧٩١٢٣٤٥٦٧", "791234567"]) expect(normalizePhone(p)).toBe("962791234567");
    for (const p of ["0761234567", "079123456", "0501234567", "", "06 5001234"]) expect(normalizePhone(p)).toBeNull();
    expect(displayPhone("962791234567")).toBe("079 123 4567");
  });
  it("الدينار والفلس", () => {
    expect(parseJod("3.5")).toBe(3500);
    expect(parseJod("٣٫٧٥")).toBe(3750);
    expect(parseJod("0.005")).toBe(5);
    for (const x of ["0", "-1", "abc", "1.2345", ""]) expect(parseJod(x)).toBeNull();
    expect(jod(3750)).toBe("3.75");
  });
  it("كلمات السر", async () => {
    const h = await hashPassword("كلمة سر طويلة");
    expect(await checkPassword("كلمة سر طويلة", h)).toBe(true);
    expect(await checkPassword("غلط", h)).toBe(false);
    expect(await checkPassword("غلط", undefined)).toBe(false);
  });
  it("عناوين الإشعارات", () => {
    expect(validEndpoint("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    for (const u of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://fcm.googleapis.com.evil.co/x", "https://169.254.169.254/"]) expect(validEndpoint(u)).toBe(false);
  });
});
beforeAll(async () => { await q("select 1"); });
