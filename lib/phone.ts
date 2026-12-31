/** أرقام الموبايل الأردنية: 077 / 078 / 079. بنخزنها دايمًا بصيغة 9627XXXXXXXX. */
export function normalizePhone(input: string): string | null {
  let d = input
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("962")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^7[789]\d{7}$/.test(d) ? "962" + d : null;
}
export const displayPhone = (p: string) => p.replace(/^962(7\d)(\d{3})(\d{4})$/, "0$1 $2 $3");
