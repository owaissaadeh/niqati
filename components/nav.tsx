"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UiIcon } from "./icons";

const OWNER = [
  ["/app", "اليوم", "home", ""], ["/app/scan", "اختم", "scan", ""], ["/app/customers", "الزباين", "people", ""], ["/app/campaigns", "العروض", "send", ""],
  ["/app/card", "البطاقة", "card", ""], ["/app/poster", "ملصق التسجيل", "print", "wide"], ["/app/staff", "الموظفين", "people", "wide"], ["/app/billing", "الاشتراك", "more", "wide"], ["/app/more", "المزيد", "more", "narrow"],
] as const;
export function Nav({ owner }: { owner: boolean }) {
  const path = usePathname();
  return OWNER.filter((x) => owner || x[0] === "/app/scan" || x[0] === "/app/more").map(([href, label, icon, cls]) => {
    const on = href === "/app" ? path === href : path.startsWith(href);
    return <Link key={href} href={href} className={cls} aria-current={on ? "page" : undefined}><UiIcon name={icon} />{label}</Link>;
  });
}
