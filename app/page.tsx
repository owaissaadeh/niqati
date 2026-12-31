import { Brand } from "@/components/brand";
import QRCode from "qrcode";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { Arrow } from "@/components/icons";
import { SackDrop } from "@/components/sack";
import { SiteNav } from "@/components/site/nav";
import { Hero, Try } from "@/components/site/hero";
import { Flow } from "@/components/site/flow";
import { Guests, Kinds, Price, Quiet, Quiz, Studio } from "@/components/site/play";

const FAQ = [
  ["لازم زبوني ينزّل تطبيق؟", "لا. بمسح رمز محلك بكاميرا الموبايل، بكتب اسمه ورقمه، وبتفتح بطاقته بالمتصفح. وبقدر يضيفها على الشاشة الرئيسية."],
  ["شو بحتاج عند الكاشير؟", "موبايل أو تابلت فيه كاميرا وإنترنت. بتمسح رمز الزبون أو بتكتب رقمه، وبتختم. كاشيرك الحالي بضل زي ما هو."],
  ["زبوني نسي موبايله أو غيّره؟", "بطاقته مربوطة برقمه. بتدوّر عليها بالرقم وبتختمله، وإذا غيّر موبايله بتعرضله رمزها يمسحه ويفتحها."],
  ["كيف بوصل الإشعار للزبون؟", "الزبون بيختار يفعّل الإشعارات من بطاقته. على أندرويد بتشتغل من المتصفح مباشرة، وعلى الآيفون لازم يضيف البطاقة على الشاشة الرئيسية أول. واللي ما فعّلها بشوف عرضك لما يفتح بطاقته، وبتقدر تراسله واتساب من صفحته."],
  ["الموظف ممكن يختم لصحابه؟", "كل ختم مسجّل باسم الموظف ووقته، وفي مهلة بين الختم والثاني بتحددها إنت. والموظف ما بشوف غير الماسح."],
  ["بتمر مصاري من عندكم؟", "لا. زبونك بيدفعلك إنت، كاش أو كليك أو بطاقة. إحنا بس بنتابع الأختام والنقاط والرصيد."],
];
/** مسار واحد بدل صورة، فالرمز حاد على أي شاشة وحجمه صغير. */
function qrSvg(text: string) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#1a1d1a" d="${d}"/></svg>`;
}
const Blob = ({ c, ...s }: { c: string } & React.CSSProperties) => <i style={{ "--a": c, ...s } as React.CSSProperties} />;

export default function Home() {
  return (
    <div className="site">
      <a className="skip" href="#main">روح للمحتوى</a>
      <div className="aura" aria-hidden="true">
        <Blob c="#f3dfba" top={-420} left={-320} /><Blob c="#f7d6c8" top={-380} right={-300} /><Blob c="#f1e0c0" top={1300} left={-420} /><Blob c="#f7dacd" top={2500} right={-420} /><Blob c="#e3e8d0" top={3800} left={-400} /><Blob c="#f3e2c2" top={5100} right={-400} /><Blob c="#f7d9cb" top={6400} left={-420} />
      </div>
      <SiteNav />
      <main id="main">
        <Hero />
        <Flow qr={qrSvg(brand.nameEn)} />
        <Try />
        <Kinds />
        <Guests />
        <Quiet />
        <Studio />
        <section className="sec wrap" id="why">
          <header className="rv"><h2>معمولة <em>لمحلات الأردن</em></h2></header>
          <div className="bento">
            <div className="pan w rv" style={{ background: "var(--mint)" }}><span className="huge num">76%</span><h3>من موبايلات الأردن أندرويد</h3><p>فبطاقتنا بتفتح على أي موبايل فيه متصفح، مش بس الآيفون. <a href="https://gs.statcounter.com/os-market-share/mobile/jordan" rel="noopener">StatCounter، آب 2026</a></p></div>
            <div className="pan w rv" style={{ background: "var(--sun)" }}><img src="/3d/coin.webp" alt="" loading="lazy" /><h3>بالدينار، وبتوقيت عمّان</h3><p>النقاط بتنحسب على الفلس، والتقارير على يومك إنت.</p></div>
            <div className="pan rv" style={{ background: "var(--sky)" }}><img src="/3d/bell.webp" alt="" loading="lazy" /><h3>إشعارات ببلاش</h3><p>ما بتدفع عن كل رسالة. الزبون بفعّلها من بطاقته.</p></div>
            <div className="pan rv" style={{ background: "var(--peach)" }}><img src="/3d/stamp.webp" alt="" loading="lazy" /><h3>كل ختم باسم صاحبه</h3><p>بتعرف مين ختم ومتى، وبتتراجع عن الغلط.</p></div>
            <div className="pan rv" style={{ background: "var(--lilac)" }}><img src="/3d/bag.webp" alt="" loading="lazy" /><h3>بيانات زباينك إلك</h3><p>بتنزّلها ملف وقت ما بدك، والزبون بيقدر يحذف بطاقته.</p></div>
          </div>
        </section>
        <Quiz />
        <Price />
        <section className="sec wrap" id="faq">
          <header className="rv"><h2>أسئلة <em>بنسمعها كثير</em></h2></header>
          <div className="faq">{FAQ.map(([a, b]) => <details key={a} name="faq"><summary>{a}</summary><p>{b}</p></details>)}</div>
        </section>
        <section className="wrap"><div className="cta">
          {([["cup", 9, { insetInlineStart: "7%", top: "12%" }], ["star", 8, { insetInlineEnd: "10%", top: "10%" }], ["gift", 13, { insetInlineEnd: "4%", bottom: "8%" }], ["croissant", 11, { insetInlineStart: "4%", bottom: "10%" }]] as [string, number, React.CSSProperties][]).map(([k, w, pos], i) => <span key={k} className="obj" style={{ "--w": `max(84px, ${w}vw)`, "--t": `${6 + i}s`, ...pos } as React.CSSProperties}><img src={`/3d/${k}.webp`} alt="" loading="lazy" /></span>)}
          <div className="bag"><SackDrop loop /></div>
          <h2>غلّتك بترجعلك</h2><p>اسم محلك، لونك، ومكافأتك. وبطلعلك ملصق تحطه على الكاونتر.</p>
          <Link className="btn white" href="/signup">اعمل بطاقة محلك <Arrow /></Link>
        </div></section>
      </main>
      <div className="strip" style={{ marginTop: 56 }} aria-hidden="true" />
      <footer className="wrap foot small">
        <Link href="/" className="brand"><Brand /></Link>
        <Link href="/login">دخول أصحاب المحلات</Link><Link href="/privacy">الخصوصية</Link><Link href="/terms">الشروط</Link>
        {brand.whatsapp && <a href={`https://wa.me/${brand.whatsapp}`}>واتساب</a>}
      </footer>
    </div>
  );
}
