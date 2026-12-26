// GenRank.com API v2에서 소개팅에 쓸 데이터를 받아 data/raw 에 저장한다.
//   node scripts/fetch.mjs [--budget 900] [--keep]
// 순서: 분야 순위 -> 좋아하는 브랜드(분야마다 순위 위쪽) 개요·관계 -> 인용할 AI 답변 -> 소개 상대 상세
// 하루 한도(1,000회)를 넘지 않도록 --budget 만큼만 부르고 멈춘다. 받은 것은 저장되어 다음 실행이 이어서 받는다.
import fs from 'node:fs';
import { SHELVES, PER_CAT, PRODUCT_CATS, EXTRA } from '../src/seeds.mjs';
import { matchSeed, fieldsOf, isBrand } from '../src/match.mjs';

const KEY = process.env.GENRANK_API_KEY;
// 키가 없으면 받지 않고 끝낸다: 저장소의 data/matches.json 으로 사이트를 만든다 (GitHub 작업에 키를 넣기 전에도 배포되게)
if (!KEY) { console.log('GENRANK_API_KEY 가 없어 새로 받지 않습니다. 저장된 데이터로 만듭니다.'); process.exit(0); }
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BUDGET = Number(arg('--budget', 900));
const RAW = 'data/raw'; fs.mkdirSync(RAW, { recursive: true });
const L = 'language=ko', q = encodeURIComponent;
let calls = 0, left = Infinity;
class OutOfBudget extends Error {}
const wait = (ms) => new Promise((f) => setTimeout(f, ms));

async function api(path, n = 0) {
  if (calls >= BUDGET || left <= 3) throw new OutOfBudget();
  calls++;
  const r = await fetch(`https://www.genrank.com/api/v2${path}`, { headers: { Authorization: `Bearer ${KEY}` } });
  const rem = Number(r.headers.get('x-quota-remaining')); if (Number.isFinite(rem)) left = rem;
  if ((r.status === 429 || r.status === 503) && n < 4) { await wait(Math.min(Number(r.headers.get('retry-after')) || 20, 90) * 1000); calls--; return api(path, n + 1); }
  if (!r.ok) throw new Error(`${path.split('?')[0]} ${r.status} ${(await r.text()).slice(0, 120)}`);
  return r.json();
}
const has = (name) => fs.existsSync(`${RAW}/${name}.json`);
const read = (name) => JSON.parse(fs.readFileSync(`${RAW}/${name}.json`));
const cache = async (name, path) => { if (has(name)) return read(name); const d = await api(path); fs.writeFileSync(`${RAW}/${name}.json`, JSON.stringify(d)); return d; };
// 분당 30회 제한: 4개씩 나란히, 사이에 잠깐 쉰다
async function pool(items, fn, n = 4) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch (e) { if (e instanceof OutOfBudget) { i = items.length; throw e; } console.error('실패', String(items[k].name ?? items[k]).slice(0, 40), e.message); } await wait(2100); }
  }));
  return out;
}

