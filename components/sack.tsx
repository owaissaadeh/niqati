"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";

/** مكان الرمية وأعلى نقطة فيها، بوحدة عرض الزر. */
export type From = [x: number, y: number, top?: number];
interface Fly { id: number; from: From; red: boolean }
/** أماكن الأزرار على وجه الكيس، نفس ترتيب الشعار. */
const FACE: [string, number, number, number, number][] = [["red", 38.700, 49.500, 12.800, -8], ["olive", 59.600, 50.800, 13.400, -24], ["olive", 35.100, 64.800, 14, 22], ["red", 58.900, 65.400, 13, -18], ["olive", 47.600, 71.200, 16.600, 0]];

export function useStill() {
  // أول رسمة لازم تطابق السيرفر، فبنقرأ إعداد "تقليل الحركة" بعدها.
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

/** كل رمية بتطير، بتنزل بالكيس، وبعدها بس بينزيد العدد. */
export function useSack(goal: number) {
  const still = useStill();
  const [n, setN] = useState(0);
  const [fly, setFly] = useState<Fly[]>([]);
  const id = useRef(0);
  const pending = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const toss = useCallback((from: From, delay = 0) => {
    if (pending.current >= goal) return;
    pending.current++;
    if (still) return setN((x) => Math.min(goal, x + 1));
    timers.current.push(window.setTimeout(() => {
      const f = { id: ++id.current, from, red: id.current % 2 === 1 };
      setFly((l) => [...l, f]);
      timers.current.push(window.setTimeout(() => { setN((x) => Math.min(goal, x + 1)); setFly((l) => l.filter((x) => x.id !== f.id)); }, 950));
    }, delay));
  }, [goal, still]);
  const empty = useCallback(() => { pending.current = 0; setN(0); }, []);
  return { n, fly, toss, empty, still, full: n >= goal };
}

export function Sack({ n, fly, goal, prize }: { n: number; fly: Fly[]; goal: number; prize?: string }) {
  const c = useAnimationControls();
  useEffect(() => { if (n) c.start({ scaleX: [1, 1.045, 0.985, 1], scaleY: [1, 0.95, 1.02, 1], transition: { duration: 0.5, ease: "easeOut" } }); }, [n, c]);
  const shown = Math.ceil((n / goal) * FACE.length);
  return (
    <motion.div className="sack" animate={c} role="img" aria-label={`كيس فيه ${n} من ${goal}`}>
      <img src="/brand/sack-back.webp" width={900} height={1040} alt="" />
      {prize && <AnimatePresence>{n >= goal && <motion.img key="p" className="prize" src={prize} alt="" initial={{ y: "70%", scale: 0.5, rotate: -20 }} animate={{ y: "-48%", scale: 1, rotate: [-20, 8, 0] }} exit={{ y: "80%", scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 170, damping: 14, rotate: { duration: 0.7 } }} />}</AnimatePresence>}
      {fly.map((f) => {
        const [x, y, top = -2.6] = f.from;
        return <motion.img key={f.id} className="toss" src={`/brand/coin-${f.red ? "red" : "olive"}.webp`} alt="" initial={{ x: `${x * 100}%`, y: `${y * 100}%`, scale: 0.4, opacity: 0 }}
          animate={{ x: [`${x * 100}%`, `${x * 45}%`, "0%", "0%"], y: [`${y * 100}%`, `${top * 100}%`, "20%", "165%"], scale: [0.4, 1.15, 1, 0.9], opacity: [0, 1, 1, 1], rotate: [0, x > 0 ? -240 : 240, x > 0 ? -360 : 360, x > 0 ? -380 : 380] }}
          transition={{ duration: 0.95, times: [0, 0.45, 0.82, 1], ease: ["easeOut", "easeIn", "linear"] }} />;
      })}
      <img src="/brand/sack-front.webp" width={900} height={1040} alt="" />
      {FACE.map(([k, x, y, w, r], i) => <motion.img key={i} className="face" src={`/brand/coin-${k}.webp`} alt="" style={{ left: `${x}%`, top: `${y}%`, width: `${w * 1.22}%`, x: "-50%", y: "-50%", rotate: r }} initial={false} animate={{ scale: i < shown ? 1 : 0 }} transition={{ type: "spring", stiffness: 380, damping: 17 }} />)}
    </motion.div>
  );
}

/** كيس صغير بيستقبل نقاطه لما يظهر، مثلًا بعد الختم عند الكاشير. */
export function SackDrop({ count = 1, loop }: { count?: number; loop?: boolean }) {
  const goal = loop ? 10 : count;
  const { n, fly, toss, empty, still, full } = useSack(goal);
  const i = useRef(0);
  useEffect(() => { if (!loop) for (let k = 0; k < count; k++) toss([k % 2 ? 1.8 : -1.8, -0.6, -1.8], 150 + k * 170); }, [toss, count, loop]);
  useEffect(() => {
    if (!loop || still) return;
    if (full) { const t = setTimeout(empty, 2600); return () => clearTimeout(t); }
    const t = setInterval(() => toss([[-2.6, 2.4, -1.2, 1.5][i.current++ % 4], -1.6, -2.6]), 1100);
    return () => clearInterval(t);
  }, [loop, still, full, toss, empty]);
  return <Sack n={n} fly={fly} goal={goal} />;
}
