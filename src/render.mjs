// 서버(빌드)와 브라우저가 함께 쓰는 화면 조각. 모든 문자열은 esc()를 거친다.
export const GEN = 'https://www.genrank.com';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enc = encodeURIComponent;
// 조사: 받침이 있으면 앞의 것(과, 을), 없으면 뒤의 것(와, 를). 괄호 속 영어 이름은 보지 않는다.
export function josa(word, withJong, without) {
  const w = String(word).replace(/\s*\([^)]*\)\s*$/, '').trim(), c = w.at(-1) ?? '';
  const code = c.charCodeAt(0) - 0xac00;
  let jong;
  if (code >= 0 && code <= 11171) jong = code % 28 !== 0 && !(withJong === '으로' && code % 28 === 8);
  else if (/\d/.test(c)) jong = '013678'.includes(c);
  else jong = !/[aeiouyw]$/i.test(w);
  return word + (jong ? withJong : without);
}
const wa = (w) => josa(w, '과', '와'), reul = (w) => josa(w, '을', '를');
export const gEntity = (slug) => `${GEN}/ko-kr/e/${enc(slug)}`;
export const gQuestion = (slug) => `${GEN}/ko-kr/q/${enc(slug)}`;
export const gCategory = (key) => `${GEN}/ko-kr/c/${enc(key)}`;
export const weekText = (w) => { const [y, m, d] = String(w).split('-').map(Number); return y ? `${y}년 ${m}월 ${d}일 주` : ''; };
const shortWeek = (w) => { const [, m, d] = String(w).split('-').map(Number); return m ? `${m}월 ${d}일 주` : ''; };
const ext = (href, text, cls = '') => `<a href="${esc(href)}" target="_blank" rel="noopener"${cls ? ` class="${cls}"` : ''}>${text}</a>`;
export const source = (week) => `${ext(`${GEN}/ko-kr`, '출처: GenRank.com')} · ${esc(weekText(week))} 측정`;
// 지난 받기가 실패했을 때: 언제, 왜, 지금 보이는 것은 어느 주인지
const shortDate = (s) => { const [, m, d] = String(s).split('-').map(Number); return m ? `${m}월 ${d}일` : ''; };
// 지난 측정 주가 10일 넘게 지났는데 새 답변을 못 받았을 때만 알린다 (잠깐의 오류로 겁주지 않게)
const daysBetween = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
export const stale = (d) => d.status && !d.status.ok && daysBetween(d.status.date, d.week) > 10 ? `<p class="warn" role="status">${esc(shortDate(d.status.date))}에 새 AI 답변을 못 받았어요(${esc(d.status.reason)}). ${esc(weekText(d.week))} 답변으로 보여 드려요.</p>` : '';

const mapUrl = (name) => `https://map.kakao.com/link/search/${enc(name)}`;
const shopUrl = (name) => `https://search.shopping.naver.com/search/all?query=${enc(name)}`;
const STORE_SHELVES = new Set(['패션', '뷰티', '커피', '리빙', '아웃도어']);
export const hasStores = (seed) => STORE_SHELVES.has(seed.shelf);
const I = {
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  yes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 9l5-5 5 5M5 14v6h14v-6"/></svg>',
};
const top = (href, title, right = '') => `<header class="bar"><a class="ico" href="${esc(href('home'))}" aria-label="처음으로">${I.back}</a><p class="bt">${title}</p>${right}</header>`;
const rules = (week, d) => `${d ? stale(d) : ''}<details class="rules"><summary>소개 규칙과 출처</summary>
<p>소개 규칙은 브랜드 소개팅이 정했어요. 같은 분야 순위 100위 안에서, 10위 안의 유명한 브랜드는 빼고, 최근 4주 AI 답변에 2번 이상 함께 나온 브랜드를 많이 나온 순서로 골랐어요.</p>
<p>함께 나왔다는 것은 AI가 같은 답변에서 말했다는 뜻이에요. 비슷하다거나 더 좋다는 뜻은 아니에요.</p></details>
<p class="src">${source(week)}</p>`;

