// 만들어진 사이트(dist/)의 모든 페이지를 본다: 제목, 설명, 공유 그림, 출처와 측정 주, 안쪽 링크, 키가 새지 않았는지
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, SITE_URL: 'https://example.com' }, stdio: 'ignore' });
const pages = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p); } };
walk('dist');

test('페이지마다 제목, 설명, 주소, 공유 그림', () => {
  assert.ok(pages.length > 100, `페이지 ${pages.length}쪽`);
  for (const p of pages) {
    const h = fs.readFileSync(p, 'utf8');
    assert.match(h, /<title>[^<]{6,}<\/title>/, p);
    assert.match(h, /<meta name="description" content="[^"]{20,}">/, p);
    assert.match(h, /<link rel="canonical" href="https:\/\/example\.com\//, p);
    const og = h.match(/<meta property="og:image" content="https:\/\/example\.com\/og\/([^"]+)">/);
    assert.ok(og && fs.existsSync(`dist/og/${og[1]}`), `${p} 공유 그림`);
  }
  // 주소마다 제목과 설명이 서로 다르다 (복사해 둔 같은 값이 아니다)
  const all = pages.filter((x) => !x.endsWith('404.html')).map((p) => fs.readFileSync(p, 'utf8'));
  const titles = new Set(all.map((h) => h.match(/<title>([^<]+)/)[1])), descs = new Set(all.map((h) => h.match(/name="description" content="([^"]+)/)[1]));
  assert.equal(titles.size, all.length, '제목이 겹치는 페이지');
  assert.equal(descs.size, all.length, '설명이 겹치는 페이지');
});

test('데이터가 나오는 페이지마다 출처와 측정 주', () => {
  for (const p of pages.filter((x) => !x.endsWith('404.html'))) {
    const h = fs.readFileSync(p, 'utf8');
    assert.ok(h.includes('출처: GenRank.com'), `${p} 출처`);
    assert.match(h, /\d{4}년 \d+월 \d+일 주 측정/, `${p} 측정 주`);
  }
});

test('소개 카드마다 GenRank 링크', () => {
  for (const p of pages.filter((x) => /dist\/b\//.test(x))) {
    const h = fs.readFileSync(p, 'utf8'), cards = h.split('<article class="card"').length - 1;
    assert.ok(cards >= 1, p);
    assert.ok(h.split('href="https://www.genrank.com/ko-kr/e/').length - 1 >= cards, `${p} 카드와 GenRank 링크 수`);
  }
});

test('안쪽 링크가 모두 있는 페이지로 간다', () => {
  for (const p of pages) {
    for (const [, href] of fs.readFileSync(p, 'utf8').matchAll(/href="(\/[^"#]*)"/g)) {
      const f = path.join('dist', decodeURIComponent(href));
      assert.ok(fs.existsSync(f.endsWith('/') ? path.join(f, 'index.html') : f), `${p} -> ${href}`);
    }
  }
});

test('스타일 파일의 괄호가 짝이 맞다', () => {
  const css = fs.readFileSync('dist/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  for (const [i, line] of css.split('\n').entries()) {
    for (const c of line) { if (c === '{') depth++; else if (c === '}') depth--; assert.ok(depth >= 0, `${i + 1}째 줄에 여는 괄호 없이 닫음`); }
    // 맨 바깥 줄 끝에서 @media 안에 머물러 있으면 뒤의 규칙이 좁은 화면에만 걸린다
    if (/^@media/.test(line)) assert.equal(depth, 0, `${i + 1}째 줄 @media 가 같은 줄에서 닫히지 않음`);
  }
  assert.equal(depth, 0, '괄호가 남음');
});

test('API 키가 사이트에 없다', () => {
  const key = process.env.GENRANK_API_KEY;
  for (const p of fs.readdirSync('dist', { recursive: true })) {
    const f = path.join('dist', p); if (!fs.statSync(f).isFile() || f.endsWith('.png')) continue;
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(!/grk_[A-Za-z0-9]{8,}/.test(s), f);
    if (key) assert.ok(!s.includes(key), f);
  }
});

test('첫 화면: 데이터마다 GenRank 페이지 링크, 퀴즈, 여는 순간, 스타일이 HTML 안에', () => {
  const h = fs.readFileSync('dist/index.html', 'utf8');
  const cat = h.split('href="https://www.genrank.com/ko-kr/c/').length - 1, ent = h.split('href="https://www.genrank.com/ko-kr/e/').length - 1, q = h.split('href="https://www.genrank.com/ko-kr/q/').length - 1;
  assert.ok(cat >= 10 && ent >= 10 && q >= 1, `분야 ${cat}, 브랜드 ${ent}, 질문 ${q}`);
  assert.ok((h.match(/<li class="qz"/g) ?? []).length >= 3, '퀴즈 3문제 이상');
  assert.ok(h.includes('class="moments"'), '여는 순간');
  for (const p of pages) assert.ok(fs.readFileSync(p, 'utf8').includes('<style>:root{') || fs.readFileSync(p, 'utf8').includes('<style>/*'), `${p} 스타일이 HTML 안에`);
});
test('소개팅 화면마다 발견 한 줄과 느린 응답 안내', () => {
  const L = pages.filter((x) => /dist\/b\/[^/]+\/index\.html$/.test(x));
  const n = L.filter((p) => fs.readFileSync(p, 'utf8').includes('class="disc"')).length;
  assert.ok(n >= L.length * 0.8, `발견 ${n}/${L.length}`);
  for (const p of L) assert.ok(fs.readFileSync(p, 'utf8').includes('class="wait"'), p);
});

test('흔한 AI 디자인을 쓰지 않는다', () => {
  const css = fs.readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /gradient\(/, '그라데이션');
  assert.doesNotMatch(css, /backdrop-filter/, '유리 상자');
  assert.doesNotMatch(css, /border-left\s*:/, '한쪽 색 띠 카드');
  const html = fs.readFileSync('dist/index.html', 'utf8').replace(/<style>[\s\S]*?<\/style>/, '');
  assert.doesNotMatch(html, /\p{Extended_Pictographic}/u, '이모지 아이콘');
});

test('빈 결과: 짝꿍이 없으면 빈 카드 대신 이유와 다른 브랜드 고르기', async () => {
  const { seedPage } = await import('../src/render.mjs');
  const d = JSON.parse(fs.readFileSync('data/matches.json', 'utf8'));
  const h = seedPage(d, { ...d.seeds[0], dates: [] }, (k) => `/${k}/`);
  assert.match(h, /짝꿍이 없어요/); assert.match(h, /다른 브랜드 고르기/); assert.match(h, /출처: GenRank\.com/);
});

test('카카오 지도 키는 HTML에 없다', () => {
  for (const p of pages) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /appkey=|kakao-key|name="map" content="[0-9a-f]{32}/, p);
});

test('첫 화면: 이번 주 가장 의외의 짝꿍 순위와 보내기, 분야·질문 페이지는 자기 공유 그림', () => {
  const h = fs.readFileSync('dist/index.html', 'utf8');
  assert.ok(h.includes('id="top"'), '순위 칸');
  assert.ok((h.match(/<span class="rk">/g) ?? []).length >= 3, '순위 3개 이상');
  assert.ok(h.includes('class="pill tshare"'), '보내기 버튼');
  for (const p of pages.filter((x) => /dist\/(c|q)\//.test(x))) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /og\/home\.png/, `${p} 자기 그림`);
});
