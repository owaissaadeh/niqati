"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { brand } from "@/lib/brand";
import type { Program } from "@/lib/program";
import { LoyaltyCard } from "../loyalty-card";
import { Arrow } from "../icons";

/** أول رسمة لازم تطابق السيرفر، فبنقرأ إعداد "تقليل الحركة" بعدها. */
export function useStill() {
  const [still, set] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => set(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return still;
}
export type Face = Pick<Program, "kind" | "goal" | "reward" | "theme" | "icon" | "logo" | "unit_label">;
export const face = (x: Partial<Face>): Face => ({ kind: "stamps", goal: 8, reward: "", theme: "night", icon: "cup", logo: null, unit_label: "", ...x });
const CARDS = [
  { shop: "قهوة الدوّار", p: face({ reward: "قهوة على حسابنا" }) },
  { shop: "صالون أبو ليث", p: face({ goal: 6, reward: "قصة شعر مجانية", theme: "zaatar", icon: "scissors" }) },
  { shop: "فرن الحارة", p: face({ goal: 10, reward: "علبة معجنات", theme: "coffee", icon: "bread" }) },
];
const OBJ: [string, number, React.CSSProperties, number, number][] = [
  // الاسم، العمق، المكان، العرض، سرعة الطفو
  ["shop", 14, { insetInlineStart: "3%", bottom: "4%" }, 30, 9],
  ["gift", 34, { insetInlineEnd: "7%", bottom: "8%" }, 19, 7],
  ["cup", 26, { insetInlineEnd: "22%", top: "6%" }, 12, 6],
  ["burger", 40, { insetInlineEnd: "2%", top: "14%" }, 14, 8],
  ["coin", 46, { insetInlineStart: "26%", top: "7%" }, 9, 5.5],
  ["pole", 20, { insetInlineStart: "6%", top: "10%" }, 12, 7.5],
];
const BITS = ["#ff6f4d", "#ffc53d", "#087a6b", "#4db5ff", "#8b7bff"];
const L1 = ["خلّي", "زبونك"];

export function Hero() {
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
      <div className="stage pan fade" onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || still) return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5) * -1));
        e.currentTarget.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5) * -1));
      }}>
        {OBJ.map(([k, d, pos, w, t]) => <span key={k} className={`obj o-${k}`} style={{ "--d": d, "--w": `${w}%`, "--t": `${t}s`, ...pos } as React.CSSProperties}><img src={`/3d/${k}.webp`} width={512} height={512} alt="" /></span>)}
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
          <AnimatePresence>{full && !still && Array.from({ length: 34 }, (_, i) => {
            const a = (i / 34) * Math.PI * 2, r = 190 + ((i * 53) % 170);
            return <motion.i key={`${front}-${i}`} className="bit" style={{ background: BITS[i % 5], width: "auto", minWidth: 10 }} initial={{ x: 0, y: -40, opacity: 1, scale: 0 }} animate={{ x: Math.cos(a) * r, y: [-40, Math.sin(a) * r * 0.75 - 90, Math.sin(a) * r * 0.75 + 210], opacity: [1, 1, 0], scale: 1, rotate: i * 97 }} exit={{ opacity: 0 }} transition={{ duration: 1.9, ease: "easeOut" }} />;
          })}</AnimatePresence>
        </div>
        <div className="act"><button className="btn dark" onClick={press}>{full ? "سلّم المكافأة وابدأ من جديد" : "جرّب واختم لسارة"}</button></div>
      </div>
    </section>
  );
}
