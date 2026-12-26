// 브라우저 동작
// 첫 화면: 브랜드 찾기와 분야 탭
// 소개팅 화면: 카드를 한 장씩 보여 주고, 버튼·옆으로 밀기·방향키로 고른다. 고른 것은 이 기기에 저장한다.
// 서버 없이 결과를 나누려고 주소 뒤 #yes=... 에 고른 브랜드를 담는다.
import { done, meList, josa } from './render.mjs';

export function mount({ data, href } = {}) {
  if (document.querySelector('main.home')) return mountHome();
  data ??= JSON.parse(document.getElementById('data')?.textContent ?? 'null');
  if (!data) return;
  if (document.querySelector('main.mep')) return mountMe(data, href);
  mountSeed(data, href);
}

// 이 기기에 저장된 소개팅 기록 [{seed, i, yes, week}]
export function savedAll() {
  const out = [];
  try { for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); if (key?.startsWith('bs:')) { const v = JSON.parse(localStorage.getItem(key)); if (v) out.push({ seed: key.slice(3), ...v }); } } } catch { /* 저장소를 못 쓰면 빈 기록 */ }
  return out;
}

// 가까운 매장 지도 (카카오맵): 기기 위치로 고른 브랜드마다 가장 가까운 매장을 찾아 한 지도에.
// 카카오 JavaScript 키는 사이트 주소에서만 쓰이게 묶인 공개용 키라 페이지에 싣는다(GenRank 키와 달리 비밀이 아니다).
// 키가 없거나 지도를 못 불러오면 버튼을 숨기거나 안내하고, 카드의 매장 링크는 그대로 쓸 수 있다.
const CITY_HALL = { lat: 37.5663, lng: 126.9779 };
let sdk;
function loadKakao(key) {
  sdk ??= new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('slow')), 8000), sc = document.createElement('script');
    sc.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&libraries=services&autoload=false`;
    sc.onload = () => window.kakao?.maps ? kakao.maps.load(() => { clearTimeout(t); ok(kakao); }) : no(new Error('no sdk'));
    sc.onerror = () => { clearTimeout(t); no(new Error('load')); };
    document.head.append(sc);
  }).catch((e) => { sdk = null; throw e; });
  return sdk;
}
const here = () => new Promise((ok) => {
  if (!navigator.geolocation) return ok(null);
  navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null), { timeout: 8000, maximumAge: 600000 });
});
export const meters = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m / 10) * 10}m`);
function mountMap(end, seed, list) {
  const key = document.querySelector('meta[name="kakao-key"]')?.content, btn = end.querySelector('.mapbtn');
  if (!key || !btn || !list.length) return;
  const box = end.querySelector('.kmap'), msg = end.querySelector('.mapmsg'), ol = end.querySelector('.near');
  const say = (t) => { msg.textContent = t; msg.hidden = !t; };
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    btn.disabled = true; say('위치를 확인하고 매장을 찾고 있어요…');
    try {
      const [k, pos] = await Promise.all([loadKakao(key), here()]);
      const c = pos ?? CITY_HALL, center = new k.maps.LatLng(c.lat, c.lng);
      box.hidden = false;
      const map = new k.maps.Map(box, { center, level: 6 }), places = new k.maps.services.Places(), bounds = new k.maps.LatLngBounds();
      bounds.extend(center);
      new k.maps.CustomOverlay({ map, position: center, content: '<span class="me-dot" title="내 위치"></span>' });
      const find = (name) => new Promise((ok) => places.keywordSearch(name, (r, st) => ok(st === k.maps.services.Status.OK ? r[0] : null), { location: center, radius: 20000, sort: k.maps.services.SortBy.DISTANCE }));
      const rows = await Promise.all(list.map(async (x) => ({ x, p: await find(x.name) })));
      ol.innerHTML = '';
      // 가까운 순서로, 못 찾은 곳은 맨 뒤에
      rows.sort((a, b) => (a.p ? Number(a.p.distance) : Infinity) - (b.p ? Number(b.p.distance) : Infinity));
      for (const { x, p } of rows) {
        const li = document.createElement('li');
        if (p) {
          const at = new k.maps.LatLng(Number(p.y), Number(p.x)); bounds.extend(at);
          new k.maps.Marker({ map, position: at, title: p.place_name });
          li.innerHTML = `<a href="${p.place_url.replace(/^http:/, 'https:')}" target="_blank" rel="noopener"><b></b><span></span></a>`;
          li.querySelector('b').textContent = p.place_name; li.querySelector('span').textContent = `${meters(Number(p.distance))} · ${p.road_address_name || p.address_name}`;
        } else { li.innerHTML = '<span class="none2"></span>'; li.querySelector('span').textContent = `${x.name}: 20km 안에 매장을 못 찾았어요`; }
        ol.append(li);
      }
      ol.hidden = false; map.setBounds(bounds);
      const found = rows.filter((r) => r.p).length;
      say(`${pos ? '내 위치' : '위치를 허용하지 않아 서울시청'}에서 가까운 매장 ${found}곳을 찾았어요.`);
      btn.hidden = true;
    } catch (e) {
      btn.disabled = false;
      say(e.message === 'slow' ? '지도가 늦게 오고 있어요. 다시 눌러 보거나, 아래 매장 링크를 써 주세요.' : '지도를 불러오지 못했어요. 아래 매장 링크로 찾아 주세요.');
    }
  });
}

