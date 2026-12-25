// GenRank 답 원문 → 이 서비스가 쓰는 만큼만 추린 주간 자료.
// 원문 전체는 저장소에 넣지 않는다(GenRank 자료의 상당 부분을 다시 배포하지 않기 위해서).
import { findPlant, allNames } from './config.mjs';
const LIGHT = /(?<![황색은금홍록홍갈])빛|어두|햇볕|햇살|볕|채광|광량|간접광|직사광|창가|창문|럭스|lux|남향|북향|동향|서향|음지|그늘/i;
const ASK = /(알려\s?주|말씀해|어느 쪽|들어오나요|있나요\?|인가요\?|되나요\?|드나요)/;
const DARK = /(어두운 (곳|방|공간|환경|실내)|약한 빛|빛이 (적(?!당)|약|부족)|적은 빛|낮은 광|저광|반음지|반그늘|음지에|그늘에|강한 햇빛 없이)/;
const NOT = /(피하|피해|어렵|어려|떨어질|안 되|마세요|못 |약해|시들|덜 갈라|웃자)/;
export const clean = s => s.replace(/\*\*|__|`/g, '').replace(/\[\d+\]/g, '').replace(/^[\s>#|*\-•\d.]+(?=\D)/, '').replace(/\s*\|\s*/g, ' · ').replace(/( · )+$/, '').replace(/\s+/g, ' ').trim();
const cut = s => s.length > 130 ? s.slice(0, 128).replace(/\s\S*$/, '') + '…' : s;

export function lightLines(text) {
  const out = []; let head = null;                       // 제목 줄의 식물은 바로 아래 항목 줄에 이어진다
  for (const line of text.split(/\n+/)) {
    if (/^\s*\|?[\s:|-]+$/.test(line)) continue;
    let rest = line; const plants = new Set();
    for (const [n, key] of allNames) if (rest.replace(/\s/g, '').includes(n.replace(/\s/g, ''))) { plants.add(key); rest = rest.replace(/\s/g, '').replaceAll(n.replace(/\s/g, ''), '#'); }
    const one = plants.size === 1 ? [...plants][0] : null;
    if (/^\s*(#{2,}|\d+\.)\s/.test(line)) head = one;
    const plant = one || (!plants.size && /^\s*[-*•]\s/.test(line) ? head : null);
    const parts = line.trim().startsWith('|') ? [line] : line.split(/(?<=[.?!])\s+/);
    for (const p of parts) if (LIGHT.test(p)) {
      const q = clean(p); if (q.length < 8) continue;
      out.push({ q: cut(q), plant, ask: ASK.test(p), dark: DARK.test(p) && !NOT.test(p), dir: /[남북동서]향/.test(p), lux: /\d\s*(럭스|lux|lx)/i.test(p) });
    }
  }
  return out;
}
export function derive(slug, body) {
  const model = new Map((body.models || []).map(m => [m.model_id, m]));
  const skipped = new Set();
  const answers = (body.responses || []).filter(r => r.status === 'ok').map(r => {
    const seen = new Map();
    for (const e of r.entities || []) { const p = findPlant(e); if (!p) skipped.add(e.name); else if (!seen.has(p.key)) seen.set(p.key, { key: p.key, slug: e.slug, rank: e.rank }); }
    const m = model.get(r.model_id) || {};
    return { model: m.name || r.model_id, provider: m.provider || '', at: r.measured_at, plants: [...seen.values()], light: lightLines(r.response_text || '') };
  });
  return { slug, text: body.question?.text, answers, skipped: [...skipped], missing: (body.responses || []).length - answers.length };
}
// 여러 질문을 합친 한 주
export function summarize(week) {
  const plants = new Map(), asks = [], quotes = {}; let answers = 0, dir = 0, lux = 0, talk = 0;
  for (const q of week.questions) for (const a of q.answers) {
    answers++;
    if (a.light.length) talk++; if (a.light.some(l => l.dir)) dir++; if (a.light.some(l => l.lux)) lux++;
    const ask = a.light.find(l => l.ask); if (ask) asks.push({ q: ask.q, model: a.model, slug: q.slug });
    for (const p of a.plants) {
      const x = plants.get(p.key) || { key: p.key, slug: p.slug, n: 0, by: {} };
      x.n++; x.by[q.slug] = (x.by[q.slug] || 0) + 1; plants.set(p.key, x);
    }
    for (const l of a.light) if (l.plant) (quotes[l.plant] ||= []).push({ q: l.q, model: a.model, slug: q.slug, dark: l.dark });
  }
  return { week: week.week, answers, talk, dir, lux, asks, quotes, plants: [...plants.values()].sort((a, b) => b.n - a.n || a.key.localeCompare(b.key, 'ko')) };
}
