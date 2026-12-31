import Link from "next/link";
import { brand } from "@/lib/brand";
import { HeroDemo } from "@/components/hero-demo";
import { LoyaltyCard } from "@/components/loyalty-card";

const FAQ = [
  ["لازم زبوني ينزّل تطبيق؟", "لا. بمسح رمز محلك بكاميرا الموبايل، بكتب اسمه ورقمه، وبتفتح بطاقته بالمتصفح. وبقدر يضيفها على الشاشة الرئيسية."],
  ["شو بحتاج عند الكاشير؟", "موبايل أو تابلت فيه كاميرا وإنترنت. بتمسح رمز الزبون أو بتكتب رقمه، وبتختم. كاشيرك الحالي بضل زي ما هو."],
  ["زبوني نسي موبايله أو غيّره؟", "بطاقته مربوطة برقمه. بتدوّر عليها بالرقم وبتختمله، وإذا غيّر موبايله بتعرضله رمزها يمسحه ويفتحها."],
  ["كيف بوصل الإشعار للزبون؟", "الزبون بيختار يفعّل الإشعارات من بطاقته. على أندرويد بتشتغل من المتصفح مباشرة، وعلى الآيفون لازم يضيف البطاقة على الشاشة الرئيسية أول. واللي ما فعّلها بشوف عرضك لما يفتح بطاقته، وبتقدر تراسله واتساب من صفحته."],
  ["الموظف ممكن يختم لصحابه؟", "كل ختم مسجّل باسم الموظف ووقته، وفي مهلة بين الختم والثاني بتحددها إنت. والموظف ما بشوف غير الماسح."],
  ["بتمر مصاري من عندكم؟", "لا. زبونك بيدفعلك إنت، كاش أو كليك أو بطاقة. إحنا بس بنتابع الأختام والنقاط والرصيد."],
];

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">روح للمحتوى</a>
      <div className="site-top">
        <header className="wrap site-nav">
          <Link href="/" className="brand">{brand.name}</Link>
          <nav aria-label="الرئيسية"><a href="#how">كيف بشتغل</a><a href="#kinds">أنواع البطاقات</a><a href="#price">السعر</a><a href="#faq">أسئلة</a></nav>
          <div className="end"><Link className="login" href="/login">دخول</Link><Link className="btn lemon sm" href="/signup">جرّب مجانًا</Link></div>
        </header>
        <div className="wrap hero">
          <div>
            <h1>خلّي زبونك يرجعلك</h1>
            <p>بطاقة ولاء باسم محلك على موبايل زبونك. بمسحة بفتحها، وبمسحة بتختمله.</p>
            <div className="row"><Link className="btn lemon" href="/signup">اعمل بطاقة محلك</Link><span className="small">{brand.trialDays} يوم مجانًا، بدون بطاقة بنكية</span></div>
          </div>
          <HeroDemo />
        </div>
      </div>

      <main id="main">
        <section className="sec wrap" id="how">
          <h2>شو بصير عند الكاشير</h2>
          <ol className="steps">
            <li><b>الزبون بمسح رمز محلك</b><p className="mute">الرمز مطبوع عندك على الكاونتر. بكتب اسمه ورقمه وبتطلعله بطاقته.</p></li>
            <li><b>الموظف بمسح بطاقته</b><p className="mute">من أي موبايل. الختم أو النقاط بتنزل على بطاقة الزبون بلحظتها.</p></li>
            <li><b>بتكتمل وبستلم مكافأته</b><p className="mute">إنت بتقرر شو المكافأة وكم ختم بدها، والاستلام بتسجّل باسم الموظف.</p></li>
          </ol>
        </section>

        <section className="sec kinds" id="kinds">
          <div className="wrap">
            <h2>مش كل محل بناسبه ختم</h2>
            <p className="lead">فنجان القهوة سعره ثابت، بس فاتورة المطعم بتختلف كل مرة. اختار الطريقة اللي بتشبه بيعك.</p>
            <div className="kind-grid">
              <div><LoyaltyCard shop="قهوة الدوّار" balance={5} program={{ kind: "stamps", goal: 8, reward: "قهوة على حسابنا", theme: "coffee", icon: "cup", logo: null, unit_label: "" }} /><h3>أختام</h3><p>ختم على كل زيارة. للكافيهات والحلاقين والمخابز.</p></div>
              <div><LoyaltyCard shop="مطعم السفرة" balance={220} program={{ kind: "points", goal: 300, reward: "وجبة مجانية", theme: "petra", icon: "fork", logo: null, unit_label: "" }} /><h3>نقاط على قيمة الفاتورة</h3><p>كل دينار بنقاط، فاللي بيصرف أكثر بيوصل أسرع. للمطاعم والمحلات.</p></div>
              <div><LoyaltyCard shop="مغسلة اللمعة" balance={7} program={{ kind: "units", goal: 10, reward: "باقة 10 غسلات", theme: "aqaba", icon: "drop", logo: null, unit_label: "غسلة" }} /><h3>رصيد مدفوع مسبقًا</h3><p>زبونك بيشتري باقة وبتنخصم وحدة كل زيارة. للمغاسل والجلسات والمياه.</p></div>
            </div>
          </div>
        </section>

        <section className="sec wrap why">
          <div><div className="fig num">76%</div><p className="mute">من الموبايلات في الأردن أندرويد. <a href="https://gs.statcounter.com/os-market-share/mobile/jordan" rel="noopener">StatCounter، آب 2026</a></p></div>
          <div>
            <h2>معمولة لموبايلات الأردن، مش بس للآيفون</h2>
            <ul>
              <li><b>بتفتح على أي موبايل فيه متصفح</b>ما بتحتاج محفظة ولا حساب جوجل ولا مساحة لتطبيق.</li>
              <li><b>إشعارات بدون تكلفة رسائل</b>الزبون بفعّلها من بطاقته، وما بتدفع عن كل رسالة.</li>
              <li><b>بالدينار وبتوقيت عمّان</b>النقاط بتنحسب بالقرش، والتقارير على يومك إنت.</li>
            </ul>
          </div>
        </section>

        <section className="wrap" style={{ paddingBottom: 88 }}>
          <h2 style={{ fontSize: 30 }}>شو الفرق عن الكرت الورقي؟</h2>
          <div className="tbl" tabIndex={0} role="region" aria-label="مقارنة">
            <table>
              <thead><tr><th scope="col">السؤال</th><th scope="col" className="us">{brand.name}</th><th scope="col">كرت ورقي</th><th scope="col">تطبيق خاص لمحلك</th></tr></thead>
              <tbody>
                <tr><th scope="row">بضيع؟</th><td className="us">لا، مربوط برقم الزبون</td><td>آه، وببلّش من الصفر</td><td>لا</td></tr>
                <tr><th scope="row">الزبون بنزّل إشي؟</th><td className="us">لا</td><td>لا</td><td>آه</td></tr>
                <tr><th scope="row">بتعرف مين غاب عنك؟</th><td className="us">آه، وبتبعثله عرض</td><td>لا</td><td>آه</td></tr>
                <tr><th scope="row">بشتغل بدون إنترنت؟</th><td className="us">لا، بده إنترنت عند الختم</td><td>آه</td><td>حسب التطبيق</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="sec price" id="price">
          <div className="wrap price-in">
            <div>
              <h2>سعر واحد وفيه كل إشي</h2>
              <p style={{ marginBlock: 24 }}><span className="big num">{brand.priceMonthly}</span> دنانير بالشهر</p>
              <p>أو <b className="num">{brand.priceYearly}</b> دينار بالسنة، يعني شهرين علينا.</p>
              <p style={{ marginTop: 26 }}><Link className="btn lemon" href="/signup">ابدأ {brand.trialDays} يوم مجانًا</Link></p>
            </div>
            <ul><li>زباين وأختام بدون حد</li><li>موظفين بدون حد، كل واحد بحسابه</li><li>عروض للغايبين ورسائل عيد ميلاد تلقائية</li><li>تقرير الزيارات وأهدأ ساعاتك</li><li>ملصق جاهز للطباعة بألوان محلك</li><li>بيانات زباينك إلك، وبتنزّلها ملف وقت ما بدك</li></ul>
          </div>
        </section>

        <section className="sec wrap" id="faq">
          <h2>أسئلة بنسمعها كثير</h2>
          <div className="faq">{FAQ.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>)}</div>
        </section>
      </main>
      <footer className="wrap foot small">
        <Link href="/" className="brand">{brand.name}</Link>
        <Link href="/login">دخول أصحاب المحلات</Link><Link href="/privacy">الخصوصية</Link><Link href="/terms">الشروط</Link>
        {brand.whatsapp && <a href={`https://wa.me/${brand.whatsapp}`}>واتساب</a>}
      </footer>
    </>
  );
}
