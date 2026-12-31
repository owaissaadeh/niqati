import { headers } from "next/headers";
import { appleOn } from "@/lib/wallet/apple";
import { googleOn } from "@/lib/wallet/google";

/** كل موبايل بيشوف محفظته هو. روابط عادية لأنها بتفتح تطبيق المحفظة أو بتنزّل ملف. */
export async function WalletButtons({ token, failed }: { token: string; failed: boolean }) {
  const ua = (await headers()).get("user-agent") ?? "";
  const ios = /iPhone|iPad|Macintosh/.test(ua);
  const apple = appleOn() && !/Android/.test(ua);
  const google = googleOn() && !(ios && apple);
  if (!apple && !google) return null;
  return (
    <div className="wallets">
      {failed && <p className="msg bad" role="alert">ما قدرنا نضيفها للمحفظة هلأ. بطاقتك شغالة من هون عادي، وجرّب بعد شوي.</p>}
      {apple && <a className="btn wallet" href={`/c/${token}/apple`}><span>أضفها إلى <bdi>Apple Wallet</bdi></span></a>}
      {google && <a className="gwallet" href={`/c/${token}/google`}><img src="/brand/google-wallet-ar.svg" alt="أضفها إلى محفظة جوجل" height={50} /></a>}
    </div>
  );
}
