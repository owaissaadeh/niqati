import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import type { Program } from "@/lib/program";
import { Scanner } from "@/components/scanner";
export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireUser();
  const [p] = await q<Program>("select kind, goal, reward, unit_label, points_per_jod from programs where merchant_id=$1", [me.merchant_id]);
  return <Scanner program={{ kind: p.kind, goal: p.goal, reward: p.reward, unit_label: p.unit_label }} owner={me.role === "owner"} initial={(await searchParams).c} />;
}
