/** بديل app/actions بنسخة العرض: نفس الشكل، بس على بيانات بالذاكرة. */
import { parseJod } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import type { Program } from "@/lib/program";
import { changed, customer, db, qr, type C } from "./store";
export type FormState = { error?: string; ok?: string } | null;
export type ScanCard = Pick<C, "id" | "name" | "phone" | "balance" | "visits" | "rewards"> & { qr: string };
export type ScanResult = { ok: true; card: ScanCard; delta?: number } | { ok: false; code?: string; error: string };
const present = async (c: C): Promise<ScanCard> => ({ ...c, qr: await qr(c.token) });
let n = 1e6;
export async function lookup(s: string): Promise<ScanResult> {
  const phone = normalizePhone(s);
  const c = db.customers.find((x) => (phone ? x.phone === phone : x.token === s));
  return c ? { ok: true, card: await present(c) } : { ok: false, error: phone ? "ما في بطاقة بهالرقم. خلّي الزبون يمسح رمز التسجيل." : "هاد مش رمز بطاقة ولا رقم موبايل أردني." };
}
export async function doOp(id: string, raw: { kind: string; amount?: string; units?: number }): Promise<ScanResult> {
  const c = customer(id), p = db.program;
  let delta = 1;
  if (raw.kind === "earn" && p.kind === "points") {
    const f = parseJod(String(raw.amount));
    if (f === null) return { ok: false, code: "amount", error: "قيمة الفاتورة مش مزبوطة. مثال: 3.75" };
    delta = Math.floor((f * p.points_per_jod) / 1000);
  }
  if (raw.kind === "redeem") delta = -p.goal;
  if (raw.kind === "use") delta = -1;
  if (raw.kind === "topup") delta = raw.units ?? 0;
  if (c.balance + delta < 0) return { ok: false, error: "الرصيد ما بكفي." };
  c.balance += delta;
  c.events.unshift({ id: ++n, kind: raw.kind, delta, at: new Date().toISOString() });
  changed();
  return { ok: true, card: await present(c), delta };
}
export async function undo(id: string): Promise<ScanResult> {
  const c = customer(id), e = c.events.shift();
  if (e) c.balance -= e.delta;
  changed();
  return { ok: true, card: await present(c) };
}
export async function saveProgram(_: FormState, fd: FormData): Promise<FormState> {
  const kind = String(fd.get("kind")) as Program["kind"];
  if (kind !== db.program.kind) for (const c of db.customers) { c.balance = 0; c.events = []; }
  db.shop = String(fd.get("shop"));
  db.program = { ...db.program, kind, goal: Number(fd.get("goal")), points_per_jod: Number(fd.get("points_per_jod")), unit_label: String(fd.get("unit_label")), reward: String(fd.get("reward")), theme: String(fd.get("theme")) as Program["theme"], icon: String(fd.get("icon")) as Program["icon"], logo: String(fd.get("logo")) || null, terms: String(fd.get("terms")) };
  changed();
  return { ok: "انحفظت بنسخة العرض. افتح «جرّب الختم» من فوق وشوفها عند الزبون." };
}
