import { Brand } from "@/components/brand";
import Link from "next/link";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";
export const metadata: Metadata = { title: "الشروط" };
export default function Page() {
  return (
    <main className="wrap doc"><Link className="brand" href="/" style={{ marginBottom: 32 }}><Brand /></Link>
      <h1>شروط الاستخدام</h1>
      <h2>الخدمة</h2><p>منصة «{brand.name}» بتعطي المحل أدوات لبطاقات الولاء. المحل هو اللي بيحدد المكافآت وبيلتزم فيها قدام زبونه.</p>
      <h2>الاشتراك</h2><p>أول {brand.trialDays} يوم مجانية. بعدها {brand.priceMonthly} دنانير بالشهر أو {brand.priceYearly} دينار بالسنة. إذا انتهى الاشتراك بتوقف الإضافة، وبضل الزباين يقدروا يستلموا مكافآتهم ويستهلكوا رصيدهم.</p>
      <h2>الرصيد المدفوع مسبقًا</h2><p>الزبون بيدفع للمحل مباشرة، والمحل ملزم بتقديم اللي اندفع ثمنه أو رده. منصة «{brand.name}» ما بتستلم ولا بتحفظ مصاري الزباين، والرصيد ما بينتقل بين المحلات وما بينسحب نقدًا.</p>
      <h2>بيانات الزباين</h2><p>المحل بيطلب أقل بيانات لازمة، وما بيراسل حدا بعروض بدون موافقته، وما بيدخل معلومات صحية أو مالية حساسة.</p>
      <h2>الاستخدام الممنوع</h2><p>تسجيل زيارات أو أختام وهمية، أو محاولة الوصول لبيانات محل ثاني، أو إرسال محتوى مضلل أو مزعج.</p>
    </main>
  );
}
