"use client";
import { Brand } from "@/components/brand";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const LINKS = [["top", "الرئيسية"], ["how", "كيف بشتغل"], ["kinds", "أنواع البطاقات"], ["guests", "زباينك"], ["studio", "صمّم بطاقتك"], ["price", "السعر"]] as const;
export function SiteNav() {
  const [at, setAt] = useState("top");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(e.target.id)), { rootMargin: "-35% 0px -60% 0px" });
    LINKS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return (
    <header className="topbar wrap">
      <Link href="/" className="brand"><Brand /></Link>
      <nav className="pill" aria-label="أقسام الصفحة">
        {LINKS.map(([id, t]) => (
          <a key={id} href={`#${id}`} aria-current={at === id ? "true" : undefined}>{at === id && <motion.i layoutId="pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}{t}</a>
        ))}
      </nav>
      <div className="end">
        <Link className="btn white sm login" href="/login">دخول</Link>
        <Link className="btn dark sm" href="/signup">ابدأ مجانًا</Link>
        <button className="burger" aria-expanded={open} aria-label="القائمة" onClick={() => setOpen(!open)}><span><i /><i /></span></button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav className="menu" aria-label="القائمة" initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
            {LINKS.map(([id, t]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{t}</a>)}
            <Link href="/login">دخول</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
