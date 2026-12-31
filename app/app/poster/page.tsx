import QRCode from "qrcode";
import { requireOwner, origin } from "@/lib/auth";
import { q } from "@/lib/db";
import { THEMES, type Program } from "@/lib/program";
import { PrintButton } from "@/components/small";
export default async function Page() {
  const me = await requireOwner();
  const [p] = await q<Program>("select * from programs where merchant_id=$1", [me.merchant_id]);
  const url = `${await origin()}/j/${me.slug}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  const t = THEMES[p.theme];
  const line = p.kind === "stamps" ? `كل ${p.goal} أختام: ${p.reward}` : p.kind === "points" ? `${p.points_per_jod} نقاط على كل دينار، و${p.goal} نقطة بـ ${p.reward}` : `تابع رصيدك من موبايلك`;
  return (
    <>
      <div className="head no-print"><div><h1>ملصق التسجيل</h1><p className="mute">مقاس A5. اطبعه وحطه عند الكاشير. الرابط: <a className="ltr" href={url}>{url}</a></p></div><PrintButton /></div>
      <div className="poster" style={{ "--c-bg": t.bg, "--c-fg": t.fg } as React.CSSProperties}>
        <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>{p.logo && <img src={p.logo} alt="" style={{ height: 64 }} />}<strong style={{ font: "700 24px var(--head)" }}>{me.merchant}</strong></div>
        <h2>امسح وخذ بطاقتك</h2>
        <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <p><strong>{line}</strong><br />بدون تطبيق. افتح الكاميرا ووجّهها على الرمز.</p>
      </div>
    </>
  );
}
