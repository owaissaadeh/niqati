import { Brand } from "@/components/brand";
import Link from "next/link";
import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/auth";
import { isActive } from "@/lib/loyalty";
import { logout } from "@/app/actions";
export const metadata: Metadata = { title: "لوحة المحل", robots: { index: false } };
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const end = new Date(Math.max(+me.trial_ends_at, me.paid_until ? +me.paid_until : 0));
  const left = Math.ceil((+end - Date.now()) / 86400000);
  return (
    <div className="shell">
      <nav className="side" aria-label="لوحة المحل">
        <Link className="brand" href={me.role === "owner" ? "/app" : "/app/scan"}><Brand /></Link>
        <Nav owner={me.role === "owner"} />
        <div className="who"><strong>{me.merchant}</strong><br />{me.name}<form action={logout} style={{ marginTop: 8 }}><button className="btn line sm">خروج</button></form></div>
      </nav>
      <main className="main">
        {me.role === "owner" && !isActive(me) && <p className="msg bad no-print" style={{ marginBottom: 20 }}>اشتراكك منتهي، والإضافة لزباينك واقفة. <Link href="/app/billing">جدّد الاشتراك</Link></p>}
        {me.role === "owner" && isActive(me) && left <= 7 && <p className="msg warn no-print" style={{ marginBottom: 20 }}>{left === 1 ? "باقي يوم" : left === 2 ? "باقي يومين" : `باقي ${left} أيام`} على نهاية اشتراكك. <Link href="/app/billing">جدّد الاشتراك</Link></p>}
        {children}
      </main>
    </div>
  );
}