// 다음 할 일을 휴대폰 달력에: 다가오는 토요일 오후 2~4시, 고른 곳과 지도(또는 쇼핑) 링크를 메모로
export function icsText(seed, list, now = new Date()) {
  const sat = new Date(now); sat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7 || 7));
  const day = `${sat.getFullYear()}${String(sat.getMonth() + 1).padStart(2, '0')}${String(sat.getDate()).padStart(2, '0')}`;
  const store = ['패션', '뷰티', '커피', '리빙', '아웃도어'].includes(seed.shelf);
  const link = (n) => store ? `https://map.kakao.com/link/search/${encodeURIComponent(n)}` : `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(n)}`;
  const esc = (t) => String(t).replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const note = [`${seed.name} 좋아하는 내가 고른 짝꿍 (브랜드 소개팅, 출처: GenRank.com)`, ...list.map((x) => `${x.name} (${x.field} ${x.rank}위): ${link(x.name)}`)].join('\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//brand-sogaeting//KO', 'BEGIN:VEVENT', `UID:${day}-${encodeURIComponent(seed.slug)}@brand-sogaeting`, `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${day}T140000`, `DTEND:${day}T160000`, `SUMMARY:${esc(store ? `${list[0].name} 가 보기` : `${list[0].name} 사 보기`)}${list.length > 1 ? esc(` 외 ${list.length - 1}곳`) : ''}`, `DESCRIPTION:${esc(note)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function addToCalendar(seed, list) {
  if (!list.length) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([icsText(seed, list)], { type: 'text/calendar' }));
  a.download = "brand-sogaeting.ics"; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 이번 주 짝꿍 퀴즈: 고르면 바로 정답을 열고, 다 풀면 점수와 보내기
function mountQuiz() {
  const box = document.getElementById('quiz');
  if (!box) return;
  const items = [...box.querySelectorAll('.qz')], res = box.querySelector('.qres');
  let got = 0, seen = 0;
  for (const li of items) {
    const btns = [...li.querySelectorAll('.opts button')], ans = li.querySelector('.ans');
    btns.forEach((b) => (b.hidden = false)); ans.querySelector('summary').hidden = true; li.classList.add('live');
    for (const b of btns) b.addEventListener('click', () => {
      const ok = b.dataset.s === li.dataset.a;
      btns.forEach((x) => { x.disabled = true; x.classList.add(x.dataset.s === li.dataset.a ? 'right' : 'wrong'); });
      b.classList.add('mine'); li.classList.add(ok ? 'ok' : 'no'); ans.open = true;
      if (ok) { got++; navigator.vibrate?.(30); }
      seen++;
      if (seen === items.length) {
        res.hidden = false;
        res.querySelector('p').textContent = `${items.length}문제 중 ${got}개 맞혔어요. ${got === items.length ? 'AI 속을 꿰뚫고 있네요!' : got >= items.length / 2 ? '순위표만 믿으면 틀리기 쉬워요.' : 'AI의 짝은 순위표와 꽤 달라요.'}`;
        try { localStorage.setItem(`bsq:${box.querySelector('.eye').textContent}`, String(got)); } catch { /* 저장 못 해도 괜찮음 */ }
      }
    });
  }
  res.querySelector('.qshare').addEventListener('click', async () => {
    const text = `브랜드 소개팅 이번 주 퀴즈: ${items.length}문제 중 ${got}개 맞혔어요. AI는 누구와 더 자주 함께 말할까요?`, url = `${location.origin}${location.pathname}#quiz`;
    if (navigator.share) { try { await navigator.share({ title: '브랜드 소개팅 퀴즈', text, url }); } catch { /* 닫음 */ } return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); res.querySelector('p').textContent += ' 결과를 복사했어요.'; } catch { res.querySelector('p').textContent += ` 이 주소를 보내 주세요: ${url}`; }
  });
}

