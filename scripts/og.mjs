// 공유 그림(1200x630) 만들기: public/og/home.png, public/og/s-{브랜드 id}.png. Playwright가 있는 환경에서만 실행한다.
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { esc, josa } from '../src/render.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const d = JSON.parse(fs.readFileSync('data/matches.json'));
const css = `body{margin:0;width:1200px;height:630px;background:#e02a40;color:#fff;font-family:'Noto Sans KR',sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;box-sizing:border-box;word-break:keep-all}
.t{font-size:40px;font-weight:700}.t b{color:#15131a}.n{font-family:'Do Hyeon',sans-serif;font-weight:400;font-size:132px;line-height:1.1;margin:0}.o{font-size:30px;opacity:.9;margin-top:10px}
.f{display:flex;justify-content:space-between;font-size:26px;font-weight:700}.f span:first-child{font-family:'Do Hyeon',sans-serif;font-weight:400;font-size:34px}`;
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=Noto+Sans+KR:wght@400;700&display=block">';
const pages = [['home', `<div class="t">좋아하는 브랜드를 고르면</div><div><p class="n">AI가 함께 꺼내는<br>브랜드를 소개해요</p></div>`],
  ...d.seeds.map((s) => [`s-${s.id}`, `<div class="t"><b>${esc(josa(s.name, '을', '를'))}</b> 좋아한다면</div><div><p class="n">${esc(s.dates[0].name)}</p><div class="o">그리고 ${esc(s.dates.slice(1, 4).map((x) => x.name).join(', '))}${s.dates.length > 4 ? ` 외 ${s.dates.length - 4}곳` : ''}</div></div>`])];
fs.mkdirSync('public/og', { recursive: true });
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [k, body] of pages) {
  await pg.setContent(`${FONT}<style>${css}</style>${body}<div class="f"><span>브랜드 소개팅</span><span>출처: GenRank.com</span></div>`, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: `public/og/${k}.png` });
}
await b.close(); console.log(`public/og ${pages.length}장`);
