// 소개팅 상대 고르기. 입력은 GenRank API 응답 그대로이고, 순수 함수라 테스트할 수 있다.
//
// 규칙 (이 사이트가 정한 것이지 GenRank.com의 판단이 아니다)
// 1. 같은 분야: 좋아하는 브랜드가 순위 10위 안에 든 소분류(없으면 가장 높은 하나)의 순위 100위 안에 있는 브랜드만
// 2. 이미 아는 사이: 그 분야 10위 안의 브랜드는 소개하지 않고 따로 보여 준다
// 3. 자기 식구 빼기: 이름에 좋아하는 브랜드 이름이 들어간 하위 라인·제품
// 4. 같은 급끼리: 좋아하는 것이 브랜드면 브랜드만, 제품(과자, 라면처럼)이면 제품도 소개한다
// 5. 함께 언급된 답변이 2개 이상인 것만, 많은 순서로 최대 8명

export const FAMOUS = 10;
export const MAX = 8;
const norm = (s) => String(s ?? '').replace(/[\s()·\-_.]/g, '').toLowerCase();

export function fieldsOf(ov) {
  const l3 = (ov.categories ?? []).filter((c) => c.level === 3 && c.rank).sort((a, b) => a.rank - b.rank);
  const good = l3.filter((c) => c.rank <= FAMOUS);
  return (good.length ? good : l3.slice(0, 1)).map((c) => ({ key: c.key, name: c.name_ko, rank: c.rank }));
}

const BRANDISH = /brand|브랜드|company|chain|franchise|maker|manufacturer|label|retailer|platform|store|shop|cafe|coffee house|house|group|corporation|기업|회사|체인/i;
// 공식 사이트 주소에서 도메인만 (이미지 아이콘에 쓴다)
export const siteOf = (w) => { if (!w) return null; try { return new URL(/^https?:/.test(w) ? w : `https://${w}`).hostname.replace(/^www\./, ''); } catch { return null; } };
export const isBrand = (e) => !!e && !e.parent_entity_id && BRANDISH.test(e.type ?? '');

export function isFamily(seed, name) {
  const n = norm(name);
  const names = [seed.name, ...(seed.aliases ?? [])].map(norm).filter((a) => a.length >= 2);
  return names.some((a) => n.includes(a) || a.includes(n));
}

