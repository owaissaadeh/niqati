/**
 * هوية غلّتك مرسومة بالكود: الكيس (مسكّر للشعار، ومفتوح بطبقتين للحركة)، الأزرار، النقش، والأيقونات.
 *   node scripts/brand/build.mjs      بده Playwright لتحويل الرسم لصور
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "../.."), out = path.join(root, "public/brand");
mkdirSync(out, { recursive: true });

const RED = "#C02626", RED_D = "#7d1a1c", OLIVE = "#2B4228", OLIVE_D = "#182817", SAND = "#D4A373", IVORY = "#F7F5EE", LINE = "#5a3b25";
const R = (n) => Math.round(n * 10) / 10;
const star = (cx, cy, r, k = 0.45, n = 5, rot = -90) => Array.from({ length: n * 2 }, (_, i) => { const a = ((rot + (i * 180) / n) * Math.PI) / 180, q = i % 2 ? r * k : r; return `${R(cx + q * Math.cos(a))},${R(cy + q * Math.sin(a))}`; }).join(" ");
const spark = (x, y, r, fill, stroke) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.82} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.82} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>`;

/** زر مدوّر: أحمر بنجمة رباعية أو زيتوني بنجمة خماسية. */
const button = (kind, x, y, r, tilt = 0, sq = 1) => {
  const [c, d, hi] = kind === "red" ? [RED, RED_D, "#df5650"] : [OLIVE, OLIVE_D, "#4f6d49"];
  const mark = kind === "red"
    ? `<path d="M0 ${-r * 0.42}Q${r * 0.1} ${-r * 0.1} ${r * 0.42} 0Q${r * 0.1} ${r * 0.1} 0 ${r * 0.42}Q${-r * 0.1} ${r * 0.1} ${-r * 0.42} 0Q${-r * 0.1} ${-r * 0.1} 0 ${-r * 0.42}Z" fill="#f7ddc6" stroke="#f7ddc6" stroke-width="${r * 0.08}" stroke-linejoin="round"/>`
    : `<polygon points="${star(0, 0, r * 0.52)}" fill="${IVORY}" stroke="${IVORY}" stroke-width="${r * 0.06}" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(1 ${sq})"><circle cy="${r * 0.17}" r="${r}" fill="${d}" stroke="${d}" stroke-width="${r * 0.08}"/><circle r="${r * 0.98}" fill="${c}"/><circle r="${r * 0.8}" fill="none" stroke="${kind === "red" ? hi : IVORY}" stroke-width="${r * 0.07}"/><path d="M${-r * 0.8} ${-r * 0.42}A${r * 0.9} ${r * 0.9} 0 0 1 ${r * 0.1} ${-r * 0.9}" fill="none" stroke="${hi}" stroke-width="${r * 0.07}" stroke-linecap="round"/>${mark}</g>`;
};

const BODY = "M345 340C262 405 212 476 188 580C168 690 158 800 142 886C131 926 98 958 108 992C120 1034 184 1026 238 1014C314 1036 402 1048 486 1048C580 1048 662 1036 736 1010C792 1028 852 1030 860 990C864 954 836 928 829 884C816 790 809 690 786 580C763 478 712 408 626 340Z";
const defs = `<defs>
<pattern id="w" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 2.200H9M0 6.700H9" stroke="#7d5730" stroke-width="1.500" opacity=".3"/><path d="M2.200 0V9M6.700 0V9" stroke="#fff3d8" stroke-width="1.500" opacity=".36"/><path d="M4.500 0V9" stroke="#7d5730" stroke-width="1" opacity=".22"/></pattern>
<radialGradient id="b" cx=".46" cy=".42" r=".66"><stop offset="0" stop-color="#f0dcb4"/><stop offset=".55" stop-color="#dfbd8a"/><stop offset="1" stop-color="#b98a56"/></radialGradient>
<linearGradient id="n" x1="0" x2="1"><stop offset="0" stop-color="#b98a56"/><stop offset=".3" stop-color="#e2c391"/><stop offset=".55" stop-color="#efdab0"/><stop offset="1" stop-color="#b98a56"/></linearGradient>
<linearGradient id="in" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a6138"/><stop offset="1" stop-color="#2b1a0f"/></linearGradient>
<pattern id="rp" width="26" height="40" patternUnits="userSpaceOnUse" patternTransform="skewX(-28)"><rect width="26" height="40" fill="#e39c8d"/><rect width="11" height="40" fill="${RED}"/><rect x="17" width="4" height="40" fill="#f6cdbf"/></pattern>
<filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<clipPath id="c"><path d="${BODY}"/></clipPath></defs>`;

