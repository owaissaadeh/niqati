import { requireOwner } from "@/lib/auth";
import { q } from "@/lib/db";
import type { Program } from "@/lib/program";
import { Designer } from "@/components/designer";
export default async function Page({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const me = await requireOwner();
  const [p] = await q<Program>("select * from programs where merchant_id=$1", [me.merchant_id]);
  const [used] = await q("select 1 from events where merchant_id=$1 limit 1", [me.merchant_id]);
  return <Designer shop={me.merchant} program={p} locked={!!used} fresh={!!(await searchParams).new} />;
}
