import Link from "next/link";
export default function NF() {
  return <main className="empty" style={{ minHeight: "80dvh", alignContent: "center" }}><h1>ما لقينا هالصفحة</h1><p className="mute">ممكن الرابط ناقص أو البطاقة انحذفت.</p><Link className="btn" href="/">الرئيسية</Link></main>;
}
