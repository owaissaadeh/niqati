import type { Metadata, Viewport } from "next";
import "@fontsource-variable/alexandria/index.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./globals.css";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: `${brand.name} | بطاقات ولاء رقمية لمحلات الأردن`, template: `%s | ${brand.name}` },
  description: "بطاقة ولاء على موبايل زبونك بدون تطبيق: أختام أو نقاط أو رصيد مدفوع مسبقًا، للكافيهات والمطاعم والصالونات في الأردن.",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FBFDFE" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="ar-JO" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
