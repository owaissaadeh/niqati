"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { brand } from "@/lib/brand";
import type { Program } from "@/lib/program";
import { LoyaltyCard } from "../loyalty-card";
import { Arrow } from "../icons";
import NumberFlow from "@number-flow/react";
import { Sack, useSack, useStill, type From } from "../sack";

export type Face = Pick<Program, "kind" | "goal" | "reward" | "theme" | "icon" | "logo" | "unit_label">;
export const face = (x: Partial<Face>): Face => ({ kind: "stamps", goal: 8, reward: "", theme: "shemagh", icon: "cup", logo: null, unit_label: "", ...x });
const CARDS = [
  { shop: "قهوة الدوّار", p: face({ reward: "قهوة على حسابنا" }) },
  { shop: "صالون أبو ليث", p: face({ goal: 6, reward: "قصة شعر مجانية", theme: "zaatar", icon: "scissors" }) },
  { shop: "فرن الحارة", p: face({ goal: 10, reward: "علبة معجنات", theme: "khaish", icon: "bread" }) },
];
const OBJ: [string, number, number, number, React.CSSProperties][] = [
  // الاسم، العمق، العرض، سرعة الطفو، المكان
  ["shop", 14, 27, 9, { insetInlineStart: "3%", bottom: "9%" }],
  ["drop", 30, 13, 7, { insetInlineEnd: "8%", bottom: "13%" }],
  ["cup", 26, 13, 6, { insetInlineEnd: "22%", top: "8%" }],
  ["burger", 40, 15, 8, { insetInlineEnd: "3%", top: "20%" }],
  ["croissant", 34, 12, 5.5, { insetInlineStart: "23%", top: "7%" }],
  ["pole", 20, 11, 7.5, { insetInlineStart: "5%", top: "12%" }],
];
const BITS = ["#c02626", "#d4a373", "#2b4228", "#e0655c", "#f0dcb4"];
const L1 = ["خلّي", "زبونك"];

/** من وين بترمي كل قطعة نقطتها: نفس ترتيب OBJ، بوحدة عرض الزر. */
const FROM: From[] = [[5.2, 3, -1.2], [-5.4, 3.2, -1.2], [-3.6, 0, -1.4], [-6.2, 0.6, -1.3], [3.4, 0, -1.4], [6, 0.4, -1.3]];
const GOAL = 10;
const parallax = (still: boolean) => (e: React.PointerEvent<HTMLDivElement>) => {
  if (e.pointerType !== "mouse" || still) return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5) * -1));
  e.currentTarget.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5) * -1));
};
function Confetti({ on }: { on: boolean }) {
  return <AnimatePresence>{on && Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2, r = 190 + ((i * 53) % 170);
    return <motion.i key={i} className="bit" style={{ background: BITS[i % 5], width: "auto", minWidth: 10 }} initial={{ x: 0, y: -40, opacity: 1, scale: 0 }} animate={{ x: Math.cos(a) * r, y: [-40, Math.sin(a) * r * 0.75 - 90, Math.sin(a) * r * 0.75 + 210], opacity: [1, 1, 0], scale: 1, rotate: i * 97 }} exit={{ opacity: 0 }} transition={{ duration: 1.9, ease: "easeOut" }} />;
  })}</AnimatePresence>;
}

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  const { n, fly, toss, empty, still, full } = useSack(GOAL);
  const turn = useRef(0);
  const [kick, setKick] = useState(-1);
  const next = (delay = 0) => { const i = turn.current++ % FROM.length; setKick(i); toss(FROM[i], delay); };
  useEffect(() => {
    if (!seen || still) return;
    if (full) { const t = setTimeout(empty, 4200); return () => clearTimeout(t); }
    const t = setInterval(() => next(), 1250);
    return () => clearInterval(t);
  }, [seen, still, full, toss, empty]);
  return (
    <section className="hero wrap" id="top">
      <h1>
        {L1.map((w, i) => <span key={w} style={{ "--i": i } as React.CSSProperties}>{w}{i === 0 && "\u00a0"}</span>)}<br />
        <span style={{ "--i": 2 } as React.CSSProperties}><em>يرجعلك</em></span>
      </h1>
      <p className="sub fade">بطاقة ولاء باسم محلك على موبايل زبونك. بمسحة بفتحها، وبمسحة بتختمله.</p>
      <div className="row fade">
        <Link className="btn" href="/signup">اعمل بطاقة محلك <Arrow /></Link>
        <a className="btn white" href="#how">شوف كيف بتشتغل</a>
      </div>
      <p className="small mute fade" style={{ marginTop: 16 }}>{brand.trialDays} يوم مجانًا، بدون بطاقة بنكية وبدون تطبيق</p>
      <div className="stage pour pan fade" ref={ref} onPointerMove={parallax(still)}>
        <div className="strip" aria-hidden="true" />
        {OBJ.map(([k, d, w, t, pos], i) => <span key={k} className={`obj o-${k}`} style={{ "--d": d, "--w": `${w}%`, "--t": `${t}s`, ...pos } as React.CSSProperties}><motion.span style={{ display: "block" }} animate={kick === i && !still ? { scale: [1, 1.14, 1], rotate: [0, -7, 0] } : { scale: 1, rotate: 0 }} transition={{ duration: 0.45 }}><img src={`/3d/${k}.webp`} width={512} height={512} alt="" /></motion.span></span>)}
        <div className="bag"><Sack n={n} fly={fly} goal={GOAL} prize="/3d/gift.webp" /></div>
        <div className="deck" style={{ pointerEvents: "none" }}><Confetti on={full && !still} /></div>
        <div className="act">
          <span className="tally"><b><NumberFlow value={n * 10} /></b> من 100 نقطة</span>
          <button className="btn dark" onClick={() => (full ? empty() : [0, 130, 260].forEach((d) => next(d)))}>{full ? "عبّيه من جديد" : "ارمِ نقاط بالكيس"}</button>
        </div>
      </div>
    </section>
  );
}

