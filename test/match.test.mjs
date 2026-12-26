import test from 'node:test'; import assert from 'node:assert/strict';
import { matchSeed, isFamily, isBrand, sentenceAbout, fieldsOf, siteOf, findOf } from '../src/match.mjs';
import { josa } from '../src/render.mjs';

const ov = { meta: {}, entity: { id: 'me', slug: '라운드랩', name: '라운드랩', type: 'brand', aliases: ['Round Lab'] },
  categories: [{ key: 'skin', name_ko: '스킨케어', level: 3, rank: 3 }, { key: 'clean', name_ko: '클렌징', level: 3, rank: 15 }, { key: 'beauty', name_ko: '뷰티', level: 2, rank: 1 }] };
const rankings = { skin: { rankings: [{ id: 'famous', rank: 2 }, { id: 'a', rank: 14 }, { id: 'b', rank: 40 }, { id: 'prod', rank: 30 }, { id: 'fam', rank: 20 }, { id: 'one', rank: 50 }] } };
const graph = { window: { to_week: '2026-12-20', weeks: 4 }, co_mentions: [
  { id: 'famous', slug: 'f', name: '토리든', answers: 50 }, { id: 'kt', slug: 'kt', name: 'KT', answers: 30 },
  { id: 'b', slug: 'b', name: '달바', answers: 12 }, { id: 'a', slug: 'a', name: '메디힐', answers: 23 },
  { id: 'prod', slug: 'p', name: '어떤 크림 50ml', answers: 20 }, { id: 'fam', slug: 'fam', name: '라운드랩 자작나무 선크림', answers: 40 },
  { id: 'one', slug: 'one', name: '한번만', answers: 1 }] };
const ents = { prod: { id: 'prod', type: 'hand cream' }, a: { id: 'a', type: 'brand', description: '마스크팩 브랜드' }, b: { id: 'b', type: 'cosmetics brand' } };
const results = [{ question: { slug: 'q1', text: '기초 화장품 추천해 줘' }, week_start: '2026-12-20', models: [{ model_id: 'm1', name: '모델 1' }], responses: [
  { status: 'ok', model_id: 'm1', entities: [{ id: 'a' }], response_text: '- 메디힐\n- 메디힐 : 마스크팩으로 유명하고 계절과 상관없이 쓰기 좋아요.', citations: [{ url: 'https://x.kr', domain: 'x.kr' }] },
  { status: 'ok', model_id: 'm1', entities: [{ id: 'a' }, { id: 'me' }], response_text: '라운드랩과 메디힐은 둘 다 순한 편이라 입문용으로 많이 추천돼요.' }] }];

test('같은 분야만, 유명한 브랜드와 자기 식구와 제품은 빼고, 많이 나온 순서로', () => {
  const m = matchSeed({ seed: { group: '화장품' }, ov, graph, rankings, results, ents });
  assert.deepEqual(m.dates.map((d) => d.name), ['메디힐', '달바']);
  assert.deepEqual(m.known.map((d) => d.name), ['토리든']);
  assert.equal(m.dates[0].about, '마스크팩 브랜드');
});
test('좋아하는 브랜드도 함께 나온 답변의 문장을 먼저 인용', () => {
  const m = matchSeed({ seed: {}, ov, graph, rankings, results, ents });
  assert.equal(m.dates[0].quote.both, true);
  assert.match(m.dates[0].quote.text, /^라운드랩과 메디힐은/);
  assert.equal(m.dates[0].quote.model, '모델 1');
});
test('이름만 있는 줄은 인용하지 않는다', () => {
  assert.equal(sentenceAbout('- 양키캔들 (Yankee Candle)\n- 르 라보', ['양키캔들']), null);
  assert.match(sentenceAbout('출처 https://a.b 양키캔들은 향이 다양해서 선물로 많이 꼽혀요.', ['양키캔들']).text, /양키캔들은 향이/);
});
test('분야: 10위 안의 소분류, 없으면 가장 높은 하나', () => {
  assert.deepEqual(fieldsOf(ov).map((f) => f.key), ['skin']);
  assert.deepEqual(fieldsOf({ categories: [{ key: 'x', level: 3, rank: 40 }, { key: 'y', level: 3, rank: 24 }] }).map((f) => f.key), ['y']);
});
test('자기 식구와 브랜드 판별', () => {
  assert.ok(isFamily({ name: '이솝', aliases: [] }, '이솝 레저렉션 핸드 밤'));
  assert.ok(!isFamily({ name: '이솝', aliases: [] }, '탬버린즈'));
  assert.ok(isBrand({ type: 'coffee chain' }) && !isBrand({ type: 'running shoe' }) && !isBrand({ type: 'brand', parent_entity_id: 'x' }));
});
test('조사', () => {
  assert.equal(josa('유니클로', '과', '와'), '유니클로와');
  assert.equal(josa('라운드랩', '을', '를'), '라운드랩을');
  assert.equal(josa('라네즈 (Laneige)', '과', '와'), '라네즈 (Laneige)와');
});
test('공식 사이트 주소에서 도메인만', () => {
  assert.equal(siteOf('https://www.uniqlo.com/kr/ko/'), 'uniqlo.com');
  assert.equal(siteOf('standoil.kr'), 'standoil.kr');
  assert.equal(siteOf(null), null);
});
test('발견: 덜 알려진 짝꿍이 유명 브랜드보다 자주 나왔을 때만', () => {
  const dates = [{ slug: 'paul', rank: 13, answers: 20 }];
  // 1위(18개)보다 많으면 순위가 가장 높은 유명 브랜드와 견준다
  assert.deepEqual(findOf(dates, [{ slug: 'sb', name: '스타벅스', rank: 1, field: '커피', answers: 18 }, { slug: 'tr', name: '테라로사', rank: 4, field: '커피', answers: 5 }]).vs.slug, 'sb');
  assert.equal(findOf(dates, [{ slug: 'sb', name: '스타벅스', rank: 1, field: '커피', answers: 18 }]).kind, 'beat');
  // 한두 번(3개 미만)이나 한두 계단 차이는 발견으로 치지 않는다
  assert.equal(findOf(dates, [{ slug: 'a', name: 'A', rank: 1, field: '커피', answers: 2 }]), null);
  assert.equal(findOf([{ slug: 'c', rank: 11, answers: 15 }], [{ slug: 'o', name: 'O', rank: 10, field: '캠핑', answers: 7 }]), null);
  // 유명 브랜드가 더 많으면 그대로 알린다
  assert.equal(findOf(dates, [{ slug: 'sb', name: '스타벅스', rank: 1, field: '커피', answers: 40 }]).kind, 'lose');
});
test('달력 일정: 다가오는 토요일 오후, 고른 곳과 링크', async () => {
  const { icsText } = await import('../src/app.js');
  const t = icsText({ name: '블루보틀', slug: '블루보틀', shelf: '커피' }, [{ name: '폴바셋', field: '커피', rank: 13 }, { name: '빽다방', field: '커피', rank: 22 }], new Date(2026, 11, 26, 10));
  assert.match(t, /DTSTART:20270102T140000/); // 12월 26일(토) → 다음 토요일
  assert.match(t, /SUMMARY:폴바셋 가 보기 외 1곳/);
  assert.match(t, /map\.kakao\.com\/link\/search\/%ED%8F%B4/);
  const f = icsText({ name: '새우깡', slug: 'x', shelf: '먹거리' }, [{ name: '먹태깡', field: '과자', rank: 16 }], new Date(2026, 11, 23));
  assert.match(f, /DTSTART:20261226T140000/); assert.match(f, /사 보기/); assert.match(f, /search\.shopping\.naver\.com/);
});
