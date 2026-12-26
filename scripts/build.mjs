// data/matches.json -> dist/ (정적 HTML, 검색에 잡히도록 화면을 미리 그린다)
//   --preview : 주소 뒤 #로 움직이는 한 장짜리 미리보기 preview/index.html
import fs from 'node:fs'; import { home, seedPage, pairPage, mePage, catPage, questionPage, questionsOf, ogName, meta, esc } from '../src/render.mjs';
const d = JSON.parse(fs.readFileSync('data/matches.json'));
// 지난 받기가 실패했으면 화면에 알린다 (scripts/fetch.mjs 가 남긴 기록)
d.status = fs.existsSync('data/status.json') ? JSON.parse(fs.readFileSync('data/status.json')) : null;
const FONT = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=Noto+Sans+KR:wght@400;700&display=swap">';
const css = fs.readFileSync('src/style.css', 'utf8');
const HOME = { title: '브랜드 소개팅 | 좋아하는 브랜드와 AI가 함께 꺼내는 브랜드', desc: '늘 사던 브랜드가 질릴 때, 다음에 사 볼 브랜드를 AI 답변으로 찾아요. 좋아하는 브랜드를 고르면 AI가 함께 말한 덜 알려진 브랜드를 한 곳씩 소개하고, 이번 주 짝꿍 퀴즈도 풀 수 있어요. 출처: GenRank.com.' };
const safe = (s) => JSON.stringify(s).replace(/</g, '\\u003c');

if (process.argv.includes('--preview')) {
  fs.rmSync('preview', { recursive: true, force: true }); fs.mkdirSync('preview');
  const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const js = `${strip(fs.readFileSync('src/render.mjs', 'utf8'))}\n${strip(fs.readFileSync('src/app.js', 'utf8'))}
const D = ${safe(d)}, app = document.getElementById('app');
const href = (k, a, b) => k === 'home' ? '#/' : k === 'me' ? '#/me' : k === 'cat' || k === 'q' ? '#/' : k === 'seed' ? '#/b/' + encodeURIComponent(a) : '#/b/' + encodeURIComponent(a) + '/' + encodeURIComponent(b);
const route = () => { const p = location.hash.replace(/^#\\/?/, '').split('/').map(decodeURIComponent);
  const s = p[0] === 'b' && D.seeds.find((x) => x.slug === p[1]), x = s && p[2] && s.dates.find((y) => y.slug === p[2]);
  app.innerHTML = x ? pairPage(D, s, x, href) : s ? seedPage(D, s, href) : p[0] === 'me' ? mePage(D, href) : home(D, href); scrollTo(0, 0);
  if (!x) mount({ data: D, href }); };
addEventListener('hashchange', route); route();`.replace(/<\/script/g, '<\\/script');
  fs.writeFileSync('preview/index.html', `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>브랜드 소개팅</title><meta name="claude:search" content="좋아하는 브랜드를 고르면 AI 답변에서 함께 나온 덜 알려진 브랜드를 소개팅 앱처럼 한 장씩 소개하는 한국어 웹 앱 시제품. 분홍 첫 화면에서 브랜드를 찾고, 겹쳐 쌓인 카드를 옆으로 밀거나 다음과 만나볼래요 버튼으로 고른다. 카드에는 브랜드 첫 글자 동그라미, AI가 한 말 말풍선, GenRank 링크가 있다.">${FONT}<style>${css}</style></head><body><div id="app"></div><script type="module">${js}</script></body></html>`);
  console.log('preview/index.html'); process.exit();
}

