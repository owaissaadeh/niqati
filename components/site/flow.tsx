"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { LoyaltyCard } from "../loyalty-card";
import { Arrow } from "../icons";
import { face } from "./hero";
import { useStill } from "../sack";

const P = face({ reward: "قهوة على حسابنا" });
const Phone = ({ children, time = "9:41" }: { children: React.ReactNode; time?: string }) => <div className="phone"><div className="scr"><span className="t">{time}</span>{children}</div></div>;
const sp = { type: "spring", stiffness: 260, damping: 22 } as const;

/** ثلاث لوحات بتشتغل بالدور: مسح، بطاقة، ختم. بتعيد حالها طول ما هي قدام العين. */
export function Flow({ qr }: { qr: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.25 });
  const still = useStill();
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const id = setTimeout(() => setS((x) => (x + 1) % 7), [500, 1700, 1300, 1300, 1300, 1900, 2600][s]);
    return () => clearTimeout(id);
  }, [s, seen, still]);
  const t = still ? 5 : s;
  return (
    <section className="sec wrap" id="how">
      <header className="rv"><h2>من أول مسحة <em>لأول مكافأة</em></h2><p>الزبون ما بنزّل إشي، والكاشير ما بتغيّر عليه إشي.</p></header>
      <div className="flow" ref={ref}>
        <article className="rv">
          <div className="pan" style={{ background: "var(--peach)" }}>
            <motion.div className="stand" initial={{ rotate: -4 }} animate={{ rotate: -4, y: t === 1 ? -8 : 0, scale: t === 1 ? 1.03 : 1 }} transition={sp}>
              <img src="/3d/cup.webp" width={54} height={54} alt="" />خذ بطاقتك
              <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
              <small>امسح الرمز بكاميرتك</small>
              <AnimatePresence>{t === 1 && <motion.span key="b" className="beam" style={{ insetInline: 34 }} initial={{ top: 118, opacity: 0 }} animate={{ top: [118, 250, 118], opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.6, ease: "easeInOut" }} />}</AnimatePresence>
            </motion.div>
            <motion.img className="pop" src="/3d/star.webp" alt="" style={{ width: 96, insetInlineEnd: 18, bottom: 16 }} animate={{ rotate: t % 2 ? 14 : -8 }} transition={sp} />
          </div>
          <span className="node" data-on={t >= 2}><Arrow /></span>
          <h3>الزبون بمسح رمز محلك</h3><p>الرمز على الكاونتر. بكتب اسمه ورقمه مرة وحدة بس.</p>
        </article>
        <article className="rv">
          <div className="pan" style={{ background: "var(--lilac)" }}>
            <motion.div className="ph-mid" initial={false} animate={{ y: t >= 2 ? 0 : 150, rotate: t >= 2 ? 0 : 7 }} transition={sp}>
              <Phone>
                <AnimatePresence mode="popLayout" initial={false}>
                  {t >= 2 ? <motion.div key="c" initial={{ opacity: 0, scale: 0.7, rotateX: 50 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }} transition={sp}><LoyaltyCard shop="قهوة الدوّار" holder="سارة" balance={t >= 4 ? 1 : 0} program={P} /></motion.div>
                    : <motion.div key="w" exit={{ opacity: 0 }} style={{ height: 170, borderRadius: 20, background: "rgb(11 32 39 / .06)" }} />}
                </AnimatePresence>
                <AnimatePresence>{t >= 5 && <motion.div className="push" initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={sp}><img src="/3d/s/cup.webp" alt="" /><span style={{ all: "unset" }}><b>قهوة الدوّار <small>الآن</small></b>انضافلك ختم. باقي 7.</span></motion.div>}</AnimatePresence>
              </Phone>
            </motion.div>
            <motion.img className="pop" src="/3d/bell.webp" alt="" style={{ width: 92, insetInlineEnd: 12, top: 150 }} initial={false} animate={{ scale: t >= 5 ? 1 : 0, rotate: t >= 5 ? [0, 20, -16, 10, 0] : 0 }} transition={{ duration: 0.7 }} />
          </div>
          <span className="node" data-on={t >= 3}><Arrow /></span>
          <h3>بطاقته بتفتح على موبايله</h3><p>بالمتصفح مباشرة، على أندرويد وآيفون. وبقدر يضيفها على الشاشة الرئيسية.</p>
        </article>
        <article className="rv">
          <div className="pan" style={{ background: "var(--mint)" }}>
            <div className="ph-mid"><Phone>
              <b style={{ font: "700 20px var(--head)" }}>سارة</b>
              <span className="mute" style={{ marginTop: -10 }}>{t >= 4 ? "1" : "0"} من 8 أختام</span>
              <motion.span className="btn" style={{ width: "100%", borderRadius: 18 }} animate={{ scale: t === 3 ? [1, 0.92, 1] : 1 }} transition={{ delay: 0.5, duration: 0.45 }}>ضيف ختم</motion.span>
              <AnimatePresence>{t >= 4 && <motion.span className="toastish" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={sp}>انضاف الختم</motion.span>}</AnimatePresence>
            </Phone></div>
            <motion.img className="pop" src="/3d/stamp.webp" alt="" style={{ width: 128, insetInlineStart: 6, bottom: 34 }} initial={false} animate={t === 3 ? { y: [0, -70, 8, 0], rotate: [0, 10, 0, 0] } : { y: 0 }} transition={{ duration: 0.9, delay: 0.25 }} />
          </div>
          <h3>موظفك بختمله بضغطة</h3><p>من أي موبايل عندك. وكل ختم مسجّل باسم الموظف ووقته.</p>
        </article>
      </div>
    </section>
  );
}
