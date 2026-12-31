/** نسخة العرض: شاشات التطبيق الحقيقية ملتقطة، ومكوّناته التفاعلية نفسها فوق بيانات وهمية بالذاكرة. */
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { HeroDemo } from "@/components/hero-demo";
import { Designer } from "@/components/designer";
import { LoyaltyCard } from "@/components/loyalty-card";
import { Scanner } from "@/components/scanner";
import { dateTime, num } from "@/lib/format";
import { customer, db, onChange, qr } from "./store";

const pages: Record<string, string> = JSON.parse(document.getElementById("pages")!.textContent!);
const root = document.getElementById("root")!;
const toast = document.getElementById("toast")!;
let mounted: Root[] = [];
let timer = 0;
let at = "";
// نوافذ التأكيد والطباعة ممنوعة داخل صفحة العرض، فبنعتبر الجواب نعم.
window.confirm = () => true;
window.print = () => say("الطباعة بتشتغل بالتطبيق الحقيقي، مش بنسخة العرض.");
function say(t: string) {
  toast.textContent = t; toast.hidden = false;
  clearTimeout(timer); timer = window.setTimeout(() => (toast.hidden = true), 3500);
}
function mount(el: Element | null, node: React.ReactNode) {
  if (!el) return;
  const r = createRoot(el); mounted.push(r);
  flushSync(() => r.render(node));
}
const useDb = () => { const [, set] = useState(0); useEffect(() => onChange(() => set((n) => n + 1)), []); };

const LABEL: Record<string, string> = { redeem: "استلمت مكافأتك", topup: "شحن باقة", use: "استخدمت وحدة" };
function Pass({ id }: { id: string }) {
  useDb();
  const c = customer(id), p = db.program;
  const [svg, setSvg] = useState("");
  useEffect(() => { qr(c.token).then(setSvg); }, [c.token]);
  return (
    <div className="pass">
      <LoyaltyCard shop={db.shop} holder={c.name.split(" ")[0]} balance={c.balance} program={p}><div className="qr" role="img" aria-label="رمز بطاقتك" dangerouslySetInnerHTML={{ __html: svg }} /></LoyaltyCard>
      <p className="mute" style={{ textAlign: "center" }}>اعرض الرمز للكاشير، أو أعطيه رقم موبايلك.</p>
      <section className="panel"><h2>زياراتك</h2>
        {c.events.length ? <ul className="ledger">{c.events.slice(0, 5).map((e) => <li key={e.id}><span>{e.kind === "earn" ? (p.kind === "stamps" ? "ختم جديد" : "نقاط جديدة") : LABEL[e.kind]}<br /><small className="mute">{dateTime(e.at)}</small></span><b className="num ltr">{e.delta > 0 ? "+" : ""}{num(e.delta)}</b></li>)}</ul> : <p className="mute">أول زيارة بتظهر هون.</p>}
      </section>
    </div>
  );
}
const Scan = ({ id }: { id?: string }) => { useDb(); return <Scanner key={`${id}${db.program.kind}`} program={db.program} owner initial={id && customer(id).token} />; };
function Live() {
  return (
    <div className="wrap live-demo">
      <header><h1>اختم من الكاشير، وشوفها عند الزبون</h1><p className="mute">اضغط «ضيف ختم» والبطاقة بتتحدث لحالها. بالتطبيق الحقيقي في كمان مهلة بين الختم والثاني، حتى ما ينحسب مرتين.</p></header>
      <div className="duo"><section><h2>موبايل الزبون</h2><Pass id={db.me} /></section><section><h2>موبايل الكاشير</h2><Scan id={db.me} /></section></div>
    </div>
  );
}

