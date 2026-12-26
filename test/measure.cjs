// 폭마다 화면을 재서 docs/phone.md 에 쓴다: 가로 넘침, 가장 낮은 누르는 곳, 가장 작은 글자, 가장 낮은 글자 대비
const { chromium } = require('playwright'); const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const srv = http.createServer((q, r) => { let f = path.join('dist', decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!path.extname(f)) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' }[path.extname(f)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(4175);
const B = 'http://localhost:4175', e = encodeURIComponent;
const d = JSON.parse(fs.readFileSync('data/matches.json')); const s = d.seeds.find((x) => x.name === '블루보틀') ?? d.seeds[0];
const SCREENS = [['첫 화면', '/'], ['소개팅', `/b/${e(s.slug)}/`], ['짝 하나', `/b/${e(s.slug)}/${e(s.dates[0].slug)}/`], ['분야', `/c/${s.cat}/`], ['내 짝꿍', '/me/']];
const WIDTHS = [320, 360, 390, 412, 768, 1280];
const probe = () => {
  const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const [r, g, b] = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bgOf = (el) => { for (let x = el; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > 0.9)) return c; } return 'rgb(255,255,255)'; };
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.opacity !== '0' && !el.closest('[hidden],.sr,details:not([open]) > :not(summary)'); };
  let tap = [999, ''], font = [999, ''], con = [99, ''];
  for (const el of document.querySelectorAll('button, a.cta, a.btn, .pill, .tabs button, .seeds a, .act button')) if (vis(el)) { const h = el.getBoundingClientRect().height; if (h < tap[0]) tap = [h, el.textContent.trim().slice(0, 14)]; }
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el), fz = parseFloat(cs.fontSize); if (fz < font[0]) font = [fz, el.textContent.trim().slice(0, 14)];
    const L = [lum(cs.color), lum(bgOf(el))].sort((a, b) => b - a), r = (L[0] + 0.05) / (L[1] + 0.05); if (r < con[0]) con = [r, el.textContent.trim().slice(0, 14)];
  }
  return { over: document.documentElement.scrollWidth > innerWidth, tap, font, con };
};
(async () => { const b = await chromium.launch(); const rows = []; let worst = { tap: [999], font: [999], con: [99] }, over = 0;
  for (const dark of [false, true]) for (const w of WIDTHS) { const p = await b.newPage({ viewport: { width: w, height: 800 }, colorScheme: dark ? 'dark' : 'light' });
    for (const [name, url] of SCREENS) { await p.goto(B + url); await p.waitForTimeout(150); const m = await p.evaluate(probe);
      rows.push(`| ${w}${dark ? ' 어두운' : ''} | ${name} | ${m.over ? '있음' : '없음'} | ${Math.round(m.tap[0])}px (${m.tap[1]}) | ${m.font[0]}px | ${m.con[0].toFixed(1)}:1 (${m.con[1]}) |`);
      if (m.over) over++; for (const k of ['tap', 'font']) if (m[k][0] < worst[k][0]) worst[k] = m[k]; if (m.con[0] < worst.con[0]) worst.con = m.con; }
    await p.close(); }
  await b.close(); srv.close();
  const md = `# 폭마다 잰 화면\n\n\`node test/measure.cjs\`가 쓴 표입니다 (${new Date().toISOString().slice(0, 10)}). 폭 ${WIDTHS.join(', ')}, 밝은 화면과 어두운 화면에서 다섯 화면씩 쟀습니다.\n\n- 옆으로 넘친 화면: ${over}개\n- 가장 낮은 누르는 곳: ${Math.round(worst.tap[0])}px (${worst.tap[1]})\n- 가장 작은 글자: ${worst.font[0]}px\n- 가장 낮은 글자 대비: ${worst.con[0].toFixed(1)}:1 (${worst.con[1]})\n\n| 폭 | 화면 | 옆으로 넘침 | 가장 낮은 누르는 곳 | 가장 작은 글자 | 가장 낮은 대비 |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
  fs.writeFileSync('docs/phone.md', md); console.log(md.split('\n').slice(4, 9).join('\n'));
  const bad = rows.filter((r) => /있음|\| [0-3]\.\d:1|\| (1\d|[0-9])px \(/.test(r)); if (bad.length) console.log(bad.join('\n'));
})();
