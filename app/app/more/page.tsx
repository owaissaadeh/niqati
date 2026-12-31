import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions";
export default async function Page() {
  const me = await requireUser();
  return (
    <>
      <div className="head"><h1>{me.merchant}</h1></div>
      <div className="panel stack">
        {me.role === "owner" && <><Link href="/app/poster">ملصق التسجيل</Link><Link href="/app/staff">الموظفين</Link><Link href="/app/billing">الاشتراك</Link></>}
        <form action={logout}><button className="btn line sm">خروج</button></form>
      </div>
    </>
  );
}
