// 안 될 때 화면에 나오는 말을 일부러 문제를 만들어 확인한다. Playwright가 있는 곳에서: node test/trouble.cjs
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const build = (env = {}) => execFileSync('node', ['scripts/build.mjs'], { stdio: 'ignore', env: { ...process.env, ...env } });
const serve = () => http.createServer((q, r) => {
  let f = path.join('dist', decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (f.endsWith(path.sep) || !path.extname(f)) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync('dist/404.html')); }
  r.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }[path.extname(f)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(4174);
const B = 'http://localhost:4174', SEED = B + '/b/' + encodeURIComponent('블루보틀') + '/';
const results = []; const check = (name, ok, got) => results.push({ name, ok: !!ok, got });

(async () => {
  build(); const srv = serve(); const b = await chromium.launch();
  const page = async (opts = {}, init) => { const c = await b.newContext({ viewport: { width: 390, height: 820 }, ...opts }); if (init) await c.addInitScript(init); return c.newPage(); };
  const finish = async (p) => { for (let i = 0; i < 12 && !(await p.isVisible('.done')); i++) { await p.click(i % 2 ? '.no' : '.yes'); await p.waitForTimeout(300); } };

  // 1. 이 기기에 저장할 수 없을 때
  let p = await page({}, () => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
  await p.goto(SEED); await p.click('.yes'); await p.waitForTimeout(100);
  check('저장할 수 없음', (await p.textContent('.toast')).includes('저장이 안 돼'), await p.textContent('.toast'));
  // 2. 공유도 복사도 안 될 때: 주소창에 공유 주소를 넣고 알린다
  p = await page({}, () => { delete Navigator.prototype.share; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  await p.goto(SEED); await finish(p); await p.click('.share'); await p.waitForTimeout(100);
  check('복사 실패', (await p.textContent('.toast')).includes('주소창') && p.url().includes('#yes='), p.url().slice(-40));
  // 3. 자바스크립트가 꺼졌을 때: 카드가 모두 보이고 안내가 나온다
  p = await page({ javaScriptEnabled: false }); await p.goto(SEED);
  check('자바스크립트 꺼짐', (await p.$$eval('.card', (x) => x.length)) >= 3 && (await p.textContent('main')).includes('자바스크립트가 꺼져 있어'), await p.$$eval('.card', (x) => x.length));
  // 4. 없는 주소
  p = await page(); await p.goto(SEED + 'no-such-brand/');
  check('없는 주소', (await p.textContent('h1')).includes('없는 화면') && (await p.isVisible('a.cta')), await p.textContent('h1'));
  // 5. 친구가 보낸 주소의 짝꿍이 이번 주 목록에 없을 때
  p = await page(); await p.goto(SEED + '#yes=old-brand'); await p.waitForSelector('.done:not([hidden])');
  check('지난 공유 주소', (await p.textContent('.dh h2')).includes('이번 주 목록에 없어요') && (await p.isVisible('.again')), await p.textContent('.dh h2'));
  // 6. 찾는 브랜드가 없을 때
  p = await page(); await p.goto(B + '/'); await p.fill('#find', '없는브랜드이름');
  check('없는 브랜드', await p.isVisible('.none'), await p.textContent('.none'));
  // 7. 이 기기에 지난 주 기록이 있을 때: 처음부터 다시 하고 알린다
  p = await page({}, () => { localStorage.setItem('bs:블루보틀', JSON.stringify({ week: '2026-12-13', i: 5, yes: ['x'] })); });
  await p.goto(SEED); await p.waitForTimeout(100);
  check('지난 주 기록', (await p.textContent('.toast')).includes('새 주') && (await p.textContent('.cnt')).startsWith('1 /'), await p.textContent('.toast'));
  // 8. 새 AI 답변을 못 받았을 때: 지난 주 데이터로 보여 주고 알린다
  const had = fs.existsSync('data/status.json') ? fs.readFileSync('data/status.json') : null;
  fs.writeFileSync('data/status.json', JSON.stringify({ ok: false, date: '2027-01-02', reason: '한도 초과' })); build();
  p = await page(); await p.goto(B + '/'); const w = await p.textContent('.warn').catch(() => '');
  check('받기 실패', w.includes('1월 2일에 새 AI 답변을 못 받았어요(한도 초과)'), w);
  if (had) fs.writeFileSync('data/status.json', had); else fs.rmSync('data/status.json'); build();

  // 9. 화면 동작이 늦게 올 때: 먼저 알리고, 5초 뒤 카드를 모두 펼친다
  p = await page(); await p.route('**/app.js*', async (r) => { await new Promise((f) => setTimeout(f, 7000)); r.continue().catch(() => {}); });
  await p.goto(SEED, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
  const w1 = await p.textContent('.wait .w1'), d1 = await p.isVisible('.deck');
  await p.waitForTimeout(5000);
  check('느린 응답', w1.includes('준비하고') && !d1 && (await p.isVisible('.wait .w2')) && (await p.isVisible('.deck')), `${w1} → ${await p.textContent('.wait .w2')}`);
  // 10. 화면 동작 파일을 못 받을 때: 곧바로 알리고 카드를 펼친다
  p = await page(); await p.route('**/app.js*', (r) => r.abort()); await p.goto(SEED); await p.waitForTimeout(500);
  check('동작 파일 못 받음', (await p.isVisible('.wait .w2')) && (await p.isVisible('.deck')), await p.textContent('.wait .w2'));

  // 11~12. 가까운 매장 지도: 가짜 카카오맵으로 위치 거부(서울시청 기준)와 지도 못 받음
  build({ KAKAO_JS_KEY: '0123456789abcdef0123456789abcdef' });
  const fake = fs.readFileSync('test/fake-kakao.js', 'utf8');
  const toEnd = async (q) => { await q.goto(SEED); for (let i = 0; i < 8; i++) { await q.click('.act .yes'); await q.waitForTimeout(300); } };
  p = await page(); await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: fake }));
  await toEnd(p); await p.click('.mapbtn'); await p.waitForSelector('.near:not([hidden])');
  const m1 = await p.textContent('.mapmsg');
  check('지도: 위치 거부', m1.includes('서울시청') && (await p.$$eval('.near li', (l) => l.length)) > 0, m1);
  p = await page(); await p.route('https://dapi.kakao.com/**', (r) => r.abort());
  await toEnd(p); await p.click('.mapbtn'); await p.waitForTimeout(1500);
  const m2 = await p.textContent('.mapmsg');
  check('지도: 못 받음', m2.includes('불러오지 못했어요') && (await p.isEnabled('.mapbtn')), m2);
  build();
  // 13. 고른 짝꿍 빼기: 끝 화면에서 빼면 내 짝꿍에서도 빠진다
  p = await page(); await p.goto(SEED); for (let i = 0; i < 8; i++) { await p.click(i < 2 ? '.act .yes' : '.act .no'); await p.waitForTimeout(300); }
  await p.click('.picked li .del'); await p.waitForTimeout(200);
  const left = await p.$$eval('.picked li', (l) => l.length);
  await p.goto(B + '/me/'); await p.waitForTimeout(200); const me = await p.$$eval('.picked li', (l) => l.length);
  check('짝꿍 빼기', left === 1 && me === 1 && (await p.isHidden('.next').catch(() => true)), `끝 화면 ${left}곳, 내 짝꿍 ${me}곳`);

  await b.close(); srv.close();
  for (const r of results) console.log(r.ok ? '통과' : '실패', r.name, '|', r.got);
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})();
