// GenRank API 에서 아직 받지 않은 주를 받아 data/weeks/ 에 추린다.
// 키는 환경변수 GENRANK_API_KEY 로만 받는다. 어떤 경우에도 화면·파일·오류 글에 적지 않는다.
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { QUESTIONS } from '../src/config.mjs';
import { derive } from '../src/derive.mjs';
const BASE = process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2';
const root = new URL('../', import.meta.url);
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function call(path, { key, gap = 6500, fetcher = fetch, tries = 4 } = {}) {
  let why = '';
  for (let i = 0; i < tries; i++) {
    let r;
    try { r = await fetcher(BASE + path, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(20000) }); }
    catch (e) { why = e.name === 'TimeoutError' ? '20초 안에 답이 없음' : '연결 실패'; await wait(gap * (i + 1)); continue; }
    if (r.ok) { const j = await r.json(); await wait(gap); return j; }
    const code = (await r.json().catch(() => ({}))).code || '';
    if (r.status === 401) throw new Error('GenRank가 키를 받아들이지 않음(401)');
    if (r.status === 404) return null;                    // 재지 않은 주
    why = r.status + ' ' + code;
    if (r.status !== 429 && r.status < 500) break;
    await wait(Math.min(120, Number(r.headers.get('retry-after')) || 10 * (i + 1)) * (gap ? 1000 : 0));
  }
  throw new Error(`GenRank 응답을 받지 못함: ${path.split('?')[0]} (${why.trim()})`);
}
export async function run(opt) {
  const runs = (await call('/runs?language=ko', opt))?.runs || [];
  const weeks = [...new Set(runs.filter(r => r.status === 'completed' && (!r.scope || r.scope === 'national')).map(r => r.week_start))].sort().slice(-12);
  const out = opt.out || new URL('data/weeks/', root); await mkdir(out, { recursive: true });
  const have = new Set((await readdir(out)).map(f => f.replace('.json', '')));
  let added = 0;
  for (const week of weeks) {
    if (have.has(week)) continue;
    const questions = [];
    for (const slug of Object.keys(QUESTIONS)) {
      const body = await call(`/questions/${slug}/results?language=ko&week=${week}`, opt);
      if (!body) continue;
      if (opt.raw !== false) { const d = new URL(`data/raw/${week}/`, root); await mkdir(d, { recursive: true }); await writeFile(new URL(slug + '.json', d), JSON.stringify(body)); }
      questions.push(derive(slug, body));
    }
    if (!questions.length) continue;
    await writeFile(new URL(week + '.json', out), JSON.stringify({ week, source: 'GenRank.com API v2', fetched: new Date().toISOString(), questions }, null, 1));
    added++; console.log(week, '질문', questions.length, '답', questions.reduce((n, q) => n + q.answers.length, 0));
  }
  console.log(added ? `새 주 ${added}개` : '새 주 없음'); return added;
}
// 받은 결과를 data/status.json 에 한 줄로 남긴다: { at 확인한 날, ok, why 못 받은 사유 }. 빌드가 읽어 화면에 적는다(V.notice). 저장소에는 올리지 않는다
export const mark = (ok, why = '', file = new URL('data/status.json', root)) => writeFile(file, JSON.stringify({ at: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), ok, why: String(why).replace(/grk_\w+/g, '(키)').slice(0, 120) }));
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const key = process.env.GENRANK_API_KEY;
  if (!key) { await mark(false, 'API 키가 설정되지 않음'); console.error('환경변수 GENRANK_API_KEY 가 비어 있습니다. 자료를 받지 않고 끝냅니다.'); process.exit(2); }
  try { await run({ key }); await mark(true); } catch (e) { await mark(false, e.message); console.error(e.message); process.exit(1); }
}