/** شريط الشماغ على زاوية الكيس. */
const band = () => {
  let g = `<rect x="-60" y="0" width="720" height="128" fill="#e0908a" opacity=".42"/>`;
  for (let x = -60; x < 640; x += 22) { g += `<path d="M${x} -2l7 -13l7 13z M${x + 11} -14l6 -11l6 11z" fill="${RED}"/>`; if ((x / 22) % 2 < 1) g += `<circle cx="${x + 8}" cy="-34" r="4" fill="${RED}"/>`; }
  g += `<path d="M-60 6H660" stroke="${RED}" stroke-width="11"/><path d="M-60 20H660M-60 108H660" stroke="${RED}" stroke-width="3.500"/><path d="M-60 126H660" stroke="${RED}" stroke-width="9"/><path d="M-60 152H660" stroke="${RED}" stroke-width="21" opacity=".86"/>`;
  for (const [y, f] of [[46, 1], [82, -1]]) for (let x = -50; x < 640; x += 40) g += `<path d="M${x} ${y - 13 * f}l15 ${13 * f}M${x + 9} ${y - 17 * f}l15 ${13 * f}M${x + 22} ${y + 9 * f}l15 ${-13 * f}M${x + 31} ${y + 13 * f}l13 ${-12 * f}" stroke="#a51f22" stroke-width="7" stroke-linecap="round"/>`;
  return g;
};
const folds = (ds, o) => `<g filter="url(#s)" opacity="${o}">${ds.map((d) => `<path d="${d}" fill="#6d4524"/>`).join("")}</g>`;
const body = `<path d="${BODY}" fill="url(#b)"/><path d="${BODY}" fill="url(#w)"/>
<g clip-path="url(#c)">${folds(["M352 352Q330 400 322 452Q352 420 380 352Z", "M425 352Q408 392 398 440Q438 402 452 352Z", "M530 352Q556 400 596 452Q590 400 562 352Z", "M600 352Q640 396 676 440Q660 390 628 352Z"], 0.62)}
<g transform="translate(150 648) rotate(43)">${band()}</g><g transform="translate(822 648) scale(-1 1) rotate(43)">${band()}</g>
<path d="${BODY}" fill="none" stroke="#6d4524" stroke-width="70" opacity=".34" filter="url(#s)"/></g>
<path d="M238 1014Q262 1006 280 992M736 1010Q712 1006 692 992" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/><path d="${BODY}" fill="none" stroke="${LINE}" stroke-width="15" stroke-linejoin="round"/>`;
const tassel = (x, y, a) => { let g = ""; for (let i = 0; i < 13; i++) { const t = (i - 6) / 6, l = 92 - Math.abs(t) * 10 + (i % 3) * 8; g += `<path d="M${R(t * 11)} 8Q${R(t * 26)} ${R(l * 0.5)} ${R(t * 44)} ${R(l)}" stroke="${i % 2 ? RED : "#94191d"}" stroke-width="9" stroke-linecap="round" fill="none"/>`; } return `<g transform="translate(${x} ${y}) rotate(${a})">${g}<circle r="17" fill="#d77f74" stroke="${RED_D}" stroke-width="7"/><path d="M-10 -4Q0 6 10 -4" stroke="${RED_D}" stroke-width="4" fill="none"/></g>`; };
const cord = (d) => `<path d="${d}" fill="none" stroke="${RED_D}" stroke-width="35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e39c8d" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${RED}" stroke-width="23" stroke-dasharray="9 15"/>`;
const rope = `${cord("M632 312C720 304 775 330 818 382")}${cord("M632 330C700 352 760 410 806 474")}${tassel(824, 390, -62)}${tassel(812, 482, -34)}
${[318, 283].map((y) => `<rect x="331" y="${y}" width="308" height="37" rx="18" fill="url(#rp)" stroke="${RED_D}" stroke-width="7"/>`).join("")}`;
const coins = `${spark(503, 478, 42, "#fffdf6", "#4a4a3a")}${spark(300, 610, 34, "#f3b195", RED)}${spark(676, 642, 32, OLIVE, OLIVE)}${spark(489, 654, 42, "#fbeadb", RED)}
${button("red", 408, 554, 55, -8, 0.98)}${button("olive", 596, 568, 58, -28, 0.9)}${button("olive", 376, 714, 60, 26, 0.86)}${button("red", 590, 720, 56, -20, 0.93)}${button("olive", 488, 780, 72)}`;
const NECK = "M345 292C334 244 268 196 268 146C268 108 338 114 396 122C430 96 455 88 486 88C518 88 545 97 576 122C632 114 699 108 699 150C693 196 642 242 628 292Z";
const neckClosed = `<path d="${NECK}" fill="url(#n)"/><path d="${NECK}" fill="url(#w)"/><path d="M288 148C286 122 350 120 398 130C378 158 312 172 288 148Z M680 148C684 122 622 120 574 130C594 158 658 172 680 148Z" fill="url(#in)"/>
${folds(["M372 180Q398 230 400 292H444Q430 220 372 180Z", "M560 178Q536 230 520 292H556Q560 230 560 178Z", "M640 190Q600 240 586 292H620Q640 240 640 190Z"], 0.6)}<path d="M286 146C284 176 330 172 398 130C470 78 520 86 576 130C634 172 688 174 683 146" fill="none" stroke="#f0dcb4" stroke-width="9" opacity=".8"/><path d="${NECK}" fill="none" stroke="${LINE}" stroke-width="15" stroke-linejoin="round"/>`;

