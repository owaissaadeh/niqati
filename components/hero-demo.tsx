"use client";
import { useState } from "react";
import type { Program } from "@/lib/program";
import { LoyaltyCard } from "./loyalty-card";

type P = Pick<Program, "kind" | "goal" | "reward" | "theme" | "icon" | "logo" | "unit_label">;
const DEMOS: { tab: string; shop: string; p: P }[] = [
  { tab: "كافيه", shop: "قهوة الدوّار", p: { kind: "stamps", goal: 8, reward: "قهوة على حسابنا", theme: "night", icon: "cup", logo: null, unit_label: "" } },
  { tab: "حلاق", shop: "صالون أبو ليث", p: { kind: "stamps", goal: 6, reward: "قصة شعر مجانية", theme: "zaatar", icon: "scissors", logo: null, unit_label: "" } },
  { tab: "مخبز", shop: "فرن الحارة", p: { kind: "stamps", goal: 10, reward: "علبة معجنات", theme: "lemon", icon: "bread", logo: null, unit_label: "" } },
];
export function HeroDemo() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(5);
  const d = DEMOS[i];
  const full = n >= d.p.goal;
  return (
    <div className="demo">
      <div className="tabs" role="group" aria-label="نوع المحل">
        {DEMOS.map((x, k) => (
          <button key={x.tab} aria-pressed={k === i} onClick={() => { setI(k); setN(x.p.goal - 3); }}>{x.tab}</button>
        ))}
      </div>
      <LoyaltyCard key={i} shop={d.shop} holder="سارة" balance={n} program={d.p} />
      <button className="btn lemon" onClick={() => setN(full ? 0 : n + 1)}>{full ? "سلّم المكافأة وابدأ من جديد" : "جرّب واختم لسارة"}</button>
    </div>
  );
}