// 카카오맵 JavaScript 키 (사이트 주소로 묶인 공개용 키). 없으면 지도 버튼을 숨기고 매장 링크만 쓴다.
const KAKAO = (process.env.KAKAO_JS_KEY || '').trim();
// 카카오 지도 키는 HTML에 넣지 않는다: 지도 버튼을 누를 때만 map.json에서 읽는다 (도메인으로 묶인 브라우저용 키)
const hasMap = !!KAKAO && /^[0-9a-f]{32}$/i.test(KAKAO);
// 화면 동작 파일 버전: 내용이 바뀌면 주소가 바뀌어 브라우저가 옛 파일을 쓰지 않게 한다
import crypto from 'node:crypto';
const VER = crypto.createHash('sha1').update(fs.readFileSync('src/app.js')).update(fs.readFileSync('src/render.mjs')).digest('hex').slice(0, 8);
const site = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, ''), base = new URL(site).pathname.replace(/\/$/, '');
const kakaoMeta = hasMap ? `<meta name="map" content="${base}/map.json">` : '';
const enc = encodeURIComponent;
const href = (k, a, b) => k === 'home' ? `${base}/` : k === 'me' ? `${base}/me/` : k === 'cat' ? `${base}/c/${enc(a)}/` : k === 'q' ? `${base}/q/${enc(a)}/` : k === 'seed' ? `${base}/b/${enc(a)}/` : `${base}/b/${enc(a)}/${enc(b)}/`;
const doc = ({ title, desc }, path, og, body, data) => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(site + path)}"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="브랜드 소개팅"><meta property="og:url" content="${esc(site + path)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(`${site}/og/${og}.png`)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#e02a40">${data && data.seeds?.length === 1 ? kakaoMeta : ''}${FONT}<style>${css}</style><script>document.documentElement.classList.add('j');setTimeout(()=>{if(!document.querySelector('main.js'))document.documentElement.classList.add('slow')},5000)</script></head><body>${body}${data !== undefined ? `${data ? `<script type="application/json" id="data">${safe(data)}</script>` : ''}<script type="module">const enc=encodeURIComponent;import('${base}/app.js?v=${VER}').then(({mount})=>mount({href:(k,a,b)=>k==='home'?'${base}/':k==='me'?'${base}/me/':k==='cat'?'${base}/c/'+enc(a)+'/':k==='q'?'${base}/q/'+enc(a)+'/':k==='seed'?'${base}/b/'+enc(a)+'/':'${base}/b/'+enc(a)+'/'+enc(b)+'/'})).catch(()=>document.documentElement.classList.add('slow'))</script>` : ''}</body></html>`;

fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist');
const out = (p, s) => { fs.mkdirSync(`dist${p}`, { recursive: true }); fs.writeFileSync(`dist${p}index.html`, s); };
const paths = ['/'];
out('/', doc(HOME, '/', 'home', home(d, href), null));
for (const s of d.seeds) {
  const p = `/b/${enc(s.slug)}/`; paths.push(p);
  out(`/b/${s.slug}/`, doc(meta('seed', s), p, `s-${s.id}`, seedPage(d, s, href), { week: d.week, seeds: [s] }));
  for (const x of s.dates) { const q = `${p}${enc(x.slug)}/`; paths.push(q); out(`/b/${s.slug}/${x.slug}/`, doc(meta('pair', s, x), q, `s-${s.id}`, pairPage(d, s, x, href))); }
}
// 분야 페이지와 질문 페이지 (검색에서 바로 들어오도록). 공유 그림은 페이지마다 따로(scripts/og.mjs), 아직 없으면 첫 화면 그림
const ogOr = (k) => (fs.existsSync(`public/og/${k}.png`) ? k : 'home');
for (const c of d.cats) { const p = `/c/${enc(c.key)}/`; paths.push(p); out(`/c/${c.key}/`, doc(meta('cat', c), p, ogOr(`c-${ogName(c.key)}`), catPage(d, c, href))); }
for (const q of questionsOf(d)) { const p = `/q/${enc(q.slug)}/`; paths.push(p); out(`/q/${q.slug}/`, doc(meta('q', q), p, ogOr(`q-${ogName(q.slug)}`), questionPage(d, q, href))); }
// 내 짝꿍: 이 기기 기록을 그리려고 이름·분야·사이트만 담은 작은 데이터를 싣는다 (검색엔진에는 숨긴다)
const lite = { week: d.week, seeds: d.seeds.map(({ slug, name, shelf, week, dates }) => ({ slug, name, shelf, week, dates: dates.map(({ slug, name, field, rank }) => ({ slug, name, field, rank })) })) };
out('/me/', doc(meta('me'), '/me/', 'home', mePage(d, href), lite).replace('<meta name="description"', '<meta name="robots" content="noindex"><meta name="description"'));
fs.writeFileSync('dist/style.css', css);
if (hasMap) fs.writeFileSync('dist/map.json', JSON.stringify({ kakao: KAKAO }));
fs.writeFileSync('dist/app.js', fs.readFileSync('src/app.js', 'utf8').replace("from './render.mjs'", `from './render.mjs?v=${VER}'`));
fs.copyFileSync('src/render.mjs', 'dist/render.mjs');
if (fs.existsSync('public')) fs.cpSync('public', 'dist', { recursive: true });
fs.writeFileSync('dist/404.html', doc({ title: '없는 화면입니다 | 브랜드 소개팅', desc: HOME.desc }, '/404.html', 'home', `<main class="lost"><p class="logo">브랜드 소개팅</p><h1>없는 화면이에요</h1><p>이번 주 소개 목록에서 빠진 브랜드일 수 있어요. AI 답변은 매주 바뀌어서, 지난주에 있던 짝꿍이 이번 주엔 없을 수 있어요.</p><p><a class="cta" href="${base}/">다른 브랜드 고르기</a></p></main>`));
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((u) => `<url><loc>${esc(site + u)}</loc><lastmod>${d.week}</lastmod></url>`).join('')}</urlset>`);
console.log(`dist/ ${paths.length}쪽`);