/** المفتوح: طبقة ورا النقاط، وطبقة قدامها. */
const BACK = "M262 148C262 96 360 70 485 70C610 70 708 96 708 148C708 200 610 226 485 226C360 226 262 200 262 148Z";
const FRONT = "M262 148C262 200 340 214 400 206C440 200 452 222 494 222C540 222 552 198 600 204C660 208 708 194 708 148C704 206 646 246 630 296H343C330 246 266 206 262 148Z";
const openBack = `<path d="${BACK}" fill="url(#in)"/><path d="M278 140C290 100 380 82 485 82C590 82 680 100 692 140" fill="none" stroke="#c79a63" stroke-width="20"/><path d="M278 140C290 100 380 82 485 82C590 82 680 100 692 140" fill="none" stroke="url(#w)" stroke-width="20"/><path d="${BACK}" fill="none" stroke="${LINE}" stroke-width="15"/>`;
const openFront = `<path d="${FRONT}" fill="url(#n)"/><path d="${FRONT}" fill="url(#w)"/>${folds(["M352 222Q392 250 398 292H440Q424 238 380 216Z", "M560 216Q532 250 524 292H560Q572 246 590 214Z"], 0.6)}<path d="M264 152C270 200 340 216 400 208C440 202 452 224 494 224C540 224 552 200 600 206C660 210 704 196 706 152" fill="none" stroke="#f3e1bb" stroke-width="11"/><path d="${FRONT}" fill="none" stroke="${LINE}" stroke-width="15" stroke-linejoin="round"/>`;

