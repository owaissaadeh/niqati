/**
 * بيبني صفحة عرض وحدة من التطبيق. بده Playwright.
 *   npm run seed && npx tsx scripts/preview/data.ts seed.json && npm run build && npm start
 *   node scripts/preview/build.mjs http://localhost:3000 seed.json preview.html
 */
import { createRequire } from "node:module";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base = "http://localhost:3000", seedFile = "seed.json", out = "preview.html"] = process.argv.slice(2);
const dir = import.meta.dirname, repo = path.resolve(dir, "../..");
const keyOf = (p) => (p === "/" ? "home" : p.startsWith("/j/") ? "join" : p.slice(1).replace(/[^A-Za-z0-9]+/g, "-").replace(/-+$/, "").toLowerCase());

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "ar" });
const page = await ctx.newPage();
const pages = {};
let css = "";
async function grab(url, page) {
  await page.goto(base + url, { waitUntil: "load" });
  const r = await page.evaluate(() => {
    document.querySelectorAll("script, template, next-route-announcer, .site-top ~ script").forEach((x) => x.remove());
    document.querySelectorAll("button").forEach((x) => x.textContent.includes("اطبع") && x.setAttribute("data-print", ""));
    document.querySelectorAll('input[type="hidden"]').forEach((x) => x.remove());
    const links = [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute("href"));
    return { html: document.body.innerHTML.replace(/<!--.*?-->/gs, ""), links, css: [...document.styleSheets].map((s) => s.href).filter(Boolean) };
  });
  pages[keyOf(url)] = r.html.replaceAll(base, "https://example.com");
  if (!css) for (const h of r.css) css += (await (await page.request.get(h)).text()).replace(/url\((['"]?)([^)'"]+)\1\)/g, (_, _q, u) => `url(${new URL(u, h).href})`);
  return r.links;
}
for (const u of ["/", "/login", "/signup", "/privacy", "/terms", "/j/demo2026"]) await grab(u, page);
await page.goto(base + "/login");
await page.fill('[name="email"]', "owner@demo.test");
await page.fill('[name="password"]', "demo-pass-2026");
await page.click('main button:not([type="button"])');
await page.waitForURL("**/app");
const todo = ["/app"], seen = new Set();
const tabs = await Promise.all(Array.from({ length: 4 }, () => ctx.newPage()));
while (todo.length) {
  const batch = [...new Set(todo.splice(0))].filter((u) => !seen.has(u) && u.startsWith("/app") && !u.includes("/export") && !u.includes("?c="));
  batch.forEach((u) => seen.add(u));
  await Promise.all(tabs.map(async (t) => { for (let u; (u = batch.shift()); ) todo.push(...(await grab(u, t))); }));
}
await b.close();
const seed = JSON.parse(readFileSync(seedFile, "utf8"));
for (const m of [...new Set(css.match(/url\(http[^)]+\)/g) ?? [])]) {
  const u = m.slice(4, -1);
  const f = /arabic-(arabic|latin)-\d|alexandria-(arabic|latin)-wght/.test(u) ? `data:font/woff2;base64,${Buffer.from(await (await fetch(u)).arrayBuffer()).toString("base64")}` : "data:,";
  css = css.replaceAll(m, `url(${f})`);
}
const js = await build({
  entryPoints: [path.join(dir, "main.tsx")], bundle: true, write: false, format: "iife", jsx: "automatic", target: "es2022", minifySyntax: true,
  define: { "process.env.NODE_ENV": '"production"', "process.env.SUPPORT_WHATSAPP": '""', "process.env.CLIQ_ALIAS": '""' },
  plugins: [{ name: "swap", setup(x) {
    x.onResolve({ filter: /^@\/app\/actions$/ }, () => ({ path: path.join(dir, "actions.ts") }));
    x.onResolve({ filter: /^next\/link$/ }, () => ({ path: "link", namespace: "v" }));
    x.onLoad({ filter: /.*/, namespace: "v" }, () => ({ contents: 'import {jsx} from "react/jsx-runtime"; export default (p)=>jsx("a",p)', resolveDir: repo }));
  } }],
});
// الصور بتنرفع ملفات جنب الصفحة، فروابطها لازم تكون نسبية.
const rel = (x) => x.replace(/(\\?["'(`])\/(3d|brand)\//g, "$1$2/");
const json = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
cpSync(path.join(repo, "public/brand"), path.join(path.dirname(path.resolve(out)), "brand"), { recursive: true });
cpSync(path.join(repo, "public/3d"), path.join(path.dirname(path.resolve(out)), "3d"), { recursive: true });
writeFileSync(out, `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>غلّتك: نسخة عرض</title>
<meta name="claude:search" content="Clickable Arabic preview of a digital loyalty card product for shops in Jordan: marketing site, a live stamping demo with customer and cashier side by side, customer sign-up, and the merchant dashboard with sample data. Also known as a punch card or stamp card app prototype.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${css}</style><style>${readFileSync(path.join(dir, "preview.css"), "utf8")}</style></head>
<body><div id="bar"><b>نسخة عرض <span>ببيانات تجريبية</span></b><nav aria-label="شاشات العرض"></nav></div>
<div id="root"></div><p id="toast" role="status" hidden></p>
<script type="application/json" id="pages">${rel(json(pages))}</script>
<script type="application/json" id="seed">${json(seed)}</script>
<script>${rel(js.outputFiles[0].text).replace(/<\/script/g, "<\\/script")}</script></body></html>`);
console.log(Object.keys(pages).length, "صفحة", seed.customers.length, "زبون");
