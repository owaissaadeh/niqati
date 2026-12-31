import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Form } from "@/components/form";
import { getMe } from "@/lib/auth";
import { SECTORS } from "@/lib/program";
import { brand } from "@/lib/brand";
import { signup } from "@/app/actions";
export const metadata: Metadata = { title: "حساب جديد" };
const CITIES = ["عمّان", "الزرقاء", "إربد", "العقبة", "السلط", "مادبا", "الكرك", "جرش", "عجلون", "المفرق", "معان", "الطفيلة"];
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const pre = await searchParams;
  if (await getMe()) redirect("/app");
  return (
    <div>
      <h1>اعمل بطاقة محلك</h1>
      <Form action={signup} submit={`ابدأ ${brand.trialDays} يوم مجانًا`}>
        {["theme", "icon", "kind", "goal"].map((k) => typeof pre[k] === "string" && <input key={k} type="hidden" name={k} value={pre[k]} />)}
        <label className="field"><span>اسم المحل</span><input name="shop" defaultValue={typeof pre.shop === "string" ? pre.shop : ""} required maxLength={60} /></label>
        <div className="two">
          <label className="field"><span>نوع المحل</span><select name="sector" defaultValue={pre.sector && pre.sector in SECTORS ? pre.sector : "cafe"}>{Object.entries(SECTORS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
          <label className="field"><span>المحافظة</span><select name="city">{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="field"><span>اسمك</span><input name="name" required maxLength={60} autoComplete="name" /></label>
        <label className="field"><span>الإيميل</span><input name="email" type="email" required autoComplete="email" dir="ltr" /></label>
        <label className="field"><span>كلمة السر</span><input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" /><small>8 خانات أو أكثر</small></label>
        <p className="small mute">بإنشاء الحساب بتوافق على <Link href="/terms">الشروط</Link> و<Link href="/privacy">الخصوصية</Link>.</p>
      </Form>
      <p style={{ marginTop: 20 }}>عندك حساب؟ <Link href="/login">سجّل دخول</Link></p>
    </div>
  );
}