const VB = "60 40 900 1040";
const svg = (inner, vb = VB) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs}${inner}</svg>`;
const closed = neckClosed + body + rope + coins;
const SVG = { sack: svg(closed), "sack-back": svg(openBack), "sack-front": svg(openFront + body + rope), "coin-red": svg(button("red", 50, 47, 40), "0 0 100 100"), "coin-olive": svg(button("olive", 50, 47, 40), "0 0 100 100") };

/** النقش: وحدة وحدة بتتكرر بالعرض. */
const P = 428;
const zig = (dy, f = 1) => [[0, 100], [103, 6], [158, 58], [215, 6], [269, 58], [323, 6], [428, 100]].map(([x, y], i) => `${i ? "L" : "M"}${x} ${f > 0 ? y + dy : 580 - y - dy}`).join("");
const dia = (x, y, r, c) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" fill="${c}"/>`;
const motif = (x, y) => { let g = ""; for (const s of [1, -1]) { for (const [w, h] of [[24, 68], [46, 46], [70, 24]]) g += `<path d="M${x - w} ${y - s * h}H${x + w}L${x + w - 24} ${y - s * (h - 24)}H${x - w + 24}Z" fill="${RED}"/>`; } return g + dia(x, y, 50, RED) + dia(x, y, 34, IVORY) + dia(x, y, 19, RED); };
const wheat = (x) => { let g = ""; for (const s of [1, -1]) { const y0 = 290; g += `<path d="M${x} ${y0 - s * 24}V${y0 - s * 130}" stroke="${SAND}" stroke-width="4"/>`; for (let i = 0; i < 5; i++) { const y = y0 - s * (42 + i * 21); g += `<path d="M${x - 3} ${y}L${x - 24} ${y - s * 16}V${y - s * 31}L${x - 3} ${y - s * 14}Z M${x + 3} ${y}L${x + 24} ${y - s * 16}V${y - s * 31}L${x + 3} ${y - s * 14}Z" fill="${SAND}"/>`; } g += `<path d="M${x} ${y0 - s * 156}l8 ${s * 18}l-8 ${s * 14}l-8 ${-s * 14}z" fill="${SAND}"/>`; } return g + dia(x, 290, 10, SAND); };
const four = (x, y, c) => dia(x, y - 17, 8, c) + dia(x, y + 17, 8, c) + dia(x - 17, y, 8, c) + dia(x + 17, y, 8, c);
let pat = "";
for (const f of [1, -1]) pat += `<path d="${zig(34, f)}" fill="none" stroke="#f0b9ae" stroke-width="46" opacity=".55"/><path d="${zig(6, f)}" fill="none" stroke="${RED}" stroke-width="8"/><path d="${zig(70, f)}" fill="none" stroke="${RED}" stroke-width="8"/><path d="${zig(27, f)}" fill="none" stroke="${RED_D}" stroke-width="5" stroke-dasharray="6 6"/><path d="${zig(48, f)}" fill="none" stroke="${RED_D}" stroke-width="5" stroke-dasharray="6 6"/>`;
for (const x of [0, P]) { pat += motif(x, 290); pat += four(x, 28, SAND) + four(x, 552, SAND); }
pat += motif(214, 290) + wheat(107) + wheat(321) + dia(214, 172, 18, RED) + dia(214, 408, 18, RED);
writeFileSync(path.join(out, "pattern.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${P} 580" width="${P}" height="580">${pat}</svg>`);

const b = await chromium.launch(), page = await b.newPage();
const shoot = async (markup, w, h, file, type = "webp") => {
  const url = await page.evaluate(async ([m, w, h, t]) => { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(m.replace("<svg ", `<svg width="${w}" height="${h}" `)); await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(i, 0, 0, w, h); return c.toDataURL("image/" + t, 0.88); }, [markup, w, h, type]);
  writeFileSync(path.join(root, "public", file), Buffer.from(url.split(",")[1], "base64"));
};
for (const k of ["sack", "sack-back", "sack-front"]) await shoot(SVG[k], 900, 1040, `brand/${k}.webp`);
await shoot(SVG.sack, 180, 208, "brand/sack-s.webp");
for (const k of ["coin-red", "coin-olive"]) await shoot(SVG[k], 200, 200, `brand/${k}.webp`);
const icon = svg(`<rect width="1500" height="1500" fill="#dcb780"/><rect width="1500" height="1500" fill="url(#w)"/><g transform="translate(87 9) scale(1.300)">${closed}</g>`, "0 0 1500 1500");
for (const z of [192, 512]) await shoot(icon, z, z, `icon-${z}.png`, "png");
await b.close();
