// بيولّد أيقونات التطبيق: node scripts/icons.cjs
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0;background:#8F1D3F;display:grid;place-items:center;height:100vh"><div style="width:52%;aspect-ratio:1;box-sizing:border-box;border:${s * 0.1}px solid #F6D64A;border-radius:50%"></div>`);
    await p.screenshot({ path: `public/icon-${s}.png` });
  }
  await b.close();
})();
