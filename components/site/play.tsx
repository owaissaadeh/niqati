"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import NumberFlow from "@number-flow/react";
import { brand } from "@/lib/brand";
import { ICONS, SECTORS, THEMES, type Icon, type Kind, type Theme } from "@/lib/program";
import { LoyaltyCard } from "../loyalty-card";
import { Arrow, bigIcon, StampIcon } from "../icons";
import { face } from "./hero";

const sp = { type: "spring", stiffness: 260, damping: 24 } as const;
function Switch<T extends string>({ id, items, value, set, label }: { id: string; items: [T, string][]; value: T; set: (v: T) => void; label: string }) {
  return <div className="switch" role="group" aria-label={label}>{items.map(([k, t]) => <button key={k} aria-pressed={k === value} onClick={() => set(k)}>{k === value && <motion.i layoutId={id} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}{t}</button>)}</div>;
}
const Range = ({ min, max, step = 1, value, set, label }: { min: number; max: number; step?: number; value: number; set: (n: number) => void; label: string }) =>
  <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} style={{ "--p": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />;

export function Kinds() {
  const [k, setK] = useState<Kind>("stamps");
  const [goal, setGoal] = useState(8);
  const [bill, setBill] = useState(7.5);
  const [left, setLeft] = useState(7);
  const pts = Math.floor(bill * 10);
  const on = Math.min(goal - 1, 5);
  return (
    <section className="sec wrap" id="kinds">
      <header className="rv"><h2>مش كل محل <em>بناسبه ختم</em></h2><p>فنجان القهوة سعره ثابت، بس فاتورة المطعم بتختلف كل مرة. حرّك الأرقام وشوف البطاقة.</p></header>
      <div className="sw-row"><Switch id="kind" label="نوع البرنامج" value={k} set={setK} items={[["stamps", "أختام"], ["points", "نقاط على الفاتورة"], ["units", "رصيد مسبق"]]} /></div>
      <div className="pan kind rv" style={{ background: `var(--${{ stamps: "sky", points: "peach", units: "mint" }[k]})` }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={k} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
            {k === "stamps" && <><h3>ختم على كل زيارة</h3><p>للكافيهات والحلاقين والمخابز. إنت بتقرر كم ختم بدها المكافأة.</p>
              <div className="glass"><span className="fig"><NumberFlow value={goal} /><small>{goal <= 10 ? "أختام" : "ختم"} للمكافأة</small></span><Range label="عدد الأختام" min={4} max={12} value={goal} set={setGoal} /></div></>}
            {k === "points" && <><h3>نقاط على قيمة الفاتورة</h3><p>للمطاعم والمحلات. اللي بيصرف أكثر بيوصل لمكافأته أسرع.</p>
              <div className="glass"><span className="fig"><NumberFlow value={bill} format={{ minimumFractionDigits: 2 }} /><small>دينار بتعطي</small><NumberFlow value={pts} style={{ color: "var(--brand)" }} /><small>نقطة</small></span><Range label="قيمة الفاتورة" min={1} max={20} step={0.25} value={bill} set={setBill} /></div></>}
            {k === "units" && <><h3>رصيد مدفوع مسبقًا</h3><p>للمغاسل والجلسات والمياه. زبونك بيشتري باقة، وبتنخصم وحدة كل زيارة.</p>
              <div className="glass"><span className="fig"><NumberFlow value={left} /><small>غسلات باقية من 10</small></span><button className="btn dark" style={{ marginTop: 14 }} onClick={() => setLeft(left ? left - 1 : 10)}>{left ? "اخصم غسلة" : "اشحن باقة جديدة"}</button></div></>}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={k} initial={{ opacity: 0, rotateY: 70, scale: 0.9 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} exit={{ opacity: 0, rotateY: -60, scale: 0.92 }} transition={{ duration: 0.32 }} style={{ display: "grid", transformPerspective: 1000 }}>
            {k === "stamps" && <LoyaltyCard shop="قهوة الدوّار" holder="سارة" balance={on} program={face({ goal, reward: "قهوة على حسابنا" })} />}
            {k === "points" && <LoyaltyCard shop="مطعم السفرة" holder="خالد" balance={130 + pts} program={face({ kind: "points", goal: 300, reward: "وجبة مجانية", theme: "khaish", icon: "fork" })} />}
            {k === "units" && <LoyaltyCard shop="مغسلة اللمعة" holder="رنا" balance={left} program={face({ kind: "units", goal: 10, reward: "باقة 10 غسلات", theme: "aqaba", icon: "drop", unit_label: "غسلة" })} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

const GUESTS = [
  { n: "سارة", v: 14, d: 18, c: "#f6cfc0", last: "3 كانون الثاني", now: "21 كانون الثاني", m: "سارة، اشتقنالك! مُرّي علينا هالأسبوع وإلك خصم 20%." },
  { n: "خالد", v: 9, d: 2, c: "#f1dcb8", last: "19 كانون الثاني", now: "21 كانون الثاني", m: "خالد، باقيلك ختم واحد وقهوتك على حسابنا." },
  { n: "رنا", v: 6, d: 31, c: "#e4d8bf", last: "21 كانون الأول", now: "21 كانون الثاني", m: "رنا، صارلك شهر غايبة. الحلو علينا هالمرة." },
  { n: "ليث", v: 11, d: 5, c: "#d8e0c6", last: "16 كانون الثاني", now: "21 كانون الثاني", m: "كل عام وانت بخير يا ليث! إلك هدية عنا اليوم." },
];
const days = (n: number) => (n === 2 ? "يومين" : n <= 10 ? `${n} أيام` : `${n} يوم`);
export function Guests() {
  const [i, setI] = useState(0);
  const g = GUESTS[i];
  return (
    <section className="sec wrap" id="guests">
      <header className="rv"><h2>اعرف <em>مين غاب عنك</em></h2><p>اختار زبون، وشوف متى زارك آخر مرة وشو بتبعثله.</p></header>
      <div className="duo2">
        <div className="pan rv" style={{ background: "var(--sky)" }}>
          <div className="sheet">{GUESTS.map((x, k) => (
            <button key={x.n} className="guest" aria-pressed={k === i} onClick={() => setI(k)}>
              {k === i && <motion.i layoutId="guest" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="av" style={{ background: x.c }}>{x.n[0]}</span><span><b>{x.n}</b><small>{x.v} {x.v <= 10 ? "زيارات" : "زيارة"}</small></span>
              <span className={`chip ${x.d > 14 ? "late" : ""}`}>{x.d > 14 ? `غاب ${days(x.d)}` : "زبون دايم"}</span>
            </button>))}
          </div>
        </div>
        <div className="pan rv" style={{ background: "var(--lilac)" }}>
          <div className="gap"><span>آخر زيارة<b>{g.last}</b></span><span className="ln"><span><NumberFlow value={g.d} /> {g.d === 2 || g.d > 10 ? "يوم" : "أيام"}</span></span><span>اليوم<b>{g.now}</b></span></div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} className="push" style={{ padding: 16 }} initial={{ opacity: 0, y: 34, scale: 0.93 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={sp}>
              <img src="/3d/s/cup.webp" alt="" /><div><b>قهوة الدوّار <small>الآن</small></b>{g.m}</div>
            </motion.div>
          </AnimatePresence>
          <p style={{ color: "#4e4638" }}>إنت بتكتب الرسالة، أو بتخليها تنبعث لحالها للي غاب وللي عيد ميلاده اليوم. وبتوصل بس لمين وافق على العروض.</p>
          <img src="/3d/bell.webp" alt="" style={{ width: 120, justifySelf: "end", marginBottom: -20 }} />
        </div>
      </div>
      <p className="note">أسماء وأرقام للتوضيح</p>
    </section>
  );
}

const HOURS = [22, 38, 56, 47, 40, 31, 12, 9, 11, 29, 44, 58, 62, 41];
const DEALS = [["خصم 20%", "خصم 20% على طلبك"], ["الحلو علينا", "الحلو علينا مع أي قهوة"], ["الثانية بنص السعر", "القهوة الثانية بنص السعر"]];
export function Quiet() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const [d, setD] = useState(0);
  return (
    <section className="sec wrap" id="quiet">
      <header className="rv"><h2>عبّي <em>أهدأ ساعاتك</em></h2><p>بنطلّعلك الوقت الفاضي من زياراتك، وإنت بتختار العرض.</p></header>
      <div className="duo2" ref={ref}>
        <div className="pan rv" style={{ background: "var(--mint)" }}>
          <div className="sheet" style={{ padding: 26 }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 20 }}><h3>الزيارات حسب الساعة</h3><span className="chip late">الأهدأ: 2 لـ 5 العصر</span></div>
            <div className="hours" role="img" aria-label="رسم توضيحي: أقل زيارات بين 2 و5 العصر">{HOURS.map((h, i) => <div key={i} className={i > 5 && i < 9 ? "q" : ""}><motion.i style={{ height: `${(h / 62) * 100}%` }} initial={{ scaleY: 0 }} animate={{ scaleY: seen ? 1 : 0 }} transition={{ ...sp, delay: i * 0.04 }} /><span>{((i + 7) % 12) + 1}</span></div>)}</div>
          </div>
        </div>
        <div className="pan rv" style={{ background: "var(--sun)" }}>
          <h3 style={{ fontSize: 26 }}>شو بتعرض عليهم؟</h3>
          <div className="chips">{DEALS.map(([t], i) => <button key={t} aria-pressed={i === d} onClick={() => setD(i)}>{t}</button>)}</div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={d} className="push" style={{ padding: 16 }} initial={{ opacity: 0, x: 50, scale: 0.94 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -30 }} transition={sp}>
              <img src="/3d/s/cup.webp" alt="" /><div><b>قهوة الدوّار <small>الآن</small></b>سارة، {DEALS[d][1]} اليوم من 2 لـ 5.</div>
            </motion.div>
          </AnimatePresence>
          <img src="/3d/gift.webp" alt="" style={{ width: 170, justifySelf: "end", marginBottom: -30 }} />
        </div>
      </div>
      <p className="note">أرقام للتوضيح</p>
    </section>
  );
}

const PANEL: Record<Theme, string> = { shemagh: "peach", khaish: "sun", sumac: "peach", zaatar: "mint", night: "sky", coffee: "sun", petra: "peach", aqaba: "sky", lemon: "sun", ink: "lilac" };
export function Studio() {
  const [shop, setShop] = useState("");
  const [theme, setTheme] = useState<Theme>("shemagh");
  const [icon, setIcon] = useState<Icon>("cup");
  const [tilt, setTilt] = useState([0, 0]);
  const sector = Object.entries(SECTORS).find(([, s]) => s.icon === icon)!;
  const url = `/signup?${new URLSearchParams({ ...(shop.trim() && { shop: shop.trim() }), sector: sector[0], theme, icon })}`;
  return (
    <section className="sec wrap" id="studio">
      <header className="rv"><h2>شكّل بطاقتك <em>هلأ</em></h2><p>اكتب اسم محلك واختار لونك. اللي بتعمله هون بيستناك لما تفتح حسابك.</p></header>
      <div className="studio rv">
        <div className="ctl">
          <label className="field"><span>اسم المحل</span><input id="studio-shop" value={shop} maxLength={60} placeholder="قهوة الدوّار" onChange={(e) => setShop(e.target.value)} /></label>
          <div className="field"><span>اللون</span><div className="sws" role="group" aria-label="اللون">{(Object.keys(THEMES) as Theme[]).map((k) => <button key={k} aria-pressed={k === theme} aria-label={THEMES[k].label} title={THEMES[k].label} style={{ background: THEMES[k].bg }} onClick={() => setTheme(k)} />)}</div></div>
          <div className="field"><span>الختم</span><div className="icos" role="group" aria-label="شكل الختم">{ICONS.map((k) => <button key={k} aria-pressed={k === icon} aria-label={Object.values(SECTORS).find((s) => s.icon === k)!.label} onClick={() => setIcon(k)}><StampIcon name={k} /></button>)}</div></div>
          <Link className="btn" href={url} style={{ justifySelf: "start" }}>كمّل بهالبطاقة <Arrow /></Link>
        </div>
        <div className="pan show" style={{ background: `var(--${PANEL[theme]})` }} onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); setTilt([((e.clientX - r.left) / r.width - 0.5) * 26, ((e.clientY - r.top) / r.height - 0.5) * -20]); }} onPointerLeave={() => setTilt([0, 0])}>
          <motion.div style={{ width: "100%", display: "grid", justifyItems: "center" }} animate={{ rotateY: tilt[0], rotateX: tilt[1] }} transition={{ type: "spring", stiffness: 140, damping: 16 }}>
            <LoyaltyCard key={icon} shop={shop || "قهوة الدوّار"} holder="سارة" balance={5} program={face({ theme, icon, reward: sector[1].kind === "stamps" ? sector[1].reward : "هدية من المحل" })} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const FITS = [["same", "قريبة من بعض", "star"], ["vary", "بتختلف كثير", "bag"], ["pack", "بيدفعوا باقة مقدّم", "coin"]] as const;
const FREQ = [["day", "تقريبًا كل يوم", 10, "أسبوعين"], ["week", "مرة بالأسبوع", 8, "شهرين"], ["month", "مرة بالشهر", 5, "خمس شهور"]] as const;
export function Quiz() {
  const [a, setA] = useState<string[]>([]);
  const step = a.length;
  const add = (v: string) => setA([...a, v]);
  const sector = SECTORS[a[0] as keyof typeof SECTORS] ?? SECTORS.cafe;
  const kind: Kind = a[1] === "vary" ? "points" : a[1] === "pack" ? "units" : "stamps";
  const f = FREQ.find((x) => x[0] === a[2]) ?? FREQ[1];
  const goal = kind === "stamps" ? f[2] : kind === "points" ? 300 : 10;
  const img = step === 0 ? "/3d/shop.webp" : step === 1 ? bigIcon(sector.icon) : step === 2 ? "/3d/coin.webp" : "/3d/gift.webp";
  return (
    <section className="sec wrap" id="fit">
      <div className="quiz">
        <div>
          <h2 style={{ marginBottom: 26 }}>شو بناسب <em>محلك؟</em></h2>
          <div className="prog" role="img" aria-label={`السؤال ${Math.min(step + 1, 3)} من 3`}>{[0, 1, 2].map((i) => <i key={i} data-on={step >= i} />)}</div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: -36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 28 }} transition={{ duration: 0.22 }} aria-live="polite">
              {step === 0 && <><h3 style={{ fontSize: 24 }}>شو نوع محلك؟</h3><div className="ans g">{Object.entries(SECTORS).filter(([k]) => k !== "other").map(([k, s]) => <button key={k} onClick={() => add(k)}><StampIcon name={s.icon} />{s.label}</button>)}</div></>}
              {step === 1 && <><h3 style={{ fontSize: 24 }}>كيف فواتير زباينك؟</h3><div className="ans">{FITS.map(([k, t, i]) => <button key={k} onClick={() => add(k)}><img src={`/3d/${i}.webp`} alt="" />{t}</button>)}</div></>}
              {step === 2 && <><h3 style={{ fontSize: 24 }}>زبونك الدايم كل قديش بيجي؟</h3><div className="ans">{FREQ.map(([k, t]) => <button key={k} onClick={() => add(k)}>{t}</button>)}</div></>}
              {step === 3 && <div className="glass" style={{ background: "#fff" }}><span className="chip">بننصحك</span><h3 style={{ fontSize: 30, marginTop: 10 }}>{kind === "stamps" ? `بطاقة ${goal} أختام` : kind === "points" ? "نقاط على قيمة الفاتورة" : "رصيد 10 مدفوع مسبقًا"}</h3><p className="mute" style={{ margin: "8px 0 20px" }}>{kind === "stamps" ? `زبونك بيوصل لمكافأته كل ${f[3]} تقريبًا، فبضل متحمّس يكمّل.` : kind === "points" ? "10 نقاط على كل دينار والمكافأة عند 300، فاللي فاتورته أكبر بيوصل أسرع." : "زبونك بيدفع مرة، وبتنخصم وحدة كل زيارة، فبضل راجعلك لحد ما تخلص الباقة."} وبتقدر تعدّلها بأي وقت قبل أول ختم.</p><Link className="btn" href={`/signup?${new URLSearchParams({ sector: a[0], kind, goal: String(goal) })}`}>ابدأ فيها <Arrow /></Link></div>}
            </motion.div>
          </AnimatePresence>
          {step > 0 && <button className="link" onClick={() => setA(a.slice(0, -1))}>رجوع</button>}
        </div>
        <div className="pan" style={{ background: `var(--${["peach", "sky", "sun", "mint"][step]})` }}>
          <AnimatePresence mode="wait" initial={false}><motion.img key={img} src={img} width={512} height={512} style={{ height: "auto" }} alt="" initial={{ opacity: 0, scale: 0.6, rotate: -18 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.8, rotate: 12 }} transition={{ type: "spring", stiffness: 240, damping: 18 }} /></AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export function Price() {
  const [y, setY] = useState<"m" | "y">("y");
  return (
    <section className="sec wrap" id="price">
      <header className="rv"><h2>سعر واحد، <em>وفيه كل إشي</em></h2></header>
      <div className="price rv">
        <div className="l">
          <Switch id="bill" label="الدفع" value={y} set={setY} items={[["m", "شهري"], ["y", "سنوي"]]} />
          <div className="amt"><NumberFlow value={y === "y" ? brand.priceYearly : brand.priceMonthly} /><small>دينار {y === "y" ? "بالسنة" : "بالشهر"}</small></div>
          <span className="save">{y === "y" ? <span className="chip" style={{ background: "#fff" }}>بتوفّر {brand.priceMonthly * 12 - brand.priceYearly} دينار بالسنة</span> : "بتوقف وقت ما بدك"}</span><br />
          <Link className="btn dark" href="/signup">جرّب {brand.trialDays} يوم مجانًا <Arrow /></Link>
        </div>
        <div><ul className="ticks">{["زباين وأختام بدون حد", "موظفين بدون حد، كل واحد بحسابه", "رسائل تلقائية للغايبين ولأعياد الميلاد", "تقرير الزيارات وأهدأ ساعاتك", "ملصق جاهز للطباعة بألوان محلك", "بيانات زباينك إلك، وبتنزّلها ملف وقت ما بدك"].map((t) => <li key={t}>{t}</li>)}</ul></div>
      </div>
    </section>
  );
}
