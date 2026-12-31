import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";

const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw.normalize("NFKC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(pw, salt)).toString("base64")}`;
}
const DUMMY = `${Buffer.alloc(16).toString("base64")}.${Buffer.alloc(32).toString("base64")}`;
/** لو المستخدم مش موجود بنحسب بصمة وهمية، حتى وقت الرد ما يكشف إذا الإيميل مسجّل. */
export async function checkPassword(pw: string, stored: string | undefined) {
  const [s, h] = (stored ?? DUMMY).split(".");
  const ok = timingSafeEqual(await derive(pw, Buffer.from(s, "base64")), Buffer.from(h, "base64"));
  return ok && stored !== undefined;
}
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
