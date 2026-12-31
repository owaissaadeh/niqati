import { THEMES, type Program } from "@/lib/program";
import { num } from "@/lib/format";
import { StampIcon } from "./icons";

type P = Pick<Program, "kind" | "goal" | "reward" | "theme" | "icon" | "logo" | "unit_label">;

/** وجه البطاقة. نفس المكوّن بالموقع وبالمصمم وعند الزبون، فالتاجر بيشوف بالزبط اللي رح يوصل. */
export function LoyaltyCard({ shop, holder, balance, program: p, children }: { shop: string; holder?: string; balance: number; program: P; children?: React.ReactNode }) {
  const t = THEMES[p.theme];
  const goal = Math.max(1, p.goal || 1);
  const ready = p.kind !== "units" && balance >= goal;
  const left = goal - balance;
  const status = p.kind === "units" ? (balance > 0 ? "بتنخصم وحدة كل مرة" : "الرصيد خالص") : ready ? "مكافأتك جاهزة" : p.kind === "stamps" ? (left === 1 ? "باقي ختم واحد" : left === 2 ? "باقي ختمين" : `باقي ${left} ${left <= 10 ? "أختام" : "ختم"}`) : `باقي ${num(left)} نقطة`;
  return (
    <div className="lcard" data-theme={p.theme} data-ready={ready} style={{ "--c-bg": t.bg, "--c-fg": t.fg, "--c-ink": t.ink } as React.CSSProperties}>
      <div className="lcard-top">
        {p.logo ? <img src={p.logo} alt="" /> : <span className="lcard-mark"><StampIcon name={p.icon} /></span>}
        <strong>{shop || "اسم محلك"}</strong>
        {holder && <span className="lcard-holder">{holder}</span>}
      </div>
      {p.kind === "stamps" ? (
        <div className="stamps" role="img" aria-label={`${Math.min(balance, goal)} من ${goal} أختام`} style={{ "--cols": goal <= 5 ? goal : Math.min(6, Math.ceil(goal / 2)) } as React.CSSProperties}>
          {Array.from({ length: Math.min(goal, 12) }, (_, i) => (
            <span key={i} className="stamp" data-on={i < balance} style={{ "--r": `${((i * 37) % 25) - 12}deg` } as React.CSSProperties}>
              {i < balance ? <StampIcon name={p.icon} /> : i + 1}
            </span>
          ))}
        </div>
      ) : (
        <div className="lcard-big">
          <b>{num(balance)}</b>
          <span>{p.kind === "points" ? `من ${num(goal)} نقطة` : `${p.unit_label} متبقية`}</span>
          <StampIcon name={p.icon} />
          {p.kind === "points" && <i className="meter"><i style={{ width: `${Math.min(100, (balance / goal) * 100)}%` }} /></i>}
        </div>
      )}
      <div className="lcard-foot">
        <span>{p.kind === "units" ? "الرصيد" : "المكافأة"}<strong>{p.kind === "units" ? p.reward : p.reward || "مكافأتك"}</strong></span>
        <span>{status}</span>
      </div>
      {children}
    </div>
  );
}
