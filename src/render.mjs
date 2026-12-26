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
export const stale = (d) => d.status && !d.status.ok ? `<p class="warn" role="status">${esc(shortDate(d.status.date))}에 새 AI 답변을 못 받았어요(${esc(d.status.reason)}). ${esc(weekText(d.week))} 답변으로 보여 드려요.</p>` : '';

const mapUrl = (name) => `https://map.kakao.com/link/search/${enc(name)}`;
const STORE_SHELVES = new Set(['패션', '뷰티', '커피', '리빙', '아웃도어']);
export const hasStores = (seed) => STORE_SHELVES.has(seed.shelf);
const I = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  yes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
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
<p class="more">${hasStores(seed) ? ext(mapUrl(d.name), `${I.map}가까운 매장`, 'pill') : ''}${ext(gEntity(d.slug), `GenRank에서 자세히 ${I.out}`, 'pill')}</p>
</article>`;
}

export function home(d, href) {
  const groups = [...new Set(d.seeds.map((s) => s.group))];
  const ex = d.seeds.find((s) => s.name === '헬리녹스') ?? d.seeds[0], x = ex.dates[0];
  const total = d.seeds.reduce((n, s) => n + s.dates.length, 0);
  return `<main class="home">
<section class="hero"><div class="in">
<p class="logo">브랜드 소개팅</p>
<h1>좋아하는 브랜드의<br>AI 짝꿍을 소개해 드려요</h1>
<p class="lead">AI 6곳의 답변에서 내 브랜드와 늘 함께 나오는, 아직 덜 알려진 브랜드를 한 곳씩 만나 보세요. 지금 브랜드 ${d.seeds.length}곳, 짝꿍 ${total}곳.</p>
<a class="cta" href="#pick">브랜드 고르기</a></div>
<div class="demo" aria-hidden="true"><div class="ghost g2"></div><div class="ghost g1"></div>
<div class="mini"><p class="tag">${esc(reul(ex.name))} 좋아한다면</p><div class="who"><b>${esc(x.name)}</b></div>
<p class="met"><span><b>AI 답변 ${x.answers}개</b>에서 함께 나왔어요</span></p><div class="mb"><span>${I.x}</span><span class="y">${I.yes}</span></div></div></div>
</section>
<section class="mine" hidden><h2>이어서 하기</h2><ul></ul><a class="pill" href="${esc(href('me'))}">내 짝꿍 모아 보기</a></section>
<section class="pick" id="pick"><h2>누구를 좋아하세요?</h2>
<label class="find" for="find">${I.search}<input id="find" type="search" placeholder="브랜드 이름 찾기" autocomplete="off"></label>
<div class="tabs" role="tablist" aria-label="분류"><button type="button" role="tab" aria-selected="true" data-g="">전체</button>${d.shelves.map((g) => `<button type="button" role="tab" aria-selected="false" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
${d.cats.map((c) => `<section class="cat" data-g="${esc(c.shelf)}"><h3><span>${esc(c.shelf)}</span>${esc(c.name)}</h3><a class="all" href="${esc(href('cat', c.key))}">분야 짝꿍 보기</a>
<ul class="seeds">${d.seeds.filter((x) => x.cat === c.key).map((x) => `<li data-n="${esc(x.name)}" data-slug="${esc(x.slug)}"><a href="${esc(href('seed', x.slug))}"><span><b>${esc(x.name)}</b><small>${esc(c.name)} · 짝꿍 ${x.dates.length}곳${x.isNew ? ' · 새로 들어옴' : ''}</small></span></a></li>`).join('')}</ul></section>`).join('')}
<p class="none" hidden>찾는 브랜드가 아직 없어요. 같은 분야의 다른 브랜드를 골라 보세요. 브랜드는 매주 늘어나요.</p>
<noscript><p class="note">자바스크립트가 꺼져 있어 찾기와 탭은 안 돼요. 아래 목록에서 바로 고를 수 있어요.</p></noscript>
</section>
${facts(d, href)}
<section class="how"><h2>이렇게 골라요</h2><ol>
<li><b>AI 답변 모으기</b><span>GenRank.com이 매주 AI 6곳에 묻고 답을 모아요.</span></li>
<li><b>함께 나온 브랜드 찾기</b><span>내 브랜드와 같은 답변에 나온 브랜드를 세요.</span></li>
<li><b>유명한 곳은 빼기</b><span>분야 10위 안은 이미 아는 사이라 빼고 소개해요.</span></li></ol>
${rules(d.week, d)}</section>
</main>`;
}

// 데이터에서 찾은 것: 숫자는 scripts/match.mjs 가 새 주마다 다시 센다
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export function facts(d, href) {
  const f = d.facts;
  if (!f) return '';
  const pct = (a, b) => Math.round((a / b) * 100);
  return `<section class="facts"><p class="eye">데이터에서 찾은 것 · ${esc(weekText(d.week))}</p>
<h2>AI가 함께 말한 ${num(f.pairs)}쌍 중 ${num(f.introduced)}쌍만 소개해요</h2>
<p class="lead">분야 10위 안의 유명한 짝 ${num(f.known)}쌍은 뺐어요. 소개하는 짝꿍의 분야 순위는 평균 ${f.avgRank}위이고, ${pct(f.wide, f.introduced)}%는 AI 서비스 4곳 이상이 함께 말했어요.</p>
<h3>분야마다 단골 짝꿍이 있어요</h3>
<ul class="bars">${f.regulars.slice(0, 6).map((r) => `<li><a href="${esc(href('cat', r.key))}"><span class="bl">${esc(r.cat)} 브랜드 ${r.of}곳 중 <b>${r.n}곳</b>의 짝꿍 3위 안에 <b>${esc(r.name)}</b></span><span class="meter"><i style="width:${pct(r.n, r.of)}%"></i></span></a></li>`).join('')}</ul>
</section>`;
}

export function seedPage(d, s, href) {
  return `<main class="seed" data-seed="${esc(s.slug)}" data-week="${esc(s.week)}">
${top(href, `<b>${esc(s.name)}</b>의 소개팅`, `<span class="cnt" aria-live="polite">${s.dates.length}곳</span>`)}
<div class="prog" aria-hidden="true">${s.dates.map(() => '<i></i>').join('')}</div>
<noscript><p class="note">자바스크립트가 꺼져 있어 카드가 한 번에 모두 보여요. 넘기기와 저장은 안 되고, 링크는 모두 열려요.</p></noscript>
<h1 class="sr">${esc(reul(s.name))} 좋아하는 분께 소개할 브랜드 ${s.dates.length}곳</h1>
<ol class="deck">${s.dates.map((x, i) => `<li>${card(s, x, i, s.dates.length, href)}</li>`).join('')}</ol>
<div class="act" hidden><button type="button" class="no"><i>${I.x}</i><span>다음</span></button><button type="button" class="yes"><i>${I.yes}</i><span>만나볼래요</span></button></div>
<p class="hint" hidden>카드를 옆으로 밀어도 돼요</p>
<section class="done" hidden tabindex="-1"></section>
<div class="tail">${s.known.length ? `<p class="known"><b>이미 아는 사이라 뺐어요</b>${s.known.map((k) => `<span>${esc(k.name)}</span>`).join('')}</p>` : ''}${rules(s.week, d)}</div>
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
${list.length ? `<ul class="picked">${list.map((x) => `<li><span class="pn"><b>${esc(x.name)}</b><small>${esc(x.field)} ${x.rank}위</small></span>
<span class="go">${ext(`https://search.naver.com/search.naver?query=${enc(x.name)}`, `${I.search}<span>검색</span>`, 'pill')}${hasStores(s) ? ext(mapUrl(x.name), `${I.map}<span>매장</span>`, 'pill') : ''}${ext(gEntity(x.slug), 'GenRank', 'pill')}</span></li>`).join('')}</ul>` : ''}
<div class="row">${list.length && !shared ? `<button type="button" class="share">${I.share}친구에게 보내기</button>` : ''}<button type="button" class="again">${shared ? '나도 해 보기' : '처음부터 다시'}</button><a class="btn" href="${esc(href('home'))}">다른 브랜드 고르기</a></div>`;
}

export function catPage(d, c, href) {
  const list = d.seeds.filter((x) => x.cat === c.key);
  return `<main class="catp">
${top(href, `<b>${esc(c.name)}</b> 짝꿍 지도`)}
<h1>${esc(c.name)} 브랜드마다 AI가 함께 꺼낸 짝꿍</h1>
<p class="lead">${esc(c.shelf)} · 브랜드 ${list.length}곳 · ${ext(gCategory(c.key), `GenRank ${esc(c.name)} 순위 보기`)}</p>
<ul class="pairs">${list.map((x) => `<li><a class="me" href="${esc(href('seed', x.slug))}"><b>${esc(x.name)}</b></a>
<span class="to">${x.dates.slice(0, 4).map((y) => `<a class="chip" href="${esc(href('pair', x.slug, y.slug))}">${esc(y.name)}<small>${y.answers}</small></a>`).join('')}</span></li>`).join('')}</ul>
<p class="note">숫자는 최근 4주 AI 답변 중 두 브랜드가 함께 나온 답변 수예요.</p>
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
<ul class="picked">${list.map((x) => `<li><span class="pn"><b>${esc(x.name)}</b><small>${esc(x.field)} ${x.rank}위</small></span><span class="go">${ext(`https://search.naver.com/search.naver?query=${enc(x.name)}`, `${I.search}<span>검색</span>`, 'pill')}${hasStores(s) ? ext(mapUrl(x.name), `${I.map}<span>매장</span>`, 'pill') : ''}</span></li>`).join('')}</ul>
<a class="pill" href="${esc(href('seed', s.slug))}">${esc(s.name)} 소개팅 다시 보기</a></section>`).join('');
}

export function meta(kind, s, x) {
  if (kind === 'cat') return { title: `${s.name} 브랜드의 AI 짝꿍 | 브랜드 소개팅`, desc: `${s.name} 분야 브랜드마다 AI 답변에서 함께 나온 덜 알려진 브랜드를 모았어요. GenRank.com 데이터.` };
  if (kind === 'me') return { title: '내 짝꿍 | 브랜드 소개팅', desc: '브랜드 소개팅에서 만나보기로 한 브랜드를 모아 봐요.' };
  if (kind === 'seed') return { title: `${s.name} 좋아하면 만나볼 브랜드 ${s.dates.length}곳 | 브랜드 소개팅`, desc: `AI가 ${s.name} 이야기를 할 때 함께 꺼낸 브랜드 중 아직 덜 알려진 곳: ${s.dates.slice(0, 4).map((d) => d.name).join(', ')}. ${weekText(s.week)} GenRank.com 측정.` };
  return { title: `${s.name} 좋아하면 ${x.name} | 브랜드 소개팅`, desc: `${x.name}: 최근 ${s.weeks}주 AI 답변 ${x.answers}개에 ${wa(s.name)} 함께 나왔어요. ${x.about}`.slice(0, 155) };
}
export { shortWeek };
