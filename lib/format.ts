const TZ = "Asia/Amman";
const L = "ar-JO-u-nu-latn";
export const num = (n: number) => n.toLocaleString("en-US");
/** الدينار 1000 فلس. */
export const jod = (fils: number) => (fils / 1000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
export const day = (d: Date | string) => new Date(d).toLocaleDateString(L, { timeZone: TZ, day: "numeric", month: "long" });
export const dateTime = (d: Date | string) =>
  new Date(d).toLocaleString(L, { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export function ago(d: Date | string | null): string {
  if (!d) return "ما زار بعد";
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days < 1) return "آخر 24 ساعة";
  if (days === 1) return "قبل يوم";
  if (days === 2) return "قبل يومين";
  return days <= 10 ? `قبل ${days} أيام` : `قبل ${days} يوم`;
}
/** "3.5" أو "٣٫٥" دينار إلى فلس، أو null إذا القيمة غلط. */
export function parseJod(s: string): number | null {
  const t = s.trim().replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[٫,]/g, ".");
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(t)) return null;
  const fils = Math.round(Number(t) * 1000);
  return fils > 0 ? fils : null;
}
