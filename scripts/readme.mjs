// README의 숫자를 이번 주 data/matches.json 으로 다시 쓴다. 매주 작업이 사이트를 새로 만들 때 함께 부른다.
// - <!--n:이름-->값<!--/n--> : 값 하나
// - <!-- auto:top --> ... <!-- /auto:top --> : 이번 주 가장 의외의 짝꿍 5
// - <!-- auto:facts --> ... <!-- /auto:facts --> : "숫자로 본 AI의 짝꿍" 본문 전체
import fs from 'node:fs'; import path from 'node:path'; import { josa, surprises } from '../src/render.mjs';
const reul = (w) => josa(w, '을', '를');

const d = JSON.parse(fs.readFileSync('data/matches.json')), f = d.facts;
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const [y, m, dd] = d.week.split('-').map(Number), week = `${y}년 ${m}월 ${dd}일 주`;
const pct = (a, b) => Math.round((a / b) * 100);

// 만든 페이지 수 (dist/ 가 있을 때)
let pages = null;
if (fs.existsSync('dist')) { pages = 0; const walk = (p) => { for (const x of fs.readdirSync(p)) { const q = path.join(p, x); if (fs.statSync(q).isDirectory()) walk(q); else if (x.endsWith('.html')) pages++; } }; walk('dist'); }

// 예로 드는 브랜드: 블루보틀 (없으면 그 자리는 그대로 둔다)
const ex = d.seeds.find((s) => s.name === '블루보틀');
const fx = ex?.find && ex.find.kind === 'beat' && ex.dates.find((x) => x.slug === ex.find.date);
const val = {
  ...(fx ? { exFind: `${reul(ex.name)} 말할 때 ${ex.find.vs.field} ${ex.find.vs.rank}위 ${ex.find.vs.name}(답변 ${ex.find.vs.answers}개)보다 ${fx.rank}위 ${fx.name}(${fx.answers}개)` } : {}),
  week, avgRank: f.avgRank, seeds: d.seeds.length, pairs: num(f.pairs), introduced: num(f.introduced), beat: f.beat,
  ...(pages ? { pages } : {}),
  ...(ex ? { exAnswers: ex.dates[0].answers, exDates: ((n) => [...n.slice(0, -1), josa(n.at(-1), '을', '를')].join(', '))(ex.dates.slice(0, 3).map((x) => x.name)) } : {}),
};

// 글자 폭: 한글은 2칸
const cols = (t) => [...t].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 && c !== '├' && c !== '└' && c !== '█' ? 2 : 1), 0);
const pad = (t, w) => t + ' '.repeat(Math.max(1, w - cols(t)));
const line = (label, n, withBar = true) => `${pad(label, 34)}${(withBar ? '█'.repeat(Math.max(1, Math.round((n / f.pairs) * 30))) : '').padEnd(31)}${num(n).padStart(6)}`;
const facts = `${week} 측정 데이터를 이 사이트가 직접 센 결과입니다. 사이트 첫 화면에도 같은 숫자가 나오고, 새 주마다 다시 셉니다 ([scripts/match.mjs](scripts/match.mjs)의 \`facts\`, README는 [scripts/readme.mjs](scripts/readme.mjs)가 고쳐 씀).

**${num(f.pairs)}쌍 → ${num(f.introduced)}쌍.** 좋아하는 브랜드 ${d.seeds.length}곳은 AI 답변 ${num(f.answers)}개에서 다른 브랜드와 ${num(f.pairs)}번 짝지어 나왔습니다. 규칙으로 거르고 남은 소개 상대는 ${num(f.introduced)}쌍(서로 다른 브랜드 ${num(f.unique)}곳)입니다.

\`\`\`
${line('함께 나온 짝', f.pairs)}
${line('이미 아는 사이', f.known)}
${line('소개하는 짝', f.introduced)}
${line(` ├ AI 4곳 이상이 함께 말함 ${pct(f.wide, f.introduced)}%`, f.wide, false)}
${line(' └ 실제 답변 문장을 붙임', f.quotes, false)}
\`\`\`

**분야마다 단골 짝꿍이 있습니다.** 같은 분야의 여러 브랜드에서 짝꿍 3위 안에 반복해 나온 브랜드:

${f.regulars.slice(0, 6).map((r) => `- ${r.cat}: **${r.name}** (${r.of}곳 중 ${r.n}곳)`).join('\n')}

**가장 끈끈한 짝**은 ${f.top.slice(0, 3).map((t, i) => `${josa(t.seed, '과', '와')} ${t.name}(${i ? '' : '답변 '}${t.answers}개)`).join(', ')}였습니다.`;

let s = fs.readFileSync('README.md', 'utf8'), changed = 0;
s = s.replace(/<!--n:(\w+)-->([\s\S]*?)<!--\/n-->/g, (all, k, old) => { if (!(k in val)) return all; if (String(val[k]) !== old) changed++; return `<!--n:${k}-->${val[k]}<!--/n-->`; });
const top = surprises(d).map(({ s: a, x, vs, times }, i) => `${i + 1}. AI는 **${a.name}**${reul(a.name).slice(-1)} 말할 때 ${vs.field} ${vs.rank}위 ${vs.name}(답변 ${vs.answers}개)보다 ${x.rank}위 **${x.name}**(${x.answers}개)${reul(x.name).slice(-1)} **${times}배** 더 자주 함께 말함`).join('\n');
s = s.replace(/(<!-- auto:top -->\n)[\s\S]*?(\n<!-- \/auto:top -->)/, (all, a, b) => { const next = a + top + b; if (next !== all) changed++; return next; });
s = s.replace(/(<!-- auto:facts -->\n)[\s\S]*?(\n<!-- \/auto:facts -->)/, (all, a, b) => { const next = a + facts + b; if (next !== all) changed++; return next; });
fs.writeFileSync('README.md', s);
console.log(`README: ${week}, 바뀐 곳 ${changed}`);
