import { SackDrop } from "@/components/sack";
import { Brand } from "@/components/brand";
import Link from "next/link";
export default function L({ children }: { children: React.ReactNode }) {
  return (
    <div className="gate">
      <aside><Link className="brand" href="/"><Brand /></Link><div className="bag"><SackDrop loop /></div><div><h2>أول ختم بتقدر تعطيه اليوم</h2><p>اسم محلك، لونك، ومكافأتك. وبطلعلك ملصق تحطه على الكاونتر.</p></div></aside>
      <main>{children}</main>
    </div>
  );
}
