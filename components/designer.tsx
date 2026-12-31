"use client";
import Link from "next/link";
import { useState } from "react";
import { saveProgram } from "@/app/actions";
import { ICONS, KINDS, THEMES, type Kind, type Program } from "@/lib/program";
import { Form } from "./form";
import { StampIcon } from "./icons";
import { LoyaltyCard } from "./loyalty-card";

const GOAL_LABEL: Record<Kind, string> = { stamps: "كم ختم للمكافأة؟", points: "كم نقطة للمكافأة؟", units: "كم وحدة بالباقة؟" };
const DEFAULT_GOAL: Record<Kind, number> = { stamps: 8, points: 300, units: 10 };

async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 256 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
export function Designer({ shop: s0, program, locked, fresh }: { shop: string; program: Program; locked: boolean; fresh: boolean }) {
  const [shop, setShop] = useState(s0);
  const [p, setP] = useState(program);
  const [logoErr, setLogoErr] = useState("");
  const set = (x: Partial<Program>) => setP((o) => ({ ...o, ...x }));
  const goal = Number(p.goal) || 0;
  const sample = p.kind === "stamps" ? Math.max(0, Math.min(goal - 2, 12)) : p.kind === "points" ? Math.round(goal * 0.6) : Math.max(1, goal - 3);
  return (
    <>
      <div className="head"><h1>{fresh ? "صمّم بطاقتك" : "البطاقة"}</h1>{!fresh && <Link className="btn line sm" href="/app/poster">ملصق التسجيل</Link>}</div>
      {fresh && <p className="msg ok" style={{ marginBottom: 20 }}>حسابك جاهز. عدّل البطاقة على ذوقك واحفظها، وبعدها اطبع <Link href="/app/poster">ملصق التسجيل</Link>.</p>}
      <div className="designer">
        <Form action={saveProgram} submit="احفظ البطاقة" className="form panel">
          <label className="field"><span>اسم المحل</span><input name="shop" value={shop} onChange={(e) => setShop(e.target.value)} required maxLength={60} /></label>
          <fieldset>
            <legend>نوع البرنامج</legend>
            {locked && <input type="hidden" name="kind" value={p.kind} />}
            <div className="opt">
              {(Object.keys(KINDS) as Kind[]).filter((k) => !locked || k === p.kind).map((k) => (
                <label key={k}><input type="radio" name={locked ? undefined : "kind"} value={k} checked={p.kind === k} readOnly={locked} onChange={() => !locked && set({ kind: k, goal: DEFAULT_GOAL[k] })} /><span>{KINDS[k].label}<small>{KINDS[k].hint}</small></span></label>
              ))}
            </div>
            {locked && <small className="mute">النوع بثبت بعد أول عملية، حتى ما تتلخبط أرصدة الزباين.</small>}
          </fieldset>
          <div className="two">
            <label className="field"><span>{GOAL_LABEL[p.kind]}</span><input name="goal" type="number" min={p.kind === "stamps" ? 3 : p.kind === "points" ? 10 : 1} max={p.kind === "stamps" ? 12 : p.kind === "points" ? 100000 : 500} value={p.goal || ""} onChange={(e) => set({ goal: Number(e.target.value) })} required dir="ltr" /></label>
            {p.kind === "points" ? <label className="field"><span>نقاط على كل دينار</span><input name="points_per_jod" type="number" min={1} max={1000} value={p.points_per_jod || ""} onChange={(e) => set({ points_per_jod: Number(e.target.value) })} required dir="ltr" /></label> : <input type="hidden" name="points_per_jod" value={p.points_per_jod} />}
            {p.kind === "units" ? <label className="field"><span>اسم الوحدة</span><input name="unit_label" value={p.unit_label} onChange={(e) => set({ unit_label: e.target.value })} required maxLength={20} /></label> : <input type="hidden" name="unit_label" value={p.unit_label} />}
          </div>
          {p.kind === "points" && goal > 0 && p.points_per_jod > 0 && <p className="small mute">يعني المكافأة كل {(goal / p.points_per_jod).toLocaleString("en-US", { maximumFractionDigits: 1 })} دينار مشتريات.</p>}
          <label className="field"><span>{p.kind === "units" ? "اسم الباقة" : "المكافأة"}</span><input name="reward" value={p.reward} onChange={(e) => set({ reward: e.target.value })} required maxLength={60} /></label>
          <fieldset><legend>اللون</legend><div className="pick">{Object.entries(THEMES).map(([k, t]) => <label key={k}><input type="radio" name="theme" value={k} checked={p.theme === k} onChange={() => set({ theme: k as Program["theme"] })} /><span className="sw" style={{ background: t.bg, color: t.fg }}>{t.label}</span></label>)}</div></fieldset>
          <fieldset><legend>شكل الختم</legend><div className="pick">{ICONS.map((i) => <label key={i} title={i}><input type="radio" name="icon" value={i} aria-label={i} checked={p.icon === i} onChange={() => set({ icon: i })} /><span className="sw plain"><StampIcon name={i} /></span></label>)}</div></fieldset>
          <div className="field">
            <span>الشعار (اختياري)</span>
            <input type="hidden" name="logo" value={p.logo ?? ""} />
            <div className="row">
              <label className="btn quiet sm file">اختار صورة<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="ارفع الشعار" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const d = await shrink(f); if (d.length > 200_000) throw 0; set({ logo: d }); setLogoErr(""); } catch { setLogoErr("ما قدرنا نقرأ الصورة. جرّب PNG أو JPG أبسط."); } }} /></label>
              {p.logo && <button type="button" className="btn line sm" onClick={() => set({ logo: null })}>شيل الشعار</button>}
            </div>
            {logoErr && <small style={{ color: "var(--bad)" }}>{logoErr}</small>}
          </div>
          {p.kind !== "units" ? <label className="field"><span>أقل وقت بين إضافتين لنفس الزبون (دقايق)</span><input name="cooldown_min" type="number" min={0} max={1440} defaultValue={p.cooldown_min} required dir="ltr" /><small>بيمنع الختم مرتين بالغلط أو لصاحب الموظف.</small></label> : <input type="hidden" name="cooldown_min" value={p.cooldown_min} />}
          <label className="field"><span>شروط بتظهر للزبون (اختياري)</span><textarea name="terms" defaultValue={p.terms} maxLength={400} placeholder="مثال: المكافأة على الحجم الوسط، وما بتنجمع مع عروض ثانية." /></label>
        </Form>
        <div className="live"><LoyaltyCard shop={shop} holder="سارة" balance={sample} program={{ ...p, goal }} /><p className="small mute">هيك رح يشوفها زبونك</p></div>
      </div>
    </>
  );
}