export function Try() {
  const still = useStill();
  const [front, setFront] = useState(0);
  const [bal, setBal] = useState([5, 4, 6]);
  const [hit, setHit] = useState(0);
  const [busy, setBusy] = useState(false);
  const goal = CARDS[front].p.goal, n = bal[front], full = n >= goal;
  const put = (v: number) => setBal((b) => b.map((x, i) => (i === front ? v : x)));
  function press() {
    if (busy) return;
    if (full) return put(0);
    if (still) return put(n + 1);
    setBusy(true); setHit((h) => h + 1);
    setTimeout(() => put(n + 1), 330);
    setTimeout(() => setBusy(false), 700);
  }
  return (
    <section className="sec wrap" id="try">
      <header className="rv"><h2>وإذا محلك <em>بحب الأختام</em></h2><p>جرّب بإيدك: اختم لسارة لحد ما تكتمل بطاقتها، أو اختار بطاقة ثانية.</p></header>
      <div className="stage pan rv">
        <div className="deck">
          {CARDS.map((c, i) => {
            const k = (i - front + CARDS.length) % CARDS.length;
            return (
              <motion.button key={c.shop} className="slot" aria-label={k ? `اعرض بطاقة ${c.shop}` : c.shop} aria-hidden={k ? undefined : true} tabIndex={k ? 0 : -1} onClick={() => (k ? setFront(i) : press())} initial={false} style={{ zIndex: 5 - k }}
                animate={{ x: [0, 118, -118][k], y: [-26, -44, -44][k], rotate: [0, 9, -9][k], scale: [1, 0.88, 0.88][k] }} whileHover={k ? { y: -62 } : undefined} transition={{ type: "spring", stiffness: 210, damping: 21 }}>
                <motion.div key={k ? "r" : hit} animate={!k && hit ? { scale: [1, 1, 0.955, 1.01, 1], rotate: [0, 0, -1.6, 0.5, 0] } : {}} transition={{ duration: 0.7, times: [0, 0.42, 0.52, 0.75, 1] }}>
                  <LoyaltyCard shop={c.shop} holder="سارة" balance={bal[i]} program={c.p} />
                </motion.div>
              </motion.button>
            );
          })}
          {hit > 0 && !still && <motion.img key={hit} className="hit" src="/3d/stamp.webp" alt="" initial={{ opacity: 0, x: 90, y: -260, rotate: 24, scale: 1.25 }} animate={{ opacity: [0, 1, 1, 1, 0], x: [90, 20, 20, 60, 90], y: [-260, -70, -58, -170, -250], rotate: [24, -6, -6, 8, 18], scale: [1.25, 1, 0.94, 1.05, 1.15] }} transition={{ duration: 0.85, times: [0, 0.38, 0.46, 0.8, 1], ease: "easeInOut" }} />}
          <Confetti on={full && !still} />
        </div>
        <div className="act"><button className="btn dark" onClick={press}>{full ? "سلّم المكافأة وابدأ من جديد" : "جرّب واختم لسارة"}</button></div>
      </div>
    </section>
  );
}