const TABS: [string, string][] = [["home", "الموقع"], ["live", "جرّب الختم"], ["join", "تسجيل الزبون"], ["app", "لوحة المحل"]];
function show(key: string, scan?: string) {
  if (key !== "live" && !pages[key]) return say("هالصفحة مش موجودة بنسخة العرض.");
  at = key;
  mounted.forEach((r) => r.unmount()); mounted = [];
  root.innerHTML = pages[key] ?? "";
  if (key === "live") mount(root.appendChild(document.createElement("div")), <Live />);
  if (key === "home") mount(root.querySelector(".demo")?.parentElement?.appendChild(document.createElement("div")) ?? null, <HeroDemo />), root.querySelector(".demo")?.remove();
  if (key === "join") { const old = root.querySelector(".lcard")!; const box = document.createElement("div"); box.style.cssText = "width:100%;display:grid;justify-items:center"; old.replaceWith(box); mount(box, <LoyaltyCard shop={db.shop} balance={0} program={db.program} />); }
  if (key === "app-scan") { const m = root.querySelector(".main")!; m.innerHTML = ""; mount(m, <Scan id={scan} />); }
  if (key === "app-card") { const m = root.querySelector(".main")!; m.innerHTML = ""; mount(m, <Designer shop={db.shop} program={db.program} locked={false} fresh={false} />); }
  document.querySelectorAll("#bar button").forEach((b) => b.setAttribute("aria-current", String((b as HTMLElement).dataset.k === (key.startsWith("app") ? "app" : key))));
  scrollTo({ top: 0, behavior: "instant" });
  if (location.hash.slice(1) !== key) try { history.replaceState(null, "", "#" + key); } catch { /* الإطار ممكن يمنعها */ }
}
function open(href: string) {
  const u = new URL(href, "http://x");
  if (u.pathname.startsWith("/c/")) return show("live");
  if (u.pathname === "/app/scan" && u.searchParams.get("c")) return show("app-scan", db.customers.find((c) => c.token === u.searchParams.get("c"))?.id);
  if (u.pathname.endsWith("/export")) return say("تنزيل ملف الزباين بيشتغل بالتطبيق الحقيقي.");
  show(keyOf(u.pathname + u.search));
}
function keyOf(path: string) {
  if (path === "/") return "home";
  if (path.startsWith("/j/")) return "join";
  return path.slice(1).replace(/[^A-Za-z0-9]+/g, "-").replace(/-+$/, "").toLowerCase();
}
document.getElementById("bar")!.querySelector("nav")!.innerHTML = TABS.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join("");
document.addEventListener("click", (e) => {
  const t = e.target as Element;
  const b = t.closest<HTMLElement>("#bar button");
  if (b) return show(b.dataset.k!);
  // الكاميرا ممنوعة داخل صفحة العرض، فبنمثّل إنه الموظف مسح بطاقة زبونة.
  if (t.closest(".cam button")) { e.stopPropagation(); say("الكاميرا ما بتفتح بنسخة العرض، فمثّلنا إنك مسحت بطاقة سارة."); return show("app-scan", db.me); }
  if (t.closest("button[data-print]")) return window.print();
  const a = t.closest("a");
  const h = a?.getAttribute("href");
  if (!h) return;
  if (h.startsWith("#")) { e.preventDefault(); return document.getElementById(h.slice(1))?.scrollIntoView({ behavior: "smooth" }); }
  if (h.startsWith("/")) { e.preventDefault(); open(h); }
}, true);
document.addEventListener("submit", (e) => {
  const f = e.target as HTMLElement;
  if (f.closest(".scan, .designer")) return;
  e.preventDefault();
  if (at === "join") { const d = new FormData(f as HTMLFormElement); db.join(String(d.get("name")), String(d.get("phone"))); return show("live"); }
  if (at === "signup") return show("app-card");
  if (at === "login") return show("app");
  if (f.closest(".who")) return show("home");
  say("نسخة عرض: ما في إشي بينحفظ أو بينبعث من هون.");
}, true);
addEventListener("hashchange", () => { const k = location.hash.slice(1); if (k !== at && (pages[k] || k === "live")) show(k); });
const k0 = location.hash.slice(1);
show(pages[k0] || k0 === "live" ? k0 : "home");
