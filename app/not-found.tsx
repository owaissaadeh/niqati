import Link from "next/link";
export default function NF() {
  return <main className="empty" style={{ minHeight: "80dvh", alignContent: "center" }}><img src="/brand/sack.webp" width={900} height={1040} alt="" /><h1>ما لقينا هالصفحة</h1><p className="mute">ممكن الرابط ناقص أو البطاقة انحذفت.</p><Link className="btn" href="/">الرئيسية</Link></main>;
}
