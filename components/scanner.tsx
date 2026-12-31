"use client";
import { SackDrop } from "./sack";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import jsQR from "jsqr";
import { doOp, lookup, undo, type ScanCard, type ScanResult } from "@/app/actions";
import { displayPhone } from "@/lib/phone";
import { num } from "@/lib/format";
import type { Program } from "@/lib/program";

type P = Pick<Program, "kind" | "goal" | "reward" | "unit_label">;
type Kind = "earn" | "redeem" | "topup" | "use";

export function Scanner({ program: p, owner, initial }: { program: P; owner: boolean; initial?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [cam, setCam] = useState<"off" | "on" | "denied">("off");
  const [card, setCard] = useState<ScanCard | null>(null);
  const [err, setErr] = useState<{ code?: string; text: string } | null>(null);
  const [done, setDone] = useState("");
  const [landed, setLanded] = useState<{ id: string; n: number } | null>(null);
  const [amount, setAmount] = useState("");
  const [units, setUnits] = useState(String(p.goal));
  const [showQr, setShowQr] = useState(false);
  const [busy, start] = useTransition();
  /** المفتاح بضل نفسه لحد ما تنجح العملية، فإعادة المحاولة بعد انقطاع النت ما بتختم مرتين. */
  const key = useRef<{ kind: string; id: string } | null>(null);

  const take = useCallback((r: ScanResult) => {
    if (r.ok) { setCard(r.card); setErr(null); return true; }
    setErr({ code: r.code, text: r.error });
    return false;
  }, []);
  const find = useCallback((s: string) => {
    setErr(null); setDone(""); setAmount(""); setShowQr(false); key.current = null;
    start(async () => {
      try { take(await lookup(s)); } catch { setErr({ text: "ما في اتصال. تأكد من الإنترنت وجرّب." }); }
    });
  }, [take]);

  useEffect(() => { if (initial) find(initial); }, [initial, find]);

  useEffect(() => {
    if (cam !== "on") return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let dead = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (dead) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.current!.srcObject = s;
        await video.current!.play();
        const tick = () => {
          const v = video.current;
          if (dead || !v) return;
          if (v.videoWidth) {
            const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
            canvas.width = v.videoWidth * k; canvas.height = v.videoHeight * k;
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const hit = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
            if (hit?.data) { setCam("off"); find(hit.data); return; }
          }
          timer = window.setTimeout(tick, 150);
        };
        tick();
      } catch { if (!dead) setCam("denied"); }
    })();
    return () => { dead = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [cam, find]);

  function act(kind: Kind, force = false) {
    const sig = `${kind}:${amount}:${units}`;
    if (key.current?.kind !== sig) key.current = { kind: sig, id: crypto.randomUUID() };
    const id = key.current.id;
    setDone(""); setLanded(null);
    start(async () => {
      try {
        const r = await doOp(card!.id, { kind, amount: kind === "earn" && p.kind === "points" ? amount || "0" : undefined, units: kind === "topup" ? Number(units) : undefined, force }, id);
        if (!take(r)) return;
        key.current = null;
        setAmount("");
        const d = r.ok ? r.delta ?? 0 : 0;
        setDone(kind === "earn" ? (p.kind === "points" ? `انضاف ${num(d)} نقطة` : "انضاف الختم") : kind === "redeem" ? "انسجّل استلام المكافأة" : kind === "topup" ? `انشحن ${num(d)}` : "انخصمت وحدة");
        if (kind === "earn" || kind === "topup") setLanded({ id, n: p.kind === "stamps" ? 1 : 4 });
        navigator.vibrate?.(60);
      } catch { setErr({ text: "ما في اتصال. اضغط مرة ثانية، وما رح تنحسب مرتين." }); }
    });
  }
  const reset = () => { setCard(null); setErr(null); setDone(""); setShowQr(false); key.current = null; };

  if (card) {
    const ready = p.kind !== "units" && card.balance >= p.goal;
    return (
      <div className="scan">
        <div className="panel stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div><h1 style={{ fontSize: 24 }}>{card.name}</h1><span className="mute num ltr">{displayPhone(card.phone)}</span></div>
            <div style={{ textAlign: "end" }}><b style={{ font: "700 34px/1.1 var(--head)" }} className="num" data-testid="balance">{num(card.balance)}</b><br /><span className="small mute">{p.kind === "units" ? `${p.unit_label} متبقية` : `من ${num(p.goal)} ${p.kind === "stamps" ? "أختام" : "نقطة"}`}</span></div>
          </div>
          <div aria-live="polite">
            {done && (landed ? <div className="landed" key={landed.id}><SackDrop count={landed.n} /><p className="msg ok">{done}</p></div> : <p className="msg ok">{done}</p>)}
            {err && <p className="msg bad">{err.text}</p>}
          </div>
          {err?.code === "cooldown" && owner && <button className="btn line" disabled={busy} onClick={() => act("earn", true)}>ضيف على أي حال</button>}
          {ready && <button className="btn big" disabled={busy} onClick={() => act("redeem")}>سلّم المكافأة: {p.reward}</button>}
          {p.kind === "stamps" && <button className={`btn ${ready ? "quiet" : "big"}`} disabled={busy} onClick={() => act("earn")}>ضيف ختم</button>}
          {p.kind === "points" && (
            <form className="form" onSubmit={(e) => { e.preventDefault(); act("earn"); }}>
              <label className="field"><span>قيمة الفاتورة بالدينار</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="3.75" dir="ltr" required autoFocus /></label>
              <button className={`btn ${ready ? "quiet" : "big"}`} disabled={busy}>ضيف النقاط</button>
            </form>
          )}
          {p.kind === "units" && (
            <>
              <button className="btn big" disabled={busy || card.balance < 1} onClick={() => act("use")}>اخصم {p.unit_label}</button>
              <form className="row" onSubmit={(e) => { e.preventDefault(); if (confirm(`تشحن ${units} لـ ${card.name}؟`)) act("topup"); }}>
                <label className="field" style={{ flex: 1 }}><span>شحن باقة جديدة</span><input type="number" min={1} max={500} value={units} onChange={(e) => setUnits(e.target.value)} dir="ltr" required /></label>
                <button className="btn quiet" style={{ alignSelf: "end" }} disabled={busy}>اشحن</button>
              </form>
            </>
          )}
          {done && <button className="btn line" disabled={busy} onClick={() => start(async () => { if (take(await undo(card.id))) { setLanded(null); setDone("رجعنا عن آخر عملية"); } })}>تراجع عن آخر عملية</button>}
        </div>
        <button className="btn quiet" onClick={() => { reset(); setCam("on"); }}>امسح الزبون اللي بعده</button>
        <button className="btn line sm" onClick={() => setShowQr(!showQr)}>{showQr ? "أخفي الرمز" : "الزبون غيّر موبايله؟ اعرضله بطاقته"}</button>
        {showQr && <div className="panel empty"><p>خلّيه يمسح هالرمز بكاميرته وبتفتح بطاقته عنده. تأكد إنه صاحب الرقم.</p><div className="qr" style={{ width: 220 }} dangerouslySetInnerHTML={{ __html: card.qr }} /></div>}
      </div>
    );
  }
  return (
    <div className="scan">
      <h1 style={{ fontSize: 26 }}>امسح بطاقة الزبون</h1>
      <div className="cam">
        {cam === "on" ? <><video ref={video} playsInline muted /><div className="frame" /></> : (
          <div>{cam === "denied" && <p>ما قدرنا نفتح الكاميرا. اسمحلها من إعدادات المتصفح، أو استعمل رقم الموبايل تحت.</p>}<button className="btn lemon" onClick={() => { setErr(null); setCam("on"); }}>{busy ? "لحظة…" : "افتح الكاميرا"}</button></div>
        )}
      </div>
      {err && <p className="msg bad" role="alert">{err.text}</p>}
      <form className="panel form" onSubmit={(e) => { e.preventDefault(); find(String(new FormData(e.currentTarget).get("phone"))); }}>
        <label className="field"><span>أو دوّر برقم الموبايل</span><input name="phone" type="tel" inputMode="tel" placeholder="079 123 4567" dir="ltr" required /></label>
        <button className="btn quiet" disabled={busy}>دوّر</button>
      </form>
    </div>
  );
}
