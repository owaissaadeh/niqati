import path from "node:path";
import sharp from "sharp";
import { THEMES, type Icon, type Program } from "../program";

/** صور المحافظ: بدون نصوص، لأن الخطوط العربية مش مضمونة على الخادم. */
const FILE: Record<Icon, string> = { cup: "cup", fork: "burger", bread: "croissant", scissors: "pole", drop: "drop", bag: "bag", star: "star" };
const stampFile = (i: Icon) => path.join(process.cwd(), "public", "3d", "s", `${FILE[i]}.webp`);
type P = Pick<Program, "kind" | "goal" | "theme" | "icon" | "logo">;
const layer = (w: number, h: number, body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

/** شريط الأختام، أو الأيقونة مع شريط التقدم بالنقاط والرصيد. الترتيب من اليمين. */
export async function strip(p: P, balance: number, w: number, h: number): Promise<Buffer> {
  const t = THEMES[p.theme];
  const goal = Math.max(1, p.goal);
  const on: { x: number; y: number }[] = [];
  let svg = "";
  let size: number;
  if (p.kind === "stamps") {
    const n = Math.min(goal, 12);
    const cols = n <= 5 ? n : Math.ceil(n / 2);
    const rows = Math.ceil(n / cols);
    const cell = Math.min((w * 0.92) / cols, (h * 0.92) / rows);
    size = Math.round(cell * 0.84);
    for (let i = 0; i < n; i++) {
      const x = w / 2 + ((cols - 1) / 2 - (i % cols)) * cell;
      const y = h / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * cell;
      svg += `<circle cx="${x}" cy="${y}" r="${size / 2}" fill="${t.fg}" fill-opacity="${i < balance ? 0.2 : 0.1}" stroke="${t.fg}" stroke-opacity=".45" stroke-width="${Math.max(1, w / 400)}"/>`;
      if (i < balance) on.push({ x, y });
    }
  } else {
    size = Math.round(h * 0.7);
    on.push({ x: w - h * 0.55, y: h / 2 });
    if (p.kind === "points") {
      const max = w - h * 1.35;
      const len = Math.max(0, Math.min(1, balance / goal)) * max;
      const [y, bar] = [h * 0.44, h * 0.12];
      svg += `<rect x="${h * 0.25}" y="${y}" width="${max}" height="${bar}" rx="${bar / 2}" fill="${t.fg}" fill-opacity=".2"/>`;
      if (len) svg += `<rect x="${h * 0.25 + max - Math.max(bar, len)}" y="${y}" width="${Math.max(bar, len)}" height="${bar}" rx="${bar / 2}" fill="${t.ink}"/>`;
    }
  }
  const s = Math.round(size * (p.kind === "stamps" ? 0.8 : 1));
  const icon = on.length ? await sharp(stampFile(p.icon)).resize(s, s, { fit: "contain", background: "#0000" }).png().toBuffer() : null;
  return sharp({ create: { width: w, height: h, channels: 3, background: t.bg } })
    .composite([{ input: layer(w, h, svg) }, ...on.map((c) => ({ input: icon!, left: Math.round(c.x - s / 2), top: Math.round(c.y - s / 2) }))])
    .png()
    .toBuffer();
}

/** شعار المحل، أو أيقونته على لون بطاقته. */
export async function mark(p: P, size: number): Promise<Buffer> {
  const bg = THEMES[p.theme].bg;
  const base = sharp({ create: { width: size, height: size, channels: 3, background: bg } });
  const inner = Math.round(size * (p.logo ? 1 : 0.7));
  const at = Math.round((size - inner) / 2);
  const fallback = () => sharp(stampFile(p.icon)).resize(Math.round(size * 0.7), Math.round(size * 0.7), { fit: "contain", background: "#0000" }).png().toBuffer();
  if (p.logo) {
    try {
      const input = await sharp(Buffer.from(p.logo.split(",")[1], "base64"), { limitInputPixels: 16_000_000 }).resize(inner, inner, { fit: "contain", background: "#0000" }).png().toBuffer();
      return await base.composite([{ input }]).png().toBuffer();
    } catch {
      // شعار تالف: بنرجع للأيقونة بدل ما تفشل البطاقة كلها.
    }
  }
  const o = p.logo ? Math.round(size * 0.15) : at;
  return sharp({ create: { width: size, height: size, channels: 3, background: bg } }).composite([{ input: await fallback(), left: o, top: o }]).png().toBuffer();
}
