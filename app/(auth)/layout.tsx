import Link from "next/link";
import { brand } from "@/lib/brand";
export default function L({ children }: { children: React.ReactNode }) {
  return (
    <div className="gate">
      <aside><Link className="brand" href="/">{brand.name}</Link><h2>أول ختم بتقدر تعطيه اليوم</h2><p>اسم محلك، لونك، ومكافأتك. وبطلعلك ملصق تحطه على الكاونتر.</p></aside>
      <main>{children}</main>
    </div>
  );
}