// 소개 카드 하나. seed는 좋아하는 브랜드, d는 소개 상대.
export function card(seed, d, i, total, href) {
  const q = d.quote;
  return `<article class="card" data-slug="${esc(d.slug)}" data-i="${i}" aria-label="${i + 1}번째 소개: ${esc(d.name)}">
<div class="who"><div><p class="tag">${d.isNew ? '<em class="new">이번 주 새 짝꿍</em>' : ''}${ext(gCategory(d.fieldKey), `${esc(d.field)} ${d.rank}위`)}</p>
<h2><a href="${esc(href('pair', seed.slug, d.slug))}">${esc(d.name)}</a></h2></div></div>
${d.about ? `<p class="about">${esc(d.about)}</p>` : ''}
<p class="met"><span><b>AI 답변 ${d.answers}개</b>에서 ${esc(wa(seed.name))} 함께 나왔어요</span><small>최근 ${seed.weeks}주, AI 서비스 ${d.surfaces}곳</small></p>
${q ? `<figure class="say"><figcaption>${esc(q.model)}</figcaption><blockquote>${esc(q.text)}</blockquote>
<p class="q">질문 ${ext(gQuestion(q.qslug), esc(q.question))}${q.both ? '' : ` · 이 답변엔 ${esc(seed.name)} 이야기가 없어요`}</p></figure>` : ''}
<p class="more">${hasStores(seed) ? ext(mapUrl(d.name), `${I.map}가까운 매장`, 'pill') : ext(shopUrl(d.name), `${I.cart}온라인에서 사기`, 'pill')}${ext(gEntity(d.slug), `GenRank에서 자세히 ${I.out}`, 'pill')}</p>
</article>`;
}

