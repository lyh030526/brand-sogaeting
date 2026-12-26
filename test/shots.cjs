// README 맨 위 사진 docs/phone.png: 첫 화면, 소개 카드, 끝 화면을 나란히
const { chromium } = require('playwright'); const fs = require('node:fs');
const F = 'file://' + process.cwd() + '/preview/index.html';
(async () => { const b = await chromium.launch(); const shots = [];
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await p.goto(F); await p.waitForTimeout(400); shots.push(await p.screenshot());
  await p.goto(F + '#/b/' + encodeURIComponent('블루보틀')); await p.waitForSelector('.act:not([hidden])'); await p.waitForTimeout(400); shots.push(await p.screenshot());
  for (let i = 0; i < 8; i++) { await p.click(i % 2 ? '.no' : '.yes'); await p.waitForTimeout(250); }
  await p.waitForTimeout(2600); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); shots.push(await p.screenshot());
  const q = await b.newPage({ viewport: { width: 1310, height: 860 }, deviceScaleFactor: 1 });
  await q.setContent(`<body style="margin:0;background:#f4f2f5;display:flex;gap:30px;padding:40px;box-sizing:border-box">${shots.map((s) => `<img src="data:image/png;base64,${s.toString('base64')}" style="width:390px;height:780px;border-radius:28px;box-shadow:0 0 0 1px #e7e3ea">`).join('')}</body>`);
  await q.waitForTimeout(300); fs.mkdirSync('docs', { recursive: true }); await q.screenshot({ path: 'docs/phone.png' }); await b.close(); })();