function mountHome() {
  document.querySelector('main.home').classList.add('js');
  mountQuiz();
  const input = document.getElementById('find'), tabs = [...document.querySelectorAll('.tabs button')];
  const groups = [...document.querySelectorAll('.pick .cat')], none = document.querySelector('.none');
  let g = '';
  const norm = (s) => s.replace(/\s/g, '').toLowerCase();
  const apply = () => {
    const q = norm(input.value);
    let n = 0;
    for (const sec of groups) {
      let m = 0;
      for (const li of sec.querySelectorAll('li')) { const show = (!g || sec.dataset.g === g) && (!q || norm(li.dataset.n).includes(q)); li.hidden = !show; m += show; }
      sec.hidden = m === 0; n += m;
    }
    none.hidden = n > 0;
  };
  input.addEventListener('input', apply);
  for (const t of tabs) t.addEventListener('click', () => { g = t.dataset.g; tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t))); apply(); });
  // 이어서 하기: 하다 만 소개팅과 끝낸 소개팅
  const mine = document.querySelector('.mine'), saved = savedAll().filter((v) => v.i > 0);
  const rows = saved.map((v) => { const li = document.querySelector(`.seeds li[data-slug="${CSS.escape(v.seed)}"]`); return li && { v, li }; }).filter(Boolean);
  if (rows.length) {
    mine.querySelector('ul').innerHTML = rows.map(({ v, li }) => { const a = li.querySelector('a'), total = Number(li.querySelector('small').textContent.match(/짝꿍 (\d+)곳/)?.[1] ?? 0);
      return `<li><a href="${a.getAttribute('href')}"><span><b>${li.dataset.n.replace(/[&<>"']/g, '')}</b><small>${v.i >= total ? `끝 · 짝꿍 ${v.yes.length}곳` : `${v.i} / ${total} 보는 중`}</small></span></a></li>`; }).join('');
    mine.hidden = false;
  }
}

function mountMe(data, href) {
  const html = meList(data, savedAll(), href);
  if (html) document.querySelector('.melist').innerHTML = html;
}

