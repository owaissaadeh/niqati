import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Form } from "@/components/form";
import { getMe } from "@/lib/auth";
import { login } from "@/app/actions";
export const metadata: Metadata = { title: "تسجيل الدخول" };
export default async function Page() {
  if (await getMe()) redirect("/app");
  return (
    <div>
      <h1>أهلًا من جديد</h1>
      <Form action={login} submit="دخول">
        <label className="field"><span>الإيميل</span><input name="email" type="email" required autoComplete="email" dir="ltr" /></label>
        <label className="field"><span>كلمة السر</span><input name="password" type="password" required autoComplete="current-password" dir="ltr" /></label>
      </Form>
      <p style={{ marginTop: 20 }}>ما عندك حساب؟ <Link href="/signup">اعمل واحد</Link></p>
    </div>
  );
}