// 문장 고르기: 상대 이름(또는 별칭)이 들어간 문장 중 설명이 담긴 것. 마크다운 기호와 링크는 걷어 낸다.
// 이름만 있는 목록 줄("양키캔들 (Yankee Candle)")이나 쇼핑 링크 조각은 점수를 낮춘다.
export function scoreSentence(p) {
  if (p.length < 20) return 0;
  let v = Math.min(p.length, 120) / 120;
  if (/(다|요|죠|니다|어요|해요|있음|좋음)[.!]?$/.test(p)) v += 1;
  if (/[:：]\s*\S{6,}/.test(p)) v += 0.6;
  if (/\[|\]|원$|\d{4,}|ml|g\b/.test(p)) v -= 0.6;
  return v;
}
export function sentenceAbout(text, names) {
  const clean = String(text ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '')
    .replace(/[*#>`|]/g, ' ').replace(/\[\d+\]/g, '');
  const parts = clean.split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').replace(/^[-•·\d.)\s]+/, '').trim()).filter(Boolean);
  const keys = names.map((nm) => norm(String(nm).split(' (')[0])).filter((k) => k.length >= 2);
  let best = null, bestV = 0.9;
  for (const p of parts) {
    if (!keys.some((k) => norm(p).includes(k))) continue;
    const v = scoreSentence(p);
    if (v > bestV) { best = p; bestV = v; }
  }
  if (!best) return null;
  return { text: best.length > 150 ? best.slice(0, 148).trimEnd() + '…' : best, score: bestV };
}

// AI 답변 중에서 상대를 언급한 것을 찾는다. 좋아하는 브랜드도 함께 나온 답변을 먼저 쓴다.
export function quoteFor(seedId, cand, results, modelNames) {
  const rows = [];
  for (const q of results) {
    for (const r of q.responses ?? []) {
      if (r.status !== 'ok') continue;
      const ids = new Set((r.entities ?? []).map((e) => e.id));
      if (!ids.has(cand.id)) continue;
      const hit = sentenceAbout(r.response_text, [cand.name, ...(cand.aliases ?? [])]);
      if (!hit) continue;
      rows.push({ both: ids.has(seedId), score: hit.score, text: hit.text, model: modelNames[r.model_id] ?? r.model_id, question: q.question.text, qslug: q.question.slug, week: r.week_start ?? q.week_start, cite: (r.citations ?? [])[0] ?? null });
    }
  }
  rows.sort((a, b) => b.both - a.both || b.score - a.score);
  if (!rows[0]) return null;
  const { score, ...q } = rows[0];
  return q;
}

// 발견: 순위표만 봐서는 모르는 사실.
// AI가 덜 알려진 짝꿍(소개 1번)을 분야 10위 안의 유명한 브랜드보다 더 자주 함께 말했으면, 그중 순위가 가장 높은 유명 브랜드와 견준다.
// 유명 브랜드는 답변 3개 이상 함께 나온 것만, 순위가 3계단 이상 차이 날 때만 견준다 (한두 번이나 한두 계단은 우연일 수 있어서)
export function findOf(dates, known) {
  const top = dates[0];
  if (!top) return null;
  const vs = known.filter((k) => k.answers >= 3 && k.answers < top.answers && top.rank - k.rank >= 3).sort((a, b) => a.rank - b.rank)[0];
  const rival = known.filter((k) => k.answers >= top.answers).sort((a, b) => b.answers - a.answers)[0];
  return vs ? { kind: 'beat', date: top.slug, vs: { slug: vs.slug, name: vs.name, rank: vs.rank, field: vs.field, answers: vs.answers } }
    : rival ? { kind: 'lose', date: top.slug, vs: { slug: rival.slug, name: rival.name, rank: rival.rank, field: rival.field, answers: rival.answers } } : null;
}

export function matchSeed({ seed, ov, graph, rankings, results, ents = {}, max = MAX }) {
  const fields = fieldsOf(ov);
  const rank = new Map();
  for (const f of fields) {
    for (const x of rankings[f.key]?.rankings ?? []) {
      const was = rank.get(x.id);
      if (!was || x.rank < was.rank) rank.set(x.id, { rank: x.rank, field: f.name, key: f.key });
    }
  }
  const modelNames = {};
  for (const q of results) for (const m of q.models ?? []) modelNames[m.model_id ?? m.id] = m.name;
  const me = { id: ov.entity.id, name: ov.entity.name, aliases: ov.entity.aliases };
  const brandOnly = isBrand(ov.entity);
  const known = [], dates = [];
  for (const c of graph.co_mentions ?? []) {
    if (c.id === me.id || isFamily(me, c.name)) continue;
    const r = rank.get(c.id);
    if (!r) continue;
    if (r.rank <= FAMOUS) { known.push({ id: c.id, slug: c.slug, name: c.name, rank: r.rank, field: r.field, answers: c.answers }); continue; }
    if (c.answers < 2) continue;
    const e = ents[c.id];
    if (e && brandOnly && !isBrand(e)) continue;
    dates.push({ id: c.id, slug: c.slug, name: c.name, answers: c.answers, questions: c.questions, surfaces: c.surfaces, rank: r.rank, field: r.field, fieldKey: r.key, about: e?.description ?? '', site: siteOf(e?.website), aliases: e?.aliases ?? [] });
  }
  dates.sort((a, b) => b.answers - a.answers || a.rank - b.rank);
  const picked = dates.slice(0, max).map(({ aliases, ...d }) => ({ ...d, quote: quoteFor(me.id, { ...d, aliases }, results, modelNames) }));
  return {
    find: findOf(picked, known),
    id: me.id, slug: ov.entity.slug, name: me.name, site: siteOf(ov.entity.website), brandOnly, description: ov.entity.description ?? '',
    fields, week: graph.window?.to_week ?? ov.meta?.week_start, weeks: graph.window?.weeks ?? 4,
    known: known.slice(0, 6), dates: picked,
  };
}
