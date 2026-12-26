// 공유 그림(1200x630) 만들기: public/og/home.png, public/og/s-{브랜드 id}.png. Playwright가 있는 환경에서만 실행한다.
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { esc, josa, questionsOf, ogName, surprises } from '../src/render.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const d = JSON.parse(fs.readFileSync('data/matches.json'));
const css = `body{margin:0;width:1200px;height:630px;background:#e02a40;color:#fff;font-family:'Noto Sans KR',sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;box-sizing:border-box;word-break:keep-all}
.t{font-size:40px;font-weight:700}.t b{color:#15131a}.n{font-family:'Do Hyeon',sans-serif;font-weight:400;font-size:132px;line-height:1.1;margin:0}.o{font-size:30px;opacity:.9;margin-top:10px}
.f{display:flex;justify-content:space-between;font-size:26px;font-weight:700}.f span:first-child{font-family:'Do Hyeon',sans-serif;font-weight:400;font-size:34px}`;
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=Noto+Sans+KR:wght@400;700&display=block">';
// 첫 화면 공유 그림: 공모전 목록의 썸네일로도 쓰인다. 작게 보여도 읽히게 한 문장 + 소개 카드 한 장
const hs = d.seeds.find((x) => x.name === '스타벅스' && x.find?.kind === 'beat') ?? d.seeds.find((x) => x.find?.kind === 'beat');
const hx = hs.dates.find((y) => y.slug === hs.find.date), times = Math.floor((hx.answers / hs.find.vs.answers) * 10) / 10;
const heart = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.3-10A5 5 0 0 1 12 6.2 5 5 0 0 1 21.3 11c-1.8 5.4-9.3 10-9.3 10z" fill="#fff"/></svg>';
const cross = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#15131a" stroke-width="2.6" stroke-linecap="round"/></svg>';
const homeCss = `.hm{flex:1;display:flex;align-items:center;gap:40px;margin:10px 0}.hl{flex:1}.hl .q{font-size:36px;font-weight:700;margin:0 0 6px}
.hl .n{font-size:104px}.hl .x{display:inline-block;margin-top:18px;font-size:34px;font-weight:700;background:#ffe14d;color:#15131a;border-radius:12px;padding:6px 16px}
.st{position:relative;width:380px;height:430px;flex:none}.gh{position:absolute;inset:0;border-radius:30px;background:#fff}.gh.a{transform:rotate(7deg) translate(18px,6px);opacity:.35}.gh.b{transform:rotate(3.5deg) translate(8px,2px);opacity:.6}
.cd{position:absolute;inset:0;border-radius:30px;background:#fff;color:#15131a;padding:34px 32px;box-sizing:border-box;display:flex;flex-direction:column;box-shadow:0 30px 50px -24px rgba(60,0,10,.6);transform:rotate(-2deg)}
.cd .k{font-size:24px;color:#6c6772;font-weight:700}.cd .nm{font-family:'Do Hyeon',sans-serif;font-size:84px;line-height:1.05;margin:6px 0 14px}
.cd .a{font-size:25px;background:#f4f2f5;border-radius:14px;padding:12px 16px;line-height:1.35}.cd .a b{color:#c8283a}
.bt{margin-top:auto;display:flex;justify-content:center;gap:26px}.bt span{width:82px;height:82px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #e7e3ea}.bt span.y{background:#e02a40;border-color:#e02a40}.bt svg{width:40px;height:40px}`;
let pages = [['home', `<style>${homeCss}</style><div class="hm"><div class="hl"><p class="q">${esc(hs.name)} 좋아하세요?</p><p class="n">AI의 짝꿍은<br>${esc(josa(hx.name, '이에요', '예요'))}</p><span class="x">${esc(hs.find.vs.field)} ${hs.find.vs.rank}위 ${esc(hs.find.vs.name)}보다 ${times}배 더 자주</span></div>
<div class="st"><div class="gh a"></div><div class="gh b"></div><div class="cd"><span class="k">${esc(hx.field)} ${hx.rank}위 · 아직 덜 알려진 곳</span><div class="nm">${esc(hx.name)}</div><div class="a"><b>AI 답변 ${hx.answers}개</b>에서<br>${esc(josa(hs.name, '과', '와'))} 함께 나왔어요</div><div class="bt"><span>${cross}</span><span class="y">${heart}</span></div></div></div></div>`],
  ...d.seeds.map((s) => [`s-${s.id}`, `<div class="t"><b>${esc(josa(s.name, '을', '를'))}</b> 좋아한다면</div><div><p class="n">${esc(s.dates[0].name)}</p><div class="o">그리고 ${esc(s.dates.slice(1, 4).map((x) => x.name).join(', '))}${s.dates.length > 4 ? ` 외 ${s.dates.length - 4}곳` : ''}</div></div>`])];
// 분야 페이지와 질문 페이지도 자기 그림: 분야는 그 분야의 가장 의외의 짝꿍, 질문은 질문 글과 함께 나온 짝
const catCss = `<style>.ey{font-size:34px;font-weight:700}.big{font-family:'Do Hyeon',sans-serif;font-size:96px;line-height:1.1;margin:8px 0 0}.ln{font-size:34px;margin-top:22px;background:#fff;color:#15131a;border-radius:18px;padding:18px 24px;line-height:1.4}.ln b{color:#c8283a}.ln em{font-style:normal;background:#ffe14d;padding:0 8px;border-radius:6px}.qq{font-family:'Do Hyeon',sans-serif;font-size:72px;line-height:1.15;margin:8px 0 0}</style>`;
for (const c of d.cats) {
  const top = surprises({ seeds: d.seeds.filter((s) => s.cat === c.key) }, 1)[0];
  const ss = d.seeds.filter((s) => s.cat === c.key);
  const line = top ? `AI는 ${esc(josa(top.s.name, '을', '를'))} 말할 때 ${top.vs.rank}위 ${esc(top.vs.name)}보다 ${top.x.rank}위 <b>${esc(top.x.name)}</b>${josa(top.x.name, '을', '를').slice(-1)} <em>${top.times}배</em> 더 자주`
    : `${esc(ss.slice(0, 3).map((s) => `${s.name} → ${s.dates[0].name}`).join(' · '))}`;
  pages.push([`c-${ogName(c.key)}`, `${catCss}<div class="ey">${esc(c.name)} · AI가 함께 말한 덜 알려진 브랜드</div><div><p class="big">${esc(c.name)} 브랜드의<br>AI 짝꿍</p><div class="ln">${line}</div></div>`]);
}
for (const q of questionsOf(d)) {
  const r = q.rows[0];
  pages.push([`q-${ogName(q.slug)}`, `${catCss}<div class="ey">AI에게 물었더니, 한 답에서 함께 나온 브랜드</div><div><p class="qq">“${esc(q.text.length > 34 ? q.text.slice(0, 33) + '…' : q.text)}”</p><div class="ln"><b>${esc(r.s.name)}</b>${josa(r.s.name, '과', '와').slice(-1)} 함께 <b>${esc(r.x.name)}</b>${q.rows.length > 1 ? ` 외 ${q.rows.length - 1}쌍` : ''}</div></div>`]);
}
fs.mkdirSync('public/og', { recursive: true });
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [k, body] of pages) {
  await pg.setContent(`${FONT}<style>${css}</style>${body}<div class="f"><span>브랜드 소개팅</span><span>출처: GenRank.com</span></div>`, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: `public/og/${k}.png` });
}
await b.close(); console.log(`public/og ${pages.length}장`);