function mountSeed(data, href) {
  const main = document.querySelector('main.seed');
  const seed = main && data.seeds.find((s) => s.slug === main.dataset.seed);
  if (!seed) return;
  const cards = [...main.querySelectorAll('.deck > li')], act = main.querySelector('.act'), end = main.querySelector('.done'), back = act.querySelector('.back');
  const bars = [...main.querySelectorAll('.prog i')], cnt = main.querySelector('.cnt'), hint = main.querySelector('.hint'), toast = main.querySelector('.toast');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const key = `bs:${seed.slug}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(key)) ?? null; } catch { return null; } };
  // 저장이 막혀도(사생활 보호 모드 등) 화면은 계속 쓰고, 한 번만 알린다
  let blocked = false;
  const save = (v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { blocked = true; } };
  let st = load(), busy = false;
  const stale = st && st.week !== seed.week; // 새 주 데이터면 상대가 바뀌었을 수 있어 처음부터
  if (!st || stale) st = { week: seed.week, i: 0, yes: [] };
  main.classList.add('js');

  const say = (t) => { toast.textContent = t; toast.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (toast.hidden = true), 2400); };
  const paint = () => {
    bars.forEach((b, k) => (b.className = k < st.i ? 'on' : k === st.i ? 'now' : ''));
    cnt.textContent = st.i < cards.length ? `${st.i + 1} / ${cards.length}` : '완료';
  };
  const showEnd = (picks, opts) => {
    cards.forEach((c) => (c.hidden = true)); act.hidden = true; hint.hidden = true;
    end.hidden = false; end.innerHTML = done(seed, picks, opts, href); main.classList.add('fin');
    end.querySelector('.again')?.addEventListener('click', () => { st = { week: seed.week, i: 0, yes: [] }; save(st); history.replaceState(null, '', location.pathname); main.classList.remove('fin'); show(); });
    end.querySelector('.share')?.addEventListener('click', share);
    mountMap(end, seed, seed.dates.filter((x) => st.yes.includes(x.slug)));
    end.querySelector('.ics')?.addEventListener('click', () => addToCalendar(seed, seed.dates.filter((x) => st.yes.includes(x.slug))));
    end.querySelector('.prev')?.addEventListener('click', () => { main.classList.remove('fin'); undo(); });
    paint(); end.focus({ preventScroll: true });
  };
  const show = () => {
    paint();
    if (st.i >= cards.length) return showEnd(st.yes, {});
    end.hidden = true; act.hidden = false; hint.hidden = st.i > 0; back.disabled = st.i === 0;
    cards.forEach((c, k) => { c.hidden = k < st.i || k > st.i + 2; c.className = k === st.i ? 'top' : k === st.i + 1 ? 'b1' : 'b2'; c.style.transform = ''; c.inert = k !== st.i; });
  };
  const decide = (yes) => {
    if (busy || st.i >= cards.length) return;
    const li = cards[st.i], slug = li.querySelector('.card').dataset.slug;
    if (yes && !st.yes.includes(slug)) st.yes.push(slug);
    st.i += 1; save(st);
    if (yes) say(blocked ? `${josa(li.querySelector('h2').textContent, '을', '를')} 골랐어요. 이 기기엔 저장이 안 돼 창을 닫으면 사라져요` : `${li.querySelector('h2').textContent} 저장했어요`);
    if (calm) return show();
    busy = true; li.classList.add(yes ? 'fly-r' : 'fly-l');
    setTimeout(() => { li.classList.remove('fly-r', 'fly-l'); busy = false; show(); }, 260);
  };
  // 이전 카드로: 마지막에 넘긴 카드를 다시 보여 주고, 골랐던 것이면 고른 목록에서도 뺀다
  const undo = () => {
    if (busy || st.i === 0) return;
    st.i -= 1; const slug = cards[st.i].querySelector('.card').dataset.slug;
    st.yes = st.yes.filter((x) => x !== slug); save(st); show();
    if (!calm) { const li = cards[st.i]; li.classList.add('ret'); setTimeout(() => li.classList.remove('ret'), 300); }
  };
  async function share() {
    const url = `${location.origin}${location.pathname}#yes=${st.yes.map(encodeURIComponent).join(',')}`;
    const text = `${seed.name} 좋아하는 내가 만나볼 브랜드: ${seed.dates.filter((x) => st.yes.includes(x.slug)).map((x) => x.name).join(', ')}`;
    if (navigator.share) { try { await navigator.share({ title: '브랜드 소개팅', text, url }); } catch { /* 공유 창을 닫은 경우 */ } return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); say('주소를 복사했어요. 친구에게 붙여 넣어 보내세요'); }
    catch { history.replaceState(null, '', url); say('복사하지 못했어요. 지금 주소창의 주소를 보내 주세요'); }
  }

  // 옆으로 밀기: 카드 위 빈 곳을 잡고 끈다. 링크·글자 선택은 방해하지 않는다.
  let x0 = null, dx = 0, pid = null;
  main.querySelector('.deck').addEventListener('pointerdown', (e) => {
    const li = cards[st.i];
    if (busy || !li?.contains(e.target) || e.target.closest('a,summary') || e.button > 0) return;
    x0 = e.clientX; dx = 0; pid = e.pointerId;
  });
  addEventListener('pointermove', (e) => {
    if (x0 === null || e.pointerId !== pid) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) < 6) return;
    const li = cards[st.i]; li.classList.add('drag');
    li.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    li.dataset.lean = dx > 40 ? 'yes' : dx < -40 ? 'no' : '';
  });
  const up = () => {
    if (x0 === null) return;
    const li = cards[st.i]; x0 = null; li.classList.remove('drag'); li.dataset.lean = '';
    if (Math.abs(dx) > 90) { li.style.transform = ''; decide(dx > 0); } else li.style.transform = '';
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('keydown', (e) => {
    if (act.hidden || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight') decide(true); else if (e.key === 'ArrowLeft') decide(false); else if (e.key === 'Backspace' || e.key === 'ArrowUp') { e.preventDefault(); undo(); }
  });
  act.querySelector('.no').addEventListener('click', () => decide(false));
  act.querySelector('.yes').addEventListener('click', () => decide(true));
  back.addEventListener('click', undo);

  const m = location.hash.match(/^#yes=(.*)$/);
  if (m) {
    const picks = m[1].split(',').map((x) => { try { return decodeURIComponent(x); } catch { return ''; } }).filter((x) => seed.dates.some((d) => d.slug === x));
    return showEnd(picks, { shared: true });
  }
  if (stale) say('새 주 데이터로 상대가 바뀌어 처음부터 시작해요');
  show();
}
