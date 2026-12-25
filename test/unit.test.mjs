import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../src/engine.mjs'; import * as V from '../src/view.mjs';
import { derive, summarize, lightLines } from '../src/derive.mjs'; import { call, mark } from '../tools/fetch.mjs';
import { readFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
const S = o => ({ place: 0, win: 1, spot: 1, face: 180, line: E.block(20), ...o });
const rise = d => { for (let m = 200; m < 700; m++) if (E.sun(37.57, 126.98, d, m / 60).el > -0.833) return m; };
test('서울 해 뜨는 때: 하지 5:11, 동지 7:43 (±2분), 동지 남중고도 29.0도', () => {
  assert.ok(Math.abs(rise(172) - 311) <= 2); assert.ok(Math.abs(rise(355) - 463) <= 2);
  assert.ok(Math.abs(Math.max(...Array.from({ length: 60 }, (_, i) => E.sun(37.57, 126.98, 355, 12 + i / 60).el)) - 29) < 0.1);
});
test('지붕이 높아지면 어느 방향·자리에서도 밝아지지 않는다', () => {
  for (const win of [0, 1]) for (const spot of [0, 1, 2]) for (let face = 0; face < 360; face += 45) { let last = Infinity; for (let el = 0; el <= 65; el += 5) { const v = E.year(S({ win, spot, face, line: E.block(el) })).min; assert.ok(v <= last + 1e-6); last = v; } }
});
test('북향 창에는 동지에 볕이 들지 않고, 동향은 오전 서향은 오후에 든다', () => {
  assert.equal(E.sunSpans(E.setup(S({ face: 0, line: E.flat(0) })), 355).length, 0);
  assert.ok(E.sunSpans(E.setup(S({ face: 90 })), 80).at(-1)[1] < 12.7); assert.ok(E.sunSpans(E.setup(S({ face: 270 })), 80)[0][0] > 12.3);
});
test('트인 하늘 한쪽 절반이 다 보이면 맑은 하늘 몫은 0.5에 가까워진다', () => { const v = E.skyShare({ w: 400, lo: 0, hi: 400 }, 8, E.flat(0)).clear / E.GLASS; assert.ok(v > .4 && v < .52, String(v)); });
test('폰 방향: 세워 들면 수평, 북은 0도, 30도 젖히면 30도 위', () => {
  let a = E.aim(0, 90, 0); assert.ok(Math.abs(a.el) < 1e-6 && Math.abs(E.rel(a.az, 0)) < 1e-6); a = E.aim(270, 120, 0); assert.ok(Math.abs(a.el - 30) < 1e-6 && Math.abs(a.az - 90) < 1e-6);
});
test('훑은 점은 이어지고, 점이 없으면 null', () => { assert.equal(E.toLine([]), null); const l = E.toLine([[-20, 10], [20, 30]]); assert.equal(l[18], 20); assert.equal(l[0], 10); assert.equal(l[36], 30); });
test('빛 문장 판별', () => {
  const f = t => lightLines(t)[0];
  assert.equal(f('**금전수**: 어두운 곳에서도 잘 자랍니다.').dark, true); assert.equal(f('햇빛이 적당히 드는 곳에서 자랍니다.').dark, false);
  assert.equal(lightLines('주황빛 꽃이 화사합니다.').length, 0); assert.equal(f('거실의 햇빛이 얼마나 들어오나요?').ask, true); assert.equal(f('너무 어두운 곳은 피하세요.').dark, false);
});
test('시험용 가짜 응답: 빈 답은 빼고 식물 아닌 이름은 따로 센다', () => {
  const q = derive('houseplants-easiest-care-ko', { models: [{ model_id: 'm', name: '시험 모델' }], responses: [{ model_id: 'm', status: 'ok', response_text: '산세베리아는 반그늘에서도 자랍니다.', entities: [{ slug: '산세베리아', name: '산세베리아 (Sansevieria)', rank: 1 }, { slug: 'x', name: '공기청정기', rank: 2 }] }, { model_id: 'm', status: 'empty', entities: [] }] });
  assert.equal(q.answers.length, 1); assert.equal(q.missing, 1); assert.deepEqual(q.skipped, ['공기청정기']);
  assert.equal(summarize({ week: '2000-01-02', questions: [q] }).quotes['산세베리아'][0].dark, true);
});
test('API 오류: 401은 멈추고, 404는 건너뛰고, 429·503·끊김은 다시 하고, 키를 오류에 적지 않는다', async () => {
  const r = (s, b = {}) => ({ ok: s < 300, status: s, json: async () => b, headers: { get: () => '0' } }), o = l => ({ key: 'SECRET', gap: 0, fetcher: async () => { const x = l.shift(); if (x instanceof Error) throw x; return x; } });
  await assert.rejects(call('/runs', o([r(401)])), e => /401/.test(e.message) && !/SECRET/.test(e.message));
  assert.equal(await call('/x', o([r(404)])), null); assert.deepEqual(await call('/x', o([r(429), r(503), new Error('끊김 SECRET'), r(200, { a: 1 })])), { a: 1 });
  await assert.rejects(call('/x?k=1', o([r(503), r(503), r(503), r(503)])), e => /503/.test(e.message) && !/SECRET/.test(e.message));
});
test('받기 결과를 한 줄로 남긴다: 확인한 날, 성공 여부, 사유. 키처럼 생긴 글은 지운다', async () => {
  const f = pathToFileURL(join(tmpdir(), `window-pot-status-${process.pid}.json`));
  await mark(false, 'GenRank가 키를 받아들이지 않음(401) ' + 'grk' + '_SECRET1', f);
  const s = JSON.parse(await readFile(f, 'utf8')); assert.equal(s.ok, false); assert.match(s.at, /^\d{4}-\d\d-\d\d$/); assert.match(s.why, /401/); assert.doesNotMatch(s.why, /SECRET/);
  await mark(true, '', f); assert.equal(JSON.parse(await readFile(f, 'utf8')).ok, true);
});
test('화면에 알리는 글: API 오류는 사유와 쓰는 주, 묵은 자료는 며칠 전인지, 빈 결과는 빈 목록이라고 적는다', () => {
  assert.match(V.notice({ at: '2026-12-25', ok: false, why: '503 <b>' }, '2026-12-20', '2026-12-25'), /새 주 자료를 받아 오지 못했습니다\(503 &lt;b&gt;\)\. 12월\s20일 주 자료로 엽니다/);
  assert.match(V.notice({ at: '2026-12-25', ok: false, why: '401' }, null, '2026-12-25'), /창 계산만 엽니다/);
  assert.match(V.notice(null, '2026-12-06', '2026-12-25'), /가장 새 측정이 19일 전/); assert.equal(V.notice(null, '2026-12-20', '2026-12-25'), '');
  assert.match(V.notice({ at: '2026-12-25', ok: true, why: '' }, '2026-12-20', '2026-12-25'), /12월\s20일 주까지 받았습니다/);
  assert.match(V.slowNote('서울 남향', '2026-12-25'), /id="slow"[^>]* hidden>.*<noscript>.*setTimeout\(show,5000\)/s); assert.match(V.emptyList({ ok: false, why: '401' }), /아직 비어 있습니다.*\(401\)/s);
});
test('월 묶음은 해를 넘겨도 하나로 잇는다', () => { const good = Array.from({ length: 53 }, (_, i) => i < 9 || i > 43); assert.equal(V.months({ good }), '11~2월에만'); });
