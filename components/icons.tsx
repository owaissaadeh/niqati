import type { Icon } from "@/lib/program";

/** المجسمات مرندرة من scripts/3d/render.py */
const SOLID: Record<Icon, string> = { cup: "cup", fork: "burger", bread: "croissant", scissors: "pole", drop: "drop", bag: "bag", star: "star" };
export const StampIcon = ({ name }: { name: Icon }) => <img src={`/3d/s/${SOLID[name]}.webp`} width={176} height={176} alt="" decoding="async" />;
export const bigIcon = (name: Icon) => `/3d/${SOLID[name]}.webp`;
export const Arrow = () => <svg className="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>;
const UI = {
  home: "M4 11 12 4l8 7v9h-5.500v-5h-5v5H4z",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16",
  people: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.500 2.900-6 6.500-6s6.500 2.500 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.100.8 3.500 2.800 3.500 5.500",
  card: "M3 6.500h18v11H3zM3 10.500h18M7 14.500h4",
  send: "M20 4 3.500 10.500l6.500 3 3 6.500zM10 13.500 20 4",
  print: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
  more: "M4 7h16M4 12h16M4 17h16",
} as const;
export function UiIcon({ name }: { name: keyof typeof UI }) {
  return (
    <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={UI[name]} />
    </svg>
  );
}
