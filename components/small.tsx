"use client";
import { useEffect, useState, useTransition } from "react";
import { savePush, setMarketing } from "@/app/actions";

export const PrintButton = () => <button className="btn" onClick={() => print()}>اطبع الملصق</button>;

export function MarketingToggle({ token, on }: { token: string; on: boolean }) {
  const [busy, start] = useTransition();
  return <label className="check"><input type="checkbox" checked={on} disabled={busy} onChange={(e) => { const v = e.target.checked; start(() => setMarketing(token, v)); }} /><span>بدي توصلني عروض المحل<br /><small className="mute">بتقدر توقفها بأي وقت، وبطاقتك بتضل شغالة.</small></span></label>;
}

export function PushButton({ token, vapid }: { token: string; vapid: string }) {
  const [s, setS] = useState<"wait" | "none" | "ask" | "on" | "blocked" | "fail">("wait");
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setS("none");
    if (Notification.permission === "denied") return setS("blocked");
    navigator.serviceWorker.getRegistration("/sw.js").then((r) => r?.pushManager.getSubscription()).then((x) => setS(x ? "on" : "ask"), () => setS("ask"));
  }, []);
  async function enable() {
    try {
      if ((await Notification.requestPermission()) !== "granted") return setS("blocked");
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapid });
      setS((await savePush(token, sub.toJSON())) ? "on" : "fail");
    } catch { setS("fail"); }
  }
  if (s === "wait") return null;
  if (s === "on") return <p className="small mute">الإشعارات شغالة على هالموبايل.</p>;
  if (s === "none") return <p className="small mute">على الآيفون: اضغط مشاركة، بعدين «إضافة إلى الشاشة الرئيسية»، وافتح البطاقة من هناك لتفعّل الإشعارات.</p>;
  if (s === "blocked") return <p className="small mute">الإشعارات موقوفة من إعدادات المتصفح.</p>;
  return <div className="stack">{s === "fail" && <p className="msg bad">ما قدرنا نفعّلها. جرّب مرة ثانية.</p>}<button className="btn quiet" onClick={enable}>نبّهني لما ينضاف إشي أو يجي عرض</button></div>;
}
