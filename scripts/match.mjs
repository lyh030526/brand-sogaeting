// data/raw 의 API 응답으로 data/matches.json 을 만든다. API를 부르지 않는다.
// - 좋아하는 브랜드마다 큰 탭(shelf)과 GenRank 소분류(cat)를 정한다
// - data/history/{주}.json 에 그 주의 소개 상대를 남기고, 지난주에 없던 상대는 isNew 로 표시한다
import fs from 'node:fs'; import { matchSeed } from '../src/match.mjs'; import { SHELVES, CAT_SHELF } from '../src/seeds.mjs';
const RAW = 'data/raw', read = (f) => JSON.parse(fs.readFileSync(`${RAW}/${f}`));
const has = (f) => fs.existsSync(`${RAW}/${f}`);
const seeds = read('seeds.json'), rankings = {}, ents = {};
for (const f of fs.readdirSync(RAW)) if (f.startsWith('ent-')) { const e = read(f).entity; ents[e.id] = e; }
for (const f of fs.readdirSync(RAW)) if (f.startsWith('rank-')) rankings[f.slice(5, -5)] = read(f);
const catName = {};
for (const [k, r] of Object.entries(rankings)) catName[k] = r.category?.name_ko ?? k;

let out = seeds.filter((s) => has(`ov-${s.id}.json`) && has(`gr-${s.id}.json`)).map((seed) => {
  const ov = read(`ov-${seed.id}.json`), graph = read(`gr-${seed.id}.json`);
  const results = (ov.questions ?? []).map((q) => `q-${q.slug}.json`).filter(has).map(read);
  const m = matchSeed({ seed, ov, graph, rankings, results, ents });
  // 첫 화면 분류: 수집할 때 고른 분야, 없으면 이 브랜드가 가장 높이 오른 '탭 안의' 분야
  const mine = (ov.categories ?? []).filter((c) => c.level === 3 && c.rank && CAT_SHELF[c.key]).sort((a, b) => a.rank - b.rank);
  const cat = seed.cat && CAT_SHELF[seed.cat] ? seed.cat : mine[0]?.key;
  return cat ? { ...m, cat, catName: catName[cat] ?? cat, shelf: CAT_SHELF[cat] } : null;
}).filter((m) => m && m.dates.length >= 3);
// 같은 브랜드가 두 번 들어가지 않게
out = out.filter((m, i) => out.findIndex((x) => x.slug === m.slug) === i);

const week = out[0]?.week;
fs.mkdirSync('data/history', { recursive: true });
const prevWeek = fs.readdirSync('data/history').map((f) => f.slice(0, -5)).filter((w) => w < week).sort().at(-1);
const prev = prevWeek ? JSON.parse(fs.readFileSync(`data/history/${prevWeek}.json`)) : null;
for (const m of out) {
  const before = prev?.[m.slug];
  m.isNew = !!prev && !before;
  for (const d of m.dates) d.isNew = !!before && !before.includes(d.slug);
}
fs.writeFileSync(`data/history/${week}.json`, JSON.stringify(Object.fromEntries(out.map((m) => [m.slug, m.dates.map((d) => d.slug)]))));

// 분야 목록 (탭 순서, 소분류 순서는 seeds.mjs 그대로)
const cats = SHELVES.flatMap((s) => s.cats).map((k) => ({ key: k, name: catName[k] ?? k, shelf: CAT_SHELF[k] }))
  .filter((c) => out.some((m) => m.cat === c.key));
// 데이터에서 찾은 것: 새 주마다 다시 센다 (README와 첫 화면에 쓴다)
const facts = (() => {
  let pairs = 0, answers = 0;
  for (const s of seeds) if (has(`gr-${s.id}.json`)) for (const c of read(`gr-${s.id}.json`).co_mentions ?? []) { pairs++; answers += c.answers; }
  const D = out.flatMap((m) => m.dates), q = D.filter((x) => x.quote);
  // 단골 짝꿍: 좋아하는 브랜드가 3곳 이상인 분야에서, 가장 많은 브랜드의 짝꿍 3위 안에 든 브랜드
  const regulars = cats.map((c) => {
    const L = out.filter((m) => m.cat === c.key);
    if (L.length < 3) return null;
    const cnt = {}, slug = {}; for (const m of L) for (const x of m.dates.slice(0, 3)) { cnt[x.name] = (cnt[x.name] ?? 0) + 1; slug[x.name] = x.slug; }
    const [name, n] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    return { cat: c.name, key: c.key, name, slug: slug[name], n, of: L.length };
  }).filter((r) => r && r.n >= 2).sort((a, b) => b.n / b.of - a.n / a.of || b.of - a.of);
  return {
    pairs, answers, introduced: D.length, unique: new Set(D.map((x) => x.slug)).size, known: out.reduce((n, m) => n + m.known.length, 0),
    avgRank: Math.round(D.reduce((n, x) => n + x.rank, 0) / D.length), wide: D.filter((x) => x.surfaces >= 4).length,
    quotes: q.length, quotesBoth: q.filter((x) => x.quote.both).length, regulars,
    // 발견: 덜 알려진 짝꿍을 분야 10위 안의 유명 브랜드보다 더 자주 함께 말한 좋아하는 브랜드 수
    beat: out.filter((m) => m.find?.kind === 'beat').length, seeds: out.length,
    top: out.flatMap((m) => m.dates.map((x) => ({ seed: m.name, name: x.name, answers: x.answers }))).sort((a, b) => b.answers - a.answers).slice(0, 5),
  };
})();
fs.writeFileSync('data/matches.json', JSON.stringify({ week, prevWeek: prevWeek ?? null, facts, shelves: [...new Set(cats.map((c) => c.shelf))], cats, seeds: out }, null, 1));
for (const c of cats) console.log(c.shelf, '>', c.name, ':', out.filter((m) => m.cat === c.key).map((m) => m.name).join(', '));
console.log(`소개 가능한 브랜드 ${out.length}/${seeds.length}, 인용 ${out.flatMap((m) => m.dates).filter((d) => d.quote).length}/${out.flatMap((m) => m.dates).length}`);
