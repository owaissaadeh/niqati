import { num } from "./format";

export type Kind = "stamps" | "points" | "units";

/** ألوان جاهزة ومتأكدين إن النص عليها مقروء، بدل ما التاجر يختار لون يخرّب بطاقته. */
export const THEMES = {
  shemagh: { label: "شماغ", bg: "#B32024", fg: "#FFF6EC", ink: "#FFD9A8" },
  khaish: { label: "خيش", bg: "#DDB47F", fg: "#2A1A0C", ink: "#7D1517" },
  sumac: { label: "سمّاق", bg: "#8F1D3F", fg: "#FFF4F1", ink: "#FFC9B8" },
  zaatar: { label: "زعتر", bg: "#20472F", fg: "#F3F8EC", ink: "#C8E07A" },
  night: { label: "ليل عمّان", bg: "#1B2447", fg: "#F2F4FF", ink: "#F5C451" },
  coffee: { label: "بن محمّص", bg: "#3A231A", fg: "#FFF3E6", ink: "#F2A65A" },
  petra: { label: "وردي البترا", bg: "#F3B7A2", fg: "#3B120E", ink: "#8F1D3F" },
  aqaba: { label: "بحر العقبة", bg: "#0C5A66", fg: "#EEFBFA", ink: "#7FE3D0" },
  lemon: { label: "ليمون", bg: "#F6D64A", fg: "#2A2305", ink: "#20472F" },
  ink: { label: "أسود", bg: "#17181A", fg: "#F7F7F5", ink: "#FFFFFF" },
} as const;
export type Theme = keyof typeof THEMES;

export const SECTORS = {
  cafe: { label: "كافيه", icon: "cup", kind: "stamps", goal: 8, reward: "قهوة على حسابنا" },
  restaurant: { label: "مطعم", icon: "fork", kind: "points", goal: 300, reward: "وجبة مجانية" },
  bakery: { label: "مخبز أو حلويات", icon: "bread", kind: "stamps", goal: 10, reward: "علبة معجنات مجانية" },
  barber: { label: "صالون أو حلاق", icon: "scissors", kind: "stamps", goal: 6, reward: "قصة شعر مجانية" },
  carwash: { label: "غسيل سيارات", icon: "drop", kind: "units", goal: 10, reward: "غسلة" },
  shop: { label: "محل أو متجر", icon: "bag", kind: "points", goal: 500, reward: "خصم 5 دنانير" },
  other: { label: "إشي ثاني", icon: "star", kind: "stamps", goal: 8, reward: "هدية من المحل" },
} as const satisfies Record<string, { label: string; icon: string; kind: Kind; goal: number; reward: string }>;
export type Sector = keyof typeof SECTORS;

export const ICONS = ["cup", "fork", "bread", "scissors", "drop", "bag", "star"] as const;
export type Icon = (typeof ICONS)[number];

export const KINDS: Record<Kind, { label: string; hint: string }> = {
  stamps: { label: "أختام", hint: "ختم على كل زيارة، ومكافأة لما يكتمل العدد." },
  points: { label: "نقاط", hint: "نقاط حسب قيمة الفاتورة. أنسب لما تختلف الفواتير كثير." },
  units: { label: "رصيد مدفوع مسبقًا", hint: "الزبون بيشتري باقة (مثل 10 غسلات) وبتنخصم وحدة كل مرة." },
};

type Face = Pick<Program, "kind" | "goal" | "unit_label">;
/** وضع البطاقة بجملة. نفسها بالموقع وبالمحافظ. */
export function statusText(p: Face, balance: number): string {
  if (p.kind === "units") return balance > 0 ? "بتنخصم وحدة كل مرة" : "الرصيد خالص";
  const left = Math.max(1, p.goal || 1) - balance;
  if (left <= 0) return "مكافأتك جاهزة";
  if (p.kind === "points") return `باقي ${num(left)} نقطة`;
  return left === 1 ? "باقي ختم واحد" : left === 2 ? "باقي ختمين" : `باقي ${left} ${left <= 10 ? "أختام" : "ختم"}`;
}
export const balanceLabel = (p: Face) => (p.kind === "stamps" ? "الأختام" : p.kind === "points" ? "النقاط" : p.unit_label);

export interface Program {
  merchant_id: string;
  kind: Kind;
  goal: number;
  points_per_jod: number;
  reward: string;
  unit_label: string;
  terms: string;
  theme: Theme;
  icon: Icon;
  logo: string | null;
  cooldown_min: number;
  winback_on: boolean;
  winback_days: number;
  winback_msg: string;
  birthday_on: boolean;
  birthday_msg: string;
}