let cut = false;
async function main() {
  // 0. 새 측정 주 확인: 새 주면 주에 따라 바뀌는 응답을 지운다 (후보 상세 ent-, 검색 search- 는 남긴다)
  if (!process.argv.includes('--keep')) {
    const now = (await api(`/categories/products-food-snacks/rankings?${L}&limit=1`)).week_start;
    const had = has('week') ? read('week').week : null;
    if (had && had !== now) { for (const f of fs.readdirSync(RAW)) if (!/^(ent|search\d*)-/.test(f)) fs.rmSync(`${RAW}/${f}`); console.log(`새 주 ${now}: 다시 받습니다`); }
    fs.writeFileSync(`${RAW}/week.json`, JSON.stringify({ week: now }));
    // 저장소의 data/matches.json 이 이미 이 주라면, 받아 둔 것이 없어도 다시 받지 않는다
    const built = fs.existsSync('data/matches.json') ? JSON.parse(fs.readFileSync('data/matches.json')).week : null;
    if (built === now && !has('seeds')) { console.log(`이미 ${now} 주 데이터로 만들었습니다`); return { week: now, update: false }; }
  }
  // 1. 분야 순위
  const cats = SHELVES.flatMap((s) => s.cats);
  await pool(cats, (c) => cache(`rank-${c}`, `/categories/${c}/rankings?${L}&limit=100`));

  // 2. 좋아하는 브랜드 후보: 분야마다 순위 순서로, 분야를 번갈아 가며 (한도가 모자라도 여러 분야가 고루 채워지게)
  const queues = cats.filter((c) => has(`rank-${c}`)).map((c) => read(`rank-${c}`).rankings.slice(0, PER_CAT * 2).map((x) => ({ ...x, cat: c })));
  const order = [];
  for (let r = 0; queues.some((qq) => qq[r]); r++) for (const qq of queues) if (qq[r]) order.push(qq[r]);
  for (const name of EXTRA) {
    const found = await cache(`search20-${name}`, `/entities/search?${L}&q=${q(name)}&limit=20`).catch(() => null);
    const n = (x) => x.replace(/[\s()]/g, '').toLowerCase(), e = found?.entities.find((x) => n(x.name) === n(name));
    if (e) order.unshift({ id: e.id, name: e.name, cat: null });
  }
  const seeds = has('seeds') ? read('seeds') : [], skip = new Set(has('skip') ? read('skip') : []);
  const done = new Set(seeds.map((s) => s.id)), per = {};
  for (const s of seeds) per[s.cat] = (per[s.cat] ?? 0) + 1;
  const save = () => { fs.writeFileSync(`${RAW}/seeds.json`, JSON.stringify(seeds)); fs.writeFileSync(`${RAW}/skip.json`, JSON.stringify([...skip])); };
  try {
    for (const x of order) {
      if (done.has(x.id) || skip.has(x.id) || (x.cat && (per[x.cat] ?? 0) >= PER_CAT)) continue;
      const ov = await cache(`ov-${x.id}`, `/entities/${x.id}/overview?${L}`);
      // 브랜드 분야에서는 단일 제품을 좋아하는 브랜드로 쓰지 않는다
      if (x.cat && !PRODUCT_CATS.has(x.cat) && !isBrand(ov.entity)) { skip.add(x.id); continue; }
      await cache(`gr-${x.id}`, `/entities/${x.id}/graph?${L}&limit=80`);
      // 이 브랜드가 10위 안에 든 다른 분야의 순위도 있어야 같은 분야인지 가릴 수 있다
      for (const f of fieldsOf(ov)) await cache(`rank-${f.key}`, `/categories/${f.key}/rankings?${L}&limit=100`);
      seeds.push({ id: x.id, name: ov.entity.name, cat: x.cat }); done.add(x.id); per[x.cat] = (per[x.cat] ?? 0) + 1;
      await wait(1500);
    }
  } catch (e) { if (!(e instanceof OutOfBudget)) throw e; cut = true; console.log('한도까지 받았습니다. 다음에 이어서 받습니다.'); }
  save();

  // 3. 인용할 AI 답변: 브랜드마다 대표 질문 3개 (질문마다 한도 1회)
  const slugs = [...new Set(seeds.flatMap((s) => (read(`ov-${s.id}`).questions ?? []).filter((x) => x.status === 'active').slice(0, 3).map((x) => x.slug)))].filter((x) => !has(`q-${x}`));
  try {
    for (let i = 0; i < slugs.length; i += 20) {
      const part = slugs.slice(i, i + 20);
      if (calls + part.length > BUDGET) throw new OutOfBudget();
      const d = await api(`/questions/results?${L}&slugs=${part.map(q).join(',')}`); calls += part.length - 1;
      for (const x of d.results) fs.writeFileSync(`${RAW}/q-${x.question.slug}.json`, JSON.stringify(x));
    }
  } catch (e) { if (!(e instanceof OutOfBudget)) throw e; }

  // 4. 소개 상대 상세(종류, 설명, 사이트): 브랜드마다 앞쪽 후보 10명
  const rankings = Object.fromEntries(fs.readdirSync(RAW).filter((f) => f.startsWith('rank-')).map((f) => [f.slice(5, -5), JSON.parse(fs.readFileSync(`${RAW}/${f}`))]));
  const cand = [...new Set(seeds.flatMap((s) => matchSeed({ seed: s, ov: read(`ov-${s.id}`), graph: read(`gr-${s.id}`), rankings, results: [], max: 10 }).dates.map((d) => d.id)))].filter((id) => !has(`ent-${id}`));
  try { await pool(cand, (id) => cache(`ent-${id}`, `/entities/${id}?${L}`)); } catch (e) { if (!(e instanceof OutOfBudget)) throw e; }

  const missQ = slugs.filter((x) => !has(`q-${x}`)).length, missE = cand.filter((id) => !has(`ent-${id}`)).length;
  console.log(`좋아하는 브랜드 ${seeds.length}곳 | 못 받은 답변 ${missQ}, 상대 상세 ${missE} | 이번 호출 ${calls}회, 오늘 남은 한도 ${left}`);
  // 다 받았을 때만 사이트 데이터를 새로 만든다 (덜 받은 채로 만들면 브랜드가 줄어든다)
  return { week: has('week') ? read('week').week : null, update: !cut && missQ === 0 && missE === 0 };
}
// 받기 결과를 data/status.json 에 남긴다. 실패해도 지난 주 데이터로 사이트를 만들 수 있게 0으로 끝낸다.
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const why = (e) => /429|quota|limit/i.test(e.message) ? '한도 초과' : /401|403/.test(e.message) ? '열쇠 오류' : /fetch failed|ENOTFOUND|ECONN|timeout/i.test(e.message) ? '연결 실패' : 'API 오류';
main().then((r) => { fs.writeFileSync('data/status.json', JSON.stringify({ ok: true, ...r })); if (r && !r.update) console.log('이번에는 사이트 데이터를 바꾸지 않습니다'); })
  .catch((e) => {
    // 오늘 한도를 다 썼으면 실패로 적지 않는다: 받은 데이터는 그대로고, 내일 이어서 확인한다
    if (e instanceof OutOfBudget) { console.log(`오늘 API 한도를 다 써서 내일 다시 확인합니다 (남은 한도 ${left})`); return; }
    console.error('받기 실패:', e.message || e.name); fs.writeFileSync('data/status.json', JSON.stringify({ ok: false, date: today, reason: why(e) }));
  });
