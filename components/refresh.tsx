"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
/** البطاقة مفتوحة قدام الكاشير: بنحدّثها كل كم ثانية حتى يطلع الختم لحاله، وبنوقف بعد 3 دقايق. */
export function Refresh() {
  const r = useRouter();
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => { if (document.visibilityState === "visible" && Date.now() - t0 < 180_000) r.refresh(); }, 4000);
    const back = () => { if (document.visibilityState === "visible") r.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", back); };
  }, [r]);
  return null;
}