export function home(d, href) {
  const groups = [...new Set(d.seeds.map((s) => s.group))];
  // 첫 화면 예시 카드 = 발견 머리기사: 스타벅스를 좋아한다면 투썸 (없으면 블루보틀, 그다음 아무 발견)
  const pick = (n) => d.seeds.find((y) => y.name === n && y.find?.kind === 'beat');
  const ex = pick('스타벅스') ?? pick('블루보틀') ?? d.seeds.find((y) => y.find?.kind === 'beat') ?? d.seeds[0];
  const x = (ex.find && ex.dates.find((y) => y.slug === ex.find.date)) ?? ex.dates[0];
  const vs = ex.find?.kind === 'beat' ? ex.find.vs : null, times = vs ? Math.floor((x.answers / vs.answers) * 10) / 10 : 0;
  return `<main class="home">
<section class="hero"><div class="in">
<p class="logo">브랜드 소개팅</p>
<h1>좋아하는 브랜드의<br>AI 짝꿍을 소개해 드려요</h1>
<p class="lead">늘 사던 브랜드가 질릴 때, 광고 말고 AI 답변에서 다음 브랜드를 찾아요. AI 6곳이 내 브랜드와 함께 꺼낸 덜 알려진 곳을 한 장씩 소개해요.</p></div>
<div class="demo"><div class="ghost g2"></div><div class="ghost g1"></div>
<a class="mini" href="${esc(href('seed', ex.slug))}"><p class="tag">${esc(reul(ex.name))} 좋아한다면 · ${esc(x.field)} ${x.rank}위</p><div class="who"><b>${esc(x.name)}</b></div>
<p class="met"><span><b>AI 답변 ${x.answers}개</b>에서 ${esc(josa(ex.name, '과', '와'))} 함께 나왔어요</span></p>${vs ? `<p class="vs">${esc(vs.field)} ${vs.rank}위 ${esc(vs.name)}보다 <em>${times}배</em> 더 자주</p>` : ''}<div class="mb"><span>${I.x}</span><span class="y">${I.yes}</span></div><span class="go">${esc(ex.name)} 소개팅 시작 →</span></a></div>
<div class="hact">${vs ? `<p class="hs">좋아하는 브랜드 <b>${d.facts.seeds}곳 중 ${d.facts.beat}곳</b>이 이래요. AI는 순위표의 유명한 곳보다 덜 알려진 짝꿍을 더 자주 함께 말해요.</p>` : ''}
<div class="ctas"><a class="cta" href="#pick">브랜드 고르기</a><a class="cta2" href="#quiz">이번 주 퀴즈</a></div>
${weekly(d)}</div>
<p class="demo-src">예시 출처: ${ext(gEntity(ex.slug), esc(ex.name))}와 ${ext(gEntity(x.slug), esc(x.name))}의 GenRank.com 페이지${x.quote ? ` · 함께 나온 ${ext(gQuestion(x.quote.qslug), 'GenRank 질문')}` : ''} · ${esc(shortWeek(d.week))} 측정</p>
</section>
<section class="when"><h2>이럴 때 열어 보세요</h2>${moments(d, href)}</section>
${topList(d, href)}
<section class="mine" hidden><h2>이어서 하기</h2><ul></ul><a class="pill" href="${esc(href('me'))}">내 짝꿍 모아 보기</a></section>
<section class="pick" id="pick"><h2>누구를 좋아하세요?</h2>
<label class="find" for="find">${I.search}<input id="find" type="search" placeholder="브랜드 이름 찾기" autocomplete="off"></label>
<div class="tabs" role="tablist" aria-label="분류"><button type="button" role="tab" aria-selected="true" data-g="">전체</button>${d.shelves.map((g) => `<button type="button" role="tab" aria-selected="false" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
${d.cats.map((c) => `<section class="cat" data-g="${esc(c.shelf)}"><h3><span>${esc(c.shelf)}</span><a href="${esc(href('cat', c.key))}">${esc(c.name)}</a></h3>${ext(gCategory(c.key), `GenRank ${esc(c.name)} 순위 ${I.out}`, 'gr')}
<ul class="seeds">${d.seeds.filter((x) => x.cat === c.key).map((x) => `<li data-n="${esc(x.name)}" data-slug="${esc(x.slug)}"><a href="${esc(href('seed', x.slug))}"><b>${esc(x.name)}</b><span class="to">${x.dates.slice(0, 3).map((y) => esc(y.name)).join(', ')}${x.dates.length > 3 ? ` 외 ${x.dates.length - 3}곳` : ''}${x.isNew ? ' · 새로' : ''}</span>${I.arrow ?? ''}</a></li>`).join('')}</ul></section>`).join('')}
<p class="none" hidden>찾는 브랜드가 아직 없어요. 같은 분야의 다른 브랜드를 골라 보세요. 브랜드는 매주 늘어나요.</p>
<noscript><p class="note">자바스크립트가 꺼져 있어 찾기와 탭은 안 돼요. 아래 목록에서 바로 고를 수 있어요.</p></noscript>
</section>
${quiz(d, href)}
${facts(d)}
<section class="how"><h2>이렇게 골라요</h2><ol>
<li><b>AI 답변 모으기</b><span>GenRank.com이 매주 AI 6곳에 묻고 답을 모아요.</span></li>
<li><b>함께 나온 브랜드 찾기</b><span>내 브랜드와 같은 답변에 나온 브랜드를 세요.</span></li>
<li><b>유명한 곳은 빼기</b><span>분야 10위 안은 이미 아는 사이라 빼고 소개해요.</span></li>
<li><b>가까운 매장 찾기</b><span>고른 브랜드의 가장 가까운 매장을 내 위치에서 카카오맵으로 찾아 한 지도에 보여 줘요.</span></li></ol>
${rules(d.week, d)}</section>
</main>`;
}

// 첫 화면 한 줄 발견: 순위표와 AI의 짝이 다르다는 걸 바로 보여 준다
// 이번 주 가장 의외의 짝꿍: 분야 순위가 높은 유명 브랜드보다 덜 알려진 짝꿍을 몇 배 더 자주 함께 말했나 (유명 쪽 답변 5개 이상만)
export function surprises(d, n = 5) {
  return d.seeds.filter((s) => s.find?.kind === 'beat' && s.find.vs.answers >= 5).map((s) => {
    const x = s.dates.find((y) => y.slug === s.find.date);
    return x && { s, x, vs: s.find.vs, times: Math.floor((x.answers / s.find.vs.answers) * 10) / 10 };
  }).filter(Boolean).sort((a, b) => b.times - a.times || b.x.rank - a.x.rank).slice(0, n);
}
function topList(d, href) {
  const L = surprises(d);
  if (!L.length) return '';
  return `<section class="top" id="top"><p class="eye">이번 주 가장 의외의 짝꿍 · ${esc(weekText(d.week))}</p>
<h2>AI는 유명한 1위보다<br>이 브랜드를 더 자주 함께 말했어요</h2>
<ol>${L.map(({ s, x, vs, times }, i) => `<li><span class="rk">${i + 1}</span><div><p class="ln">AI는 ${ext(gEntity(s.slug), esc(reul(s.name)))} 말할 때</p>
<p class="hd">${esc(vs.field)} ${vs.rank}위 ${ext(gEntity(vs.slug), esc(vs.name))}보다 ${x.rank}위 ${ext(gEntity(x.slug), `<b>${esc(reul(x.name))}</b>`)} <em>${times}배</em> 더 자주</p>
<p class="sm">AI 답변 ${x.answers}개 대 ${vs.answers}개 · <a href="${esc(href('seed', s.slug))}">${esc(s.name)} 소개팅 보기 →</a></p></div></li>`).join('')}</ol>
<p class="tshare-row"><button type="button" class="pill tshare" hidden>${I.share ?? ''}이 순위 친구에게 보내기</button><span class="tmsg" role="status"></span></p>
<p class="src">${source(d.week)} · 매주 측정이 바뀌면 순위도 바뀌어요</p></section>`;
}

// 다시 올 이유: 매주 바뀌는 것을 첫 화면에 날짜와 함께
function weekly(d) {
  const [y, m, dd] = String(d.week).split('-').map(Number);
  const nx = y ? new Date(Date.UTC(y, m - 1, dd + 7)) : null;
  const fresh = d.seeds.reduce((n, s) => n + s.dates.filter((x) => x.isNew).length, 0);
  return `<p class="weekly"><b>${fresh ? `이번 주 새 짝꿍 ${fresh}곳` : '매주 새로 바뀌어요'}</b><span>지금은 ${esc(shortWeek(d.week))} AI 답변. ${nx ? `${nx.getUTCMonth() + 1}월 ${nx.getUTCDate()}일 주` : '다음 주'} 측정이 나오면 짝꿍·퀴즈·<a href="#top">가장 의외의 짝꿍 순위</a>가 바뀌고, 새로 온 상대에 "이번 주 새 짝꿍" 표시가 붙어요.</span></p>`;
}

// 이럴 때 열어 보세요: 쓰는 사람이 이 서비스를 여는 순간
const MOMENTS = [
  ['블루보틀', '주말에 늘 가던 카페 말고 새로운 곳을 가 보고 싶을 때'],
  ['라운드랩', '쓰던 스킨케어를 다 써 가는데 다음 걸 못 정했을 때'],
  ['헬리녹스', '캠핑 장비를 하나 더 사려는데 늘 보던 브랜드만 보일 때'],
];
function moments(d, href) {
  const L = MOMENTS.map(([n, t]) => [d.seeds.find((s) => s.name === n), t]).filter(([s]) => s);
  return L.length ? `<ul class="moments" aria-label="이럴 때 열어 보세요">${L.map(([s, t]) => `<li><a href="${esc(href('seed', s.slug))}"><span>${esc(t)}</span><b>${esc(s.name)} 짝꿍 보기 →</b></a></li>`).join('')}</ul>` : '';
}

// 발견 한 줄: 순위표만 봐서는 모르는 사실 (src/match.mjs findOf)
export function findLine(s) {
  const f = s.find, x = f && s.dates.find((y) => y.slug === f.date);
  if (!x) return '';
  const v = f.vs, me = ext(gEntity(x.slug), `${esc(x.field)} ${x.rank}위 ${esc(reul(x.name))}`), them = ext(gEntity(v.slug), `${esc(v.field)} ${v.rank}위 ${esc(v.name)}`);
  return f.kind === 'beat'
    ? `<p class="disc"><b>발견</b><span>AI는 ${esc(reul(s.name))} 말할 때 ${them}보다 ${me} 더 자주 함께 꺼냈어요(최근 4주 답변 ${x.answers}개 대 ${v.answers}개). 순위표만 보면 알 수 없는 사실이에요.</span></p>`
    : `<p class="disc"><b>발견</b><span>AI가 ${esc(wa(s.name))} 가장 자주 함께 말한 건 ${them}(답변 ${v.answers}개)지만, 덜 알려진 곳 중에선 ${me} 가장 자주 꺼냈어요(${x.answers}개).</span></p>`;
}

// 이번 주 짝꿍 퀴즈: 덜 알려진 짝꿍과 유명한 브랜드 중 AI가 누구를 더 자주 함께 말했을까
export function quizItems(d, n = 5) {
  // 분야 1~3위처럼 누구나 아는 브랜드와 견줄 때 가장 놀랍다
  const ok = d.seeds.filter((s) => s.find && s.find.vs.answers >= 5 && s.dates.some((x) => x.slug === s.find.date))
    .sort((a, b) => (a.name === '블루보틀' ? -1 : b.name === '블루보틀' ? 1 : 0) || a.find.vs.rank - b.find.vs.rank || b.find.vs.answers - a.find.vs.answers);
  const out = [];
  for (const sh of d.shelves) { const s = ok.find((x) => x.shelf === sh && !out.includes(x)); if (s) out.push(s); }
  for (const s of ok) if (out.length < n && !out.includes(s)) out.push(s);
  out.sort((a, b) => (b.name === '블루보틀') - (a.name === '블루보틀'));
  return out.slice(0, n).map((s, i) => {
    const x = s.dates.find((y) => y.slug === s.find.date), v = s.find.vs;
    const a = { slug: x.slug, name: x.name, label: `${x.field} ${x.rank}위`, answers: x.answers }, b = { slug: v.slug, name: v.name, label: `${v.field} ${v.rank}위`, answers: v.answers };
    const right = a.answers > b.answers ? a : b;
    return { seed: s, opts: i % 2 ? [a, b] : [b, a], right };
  });
}
export function quiz(d, href) {
  const Q = quizItems(d);
  if (Q.length < 3) return '';
  return `<section class="quiz" id="quiz"><p class="eye">이번 주 짝꿍 퀴즈 · ${esc(weekText(d.week))}</p>
<h2>AI는 누구와<br>더 자주 함께 말할까요?</h2>
<p class="sub">순위가 높은 쪽일까요? ${Q.length}문제, AI 답변이 바뀌면 문제도 바뀌어요.</p>
<ol class="qs">${Q.map(({ seed, opts, right }) => {
    const wrong = opts.find((o) => o !== right);
    return `<li class="qz" data-a="${esc(right.slug)}"><p class="qq">AI가 <b>${esc(reul(seed.name))}</b> 말할 때 더 자주 함께 꺼낸 브랜드는?</p>
<div class="opts">${opts.map((o) => `<button type="button" data-s="${esc(o.slug)}" hidden><b>${esc(o.name)}</b><small>${esc(o.label)}</small></button>`).join('')}</div>
<details class="ans"><summary>정답 보기</summary><p><b>${esc(right.name)}</b>(${esc(right.label)})예요. 최근 4주 AI 답변 ${right.answers}개에서 ${esc(wa(seed.name))} 함께 나왔고, ${esc(wrong.name)}(${esc(wrong.label)})는 ${wrong.answers}개였어요.</p>
<p class="go">${ext(gEntity(right.slug), `GenRank에서 ${esc(right.name)} ${I.out}`, 'pill')}<a class="pill" href="${esc(href('seed', seed.slug))}">${esc(seed.name)} 소개팅 하기</a></p></details></li>`;
  }).join('')}</ol>
<div class="qres" hidden><p aria-live="polite"></p><button type="button" class="qshare">${I.share}결과 보내기</button></div>
</section>`;
}

// 데이터에서 찾은 것: 숫자는 scripts/match.mjs 가 새 주마다 다시 센다
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export function facts(d) {
  const f = d.facts;
  if (!f) return '';
  const pct = (a, b) => Math.round((a / b) * 100);
  return `<section class="facts"><p class="eye">데이터에서 찾은 것 · ${esc(weekText(d.week))}</p>
<h2>좋아하는 브랜드 <span class="n">${f.seeds}</span>곳 중 <span class="n">${f.beat}</span>곳은<br>순위표와 AI의 짝이 달라요</h2>
<p class="big">AI는 이 ${f.beat}곳을 말할 때, 분야 10위 안의 유명한 브랜드보다 <b>덜 알려진 짝꿍</b>을 더 자주 함께 꺼냈어요. 순위표만 보면 알 수 없는 관계예요. 그래서 AI가 함께 말한 ${num(f.pairs)}쌍 중 ${num(f.introduced)}쌍만 골라 소개해요.</p>
<dl class="stats"><div><dt>이미 아는 사이라 뺀 짝</dt><dd>${num(f.known)}<small>쌍</small></dd></div><div><dt>소개하는 짝꿍의 평균 분야 순위</dt><dd>${f.avgRank}<small>위</small></dd></div><div><dt>AI 4곳 이상이 함께 말한 짝</dt><dd>${pct(f.wide, f.introduced)}<small>%</small></dd></div></dl>
<h3>분야마다 단골 짝꿍이 있어요</h3>
<ul class="regs">${f.regulars.slice(0, 5).map((r) => `<li><b>${r.slug ? ext(gEntity(r.slug), esc(r.name)) : esc(r.name)}</b><span>${esc(r.cat)} 브랜드 ${r.of}곳 중 ${r.n}곳의 짝꿍 3위 안</span></li>`).join('')}</ul>
</section>`;
}

export function seedPage(d, s, href) {
  // 빈 결과: 이번 주 짝꿍이 없으면 빈 카드 대신 이유와 다음 할 일을 알린다 (보통은 match.mjs에서 3곳 미만인 브랜드를 빼 둔다)
  if (!s.dates?.length) return `<main class="seed"><section class="done"><h1>이번 주엔 ${esc(s.name)}의 짝꿍이 없어요</h1><p class="note" role="status">${esc(shortWeek(d.week))} AI 답변에서 ${esc(reul(s.name))} 함께 말한 덜 알려진 브랜드를 찾지 못했어요. 다음 측정 주에 다시 찾아요.</p><a class="cta" href="${esc(href('home'))}#pick">다른 브랜드 고르기</a><p class="src">${source(d.week)}</p></section></main>`;
  return `<main class="seed" data-seed="${esc(s.slug)}" data-week="${esc(s.week)}">
${top(href, `<b>${esc(s.name)}</b>의 소개팅`, `<span class="cnt" aria-live="polite">${s.dates.length}곳</span>`)}
<div class="prog" aria-hidden="true">${s.dates.map(() => '<i></i>').join('')}</div>
<noscript><p class="note">자바스크립트가 꺼져 있어 카드가 한 번에 모두 보여요. 넘기기와 저장은 안 되고, 링크는 모두 열려요.</p></noscript>
<h1 class="sr">${esc(reul(s.name))} 좋아하는 분께 소개할 브랜드 ${s.dates.length}곳</h1>
${findLine(s)}
<p class="wait" role="status"><span class="w1">카드를 준비하고 있어요…</span><span class="w2">생각보다 오래 걸려요. 인터넷이 느리면 새로고침해 보세요. 아래에 카드를 모두 펼쳐 두었어요.</span></p>
<ol class="deck">${s.dates.map((x, i) => `<li>${card(s, x, i, s.dates.length, href)}</li>`).join('')}</ol>
<div class="act" hidden><button type="button" class="back" aria-label="이전 카드" disabled><i>${I.undo}</i><span>이전</span></button><button type="button" class="no"><i>${I.x}</i><span>다음</span></button><button type="button" class="yes"><i>${I.yes}</i><span>만나볼래요</span></button></div>
<p class="hint" hidden>카드를 옆으로 밀어도 돼요</p>
<section class="done" hidden tabindex="-1"></section>
<div class="tail">${s.known.length ? `<div class="known"><p><b>이미 아는 사이라 뺐어요</b>유명한 1~10위는 GenRank.com에서 AI가 어떻게 말하는지 볼 수 있어요</p><ul>${[...s.known].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)).map((k) => `<li>${ext(gEntity(k.slug), `<b>${esc(k.name)}</b>${k.rank ? `<small>${esc(k.field ?? '')} ${k.rank}위</small>` : ''}${I.out}`)}</li>`).join('')}</ul></div>` : ''}${rules(s.week, d)}</div>
<p class="toast" role="status" hidden></p>
</main>`;
}

export function pairPage(d, s, x, href) {
  const i = s.dates.indexOf(x);
  return `<main class="pair">
${top(href, `<b>${esc(s.name)}</b>의 소개팅`)}
<h1>${esc(reul(s.name))} 좋아한다면</h1>
${card(s, x, i, s.dates.length, href)}
<a class="cta wide" href="${esc(href('seed', s.slug))}">${esc(s.name)} 소개팅 처음부터 하기</a>
<div class="tail">${rules(s.week, d)}</div>
</main>`;
}

// 끝 화면: 만나볼래요 누른 브랜드와 바로 할 일
export function done(s, picks, { shared = false } = {}, href) {
  const list = s.dates.filter((x) => picks.includes(x.slug));
  const title = shared && !list.length ? '친구가 고른 짝꿍이 이번 주 목록에 없어요' : shared ? `친구가 고른 ${s.name}의 짝꿍` : list.length ? `${list.length}곳과 연결됐어요` : '이번엔 마음에 드는 상대가 없었어요';
  const sub = shared && !list.length ? 'AI 답변이 바뀌어 상대가 달라졌을 수 있어요. 이번 주 소개팅을 직접 해 보세요.' : shared ? `${reul(s.name)} 좋아하는 친구가 만나보고 싶어 한 브랜드예요.` : list.length ? '검색해서 먼저 구경해 보세요.' : '다른 브랜드로 다시 해 보세요.';
  return `<div class="dh"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>
${list.length && !shared && hasStores(s) ? `<div class="next" hidden><button type="button" class="mapbtn">${I.map}고른 곳 가까운 매장 지도</button><div class="kmap" hidden></div><p class="mapmsg" role="status" hidden></p><ol class="near" hidden></ol><small>내 위치에서 고른 브랜드마다 가장 가까운 매장을 카카오맵으로 찾아요</small></div>` : ''}
${list.length ? `<ul class="picked">${list.map((x) => `<li data-slug="${esc(x.slug)}"><div class="ph"><span class="pn"><b>${esc(x.name)}</b><small>${esc(x.field)} ${x.rank}위</small></span>${shared ? '' : `<button type="button" class="del" aria-label="${esc(x.name)} 짝꿍에서 빼기">빼기</button>`}</div><span class="go">${ext(`https://search.naver.com/search.naver?query=${enc(x.name)}`, `${I.search}<span>검색</span>`, 'pill')}${hasStores(s) ? ext(mapUrl(x.name), `${I.map}<span>매장</span>`, 'pill') : ext(shopUrl(x.name), `${I.cart}<span>사기</span>`, 'pill')}${ext(gEntity(x.slug), 'GenRank', 'pill')}</span></li>`).join('')}</ul>` : ''}
<div class="row">${list.length && !shared ? `<button type="button" class="share">${I.share}친구에게 보내기</button>` : ''}${!shared ? `<button type="button" class="prev">${I.undo}마지막 카드로 돌아가기</button>` : ''}<button type="button" class="again">${shared ? '나도 해 보기' : '처음부터 다시'}</button><a class="btn" href="${esc(href('home'))}">다른 브랜드 고르기</a></div>`;
}

// 분야 페이지: 그 분야 브랜드와 발견, 단골 짝꿍, 그 분야 질문
export function catPage(d, c, href) {
  const L = d.seeds.filter((s) => s.cat === c.key), reg = d.facts?.regulars?.find((r) => r.key === c.key), qs = questionsOf(d).filter((q) => q.cats.has(c.key));
  return `<main class="catp">
${top(href, `<b>${esc(c.name)}</b>`)}
<p class="eye">${esc(c.shelf)} · ${esc(weekText(d.week))}</p>
<h1>${esc(c.name)} 브랜드의 AI 짝꿍</h1>
<p class="lead">${esc(c.name)} 브랜드 ${L.length}곳을 AI가 말할 때 함께 꺼낸 덜 알려진 브랜드예요. ${ext(gCategory(c.key), `GenRank ${esc(c.name)} 순위 보기 ${I.out}`)}</p>
${reg ? `<p class="disc"><b>단골</b><span>${ext(gEntity(reg.slug), esc(reg.name))}: ${esc(c.name)} 브랜드 ${reg.of}곳 중 ${reg.n}곳의 짝꿍 3위 안에 들었어요.</span></p>` : ''}
<ul class="cl">${L.map((s) => `<li><h2><a href="${esc(href('seed', s.slug))}">${esc(s.name)}</a></h2><p class="pk">짝꿍 ${s.dates.slice(0, 4).map((x) => `<a href="${esc(href('pair', s.slug, x.slug))}">${esc(x.name)}</a>`).join(', ')}${s.dates.length > 4 ? ` 외 ${s.dates.length - 4}곳` : ''}</p>${findLine(s)}</li>`).join('')}</ul>
${qs.length ? `<h2 class="sh">이 분야에서 AI에게 물은 질문</h2><ul class="ql">${qs.map((q) => `<li><a href="${esc(href('q', q.slug))}">${esc(q.text)}</a></li>`).join('')}</ul>` : ''}
<div class="tail">${rules(d.week, d)}</div></main>`;
}

// 카드에 인용한 질문 모음 (질문마다 페이지 하나)
// 공유 그림 파일 이름: 영문·숫자·-만, 나머지는 짧은 해시
export const ogName = (k) => (/^[a-z0-9-]{1,80}$/.test(k) ? k : [...String(k)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36));
export function questionsOf(d) {
  const m = new Map();
  for (const s of d.seeds) for (const x of s.dates) {
    const q = x.quote; if (!q) continue;
    const v = m.get(q.qslug) ?? { slug: q.qslug, text: q.question, cats: new Set(), rows: [] };
    v.cats.add(s.cat); v.rows.push({ s, x }); m.set(q.qslug, v);
  }
  return [...m.values()];
}
export function questionPage(d, q, href) {
  return `<main class="qp">
${top(href, '<b>AI에게 물은 질문</b>')}
<p class="eye">${esc(weekText(d.week))} 측정</p>
<h1>“${esc(q.text)}”</h1>
<p class="lead">이 질문에 AI가 한 답에서, 좋아하는 브랜드와 함께 나온 짝꿍 ${q.rows.length}쌍을 뽑았어요. ${ext(gQuestion(q.slug), `GenRank에서 AI 답변 원문 보기 ${I.out}`)}</p>
<ul class="qa">${q.rows.map(({ s, x }) => `<li><p class="pr"><a href="${esc(href('seed', s.slug))}">${esc(s.name)}</a>의 짝꿍 <a href="${esc(href('pair', s.slug, x.slug))}">${esc(x.name)}</a> <small>${esc(x.field)} ${x.rank}위 · 답변 ${x.answers}개</small></p>
<figure class="say"><figcaption>${esc(x.quote.model)}</figcaption><blockquote>${esc(x.quote.text)}</blockquote></figure></li>`).join('')}</ul>
<div class="tail">${rules(d.week, d)}</div></main>`;
}

export function mePage(d, href) {
  return `<main class="mep">
${top(href, '<b>내 짝꿍</b>')}
<h1>만나보기로 한 브랜드</h1>
<p class="lead">이 기기에만 저장돼요. 새 주 데이터가 나오면 소개팅을 다시 할 수 있어요.</p>
<div class="melist"><p class="empty">아직 고른 짝꿍이 없어요. ${`<a href="${esc(href('home'))}">브랜드 고르러 가기</a>`}</p></div>
<div class="tail">${rules(d.week, d)}</div></main>`;
}

export function meList(d, saved, href) {
  // saved: [{seed, yes:[slug], week}]
  const rows = saved.map((v) => { const s = d.seeds.find((x) => x.slug === v.seed); return s && { s, list: s.dates.filter((x) => v.yes.includes(x.slug)), old: v.week !== s.week }; }).filter((r) => r && r.list.length);
  if (!rows.length) return '';
  return rows.map(({ s, list, old }) => `<section class="grp"><h2><span>${esc(s.name)}의 짝꿍</span></h2>${old ? '<p class="note">지난주에 고른 짝꿍이에요. 이번 주 상대가 새로 나왔어요.</p>' : ''}
<ul class="picked">${list.map((x) => `<li data-seed="${esc(s.slug)}" data-slug="${esc(x.slug)}"><div class="ph"><span class="pn"><b>${esc(x.name)}</b><small>${esc(x.field)} ${x.rank}위</small></span><button type="button" class="del" aria-label="${esc(x.name)} 짝꿍에서 빼기">빼기</button></div><span class="go">${ext(`https://search.naver.com/search.naver?query=${enc(x.name)}`, `${I.search}<span>검색</span>`, 'pill')}${hasStores(s) ? ext(mapUrl(x.name), `${I.map}<span>매장</span>`, 'pill') : ext(shopUrl(x.name), `${I.cart}<span>사기</span>`, 'pill')}</span></li>`).join('')}</ul>
<a class="pill" href="${esc(href('seed', s.slug))}">${esc(s.name)} 소개팅 다시 보기</a></section>`).join('');
}

export function meta(kind, s, x) {
  if (kind === 'cat') return { title: `${s.name} 브랜드의 AI 짝꿍 | 브랜드 소개팅`, desc: `AI가 ${s.name} 브랜드를 말할 때 함께 꺼낸 덜 알려진 브랜드와, 순위표로는 모르는 발견. GenRank.com 측정.` };
  if (kind === 'q') return { title: `“${s.text}” AI 답변 속 브랜드 짝꿍 | 브랜드 소개팅`, desc: `“${s.text}”에 AI가 한 답에서 함께 나온 브랜드 ${s.rows.length}쌍과 실제 답변 문장. GenRank.com 측정.`.slice(0, 155) };
  if (kind === 'me') return { title: '내 짝꿍 | 브랜드 소개팅', desc: '브랜드 소개팅에서 만나보기로 한 브랜드를 모아 봐요.' };
  if (kind === 'seed') return { title: `${s.name} 좋아하면 만나볼 브랜드 ${s.dates.length}곳 | 브랜드 소개팅`, desc: `AI가 ${s.name} 이야기를 할 때 함께 꺼낸 브랜드 중 아직 덜 알려진 곳: ${s.dates.slice(0, 4).map((d) => d.name).join(', ')}. ${weekText(s.week)} GenRank.com 측정.` };
  return { title: `${s.name} 좋아하면 ${x.name} | 브랜드 소개팅`, desc: `${x.name}: 최근 ${s.weeks}주 AI 답변 ${x.answers}개에 ${wa(s.name)} 함께 나왔어요. ${x.about}`.slice(0, 155) };
}
export { shortWeek };
