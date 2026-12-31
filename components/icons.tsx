import type { Icon } from "@/lib/program";

const P: Record<Icon, React.ReactNode> = {
  cup: <><path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" /><path d="M16 10.5h1.5a2 2 0 0 1 0 4.5H16M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" /></>,
  fork: <path d="M7 3v5a2.5 2.5 0 0 0 5 0V3M9.500 3v18M17 21v-7h-2.500V8c0-3 1-5 2.500-5z" />,
  bread: <><path d="M12 5c5 0 8.500 2.500 8.500 5.500 0 1.500-.8 2.300-1.800 2.700V18a1 1 0 0 1-1 1H6.300a1 1 0 0 1-1-1v-4.800c-1-.4-1.800-1.200-1.800-2.700C3.500 7.500 7 5 12 5z" /><path d="m9 9-1.500 3M13 9l-1.500 3M17 9l-1.500 3" /></>,
  scissors: <><circle cx="6.500" cy="6.500" r="2.500" /><circle cx="6.500" cy="17.500" r="2.500" /><path d="M8.700 7.800 20 17M8.700 16.200 20 7" /></>,
  drop: <path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3zM9 14.500a3 3 0 0 0 3 3" />,
  bag: <path d="M5.500 8h13l1 12h-15zM9 10.500V7a3 3 0 0 1 6 0v3.500" />,
  star: <path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z" />,
};
export function StampIcon({ name }: { name: Icon }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}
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
