// 빌드를 임시 폴더에 돌려 본다: 받아 둔 주가 없을 때, 새 주를 못 받은 날, 묵은 자료, 첫 화면의 안내
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const run = promisify(execFile), tmp = await mkdtemp(join(tmpdir(), 'window-pot-'));
async function build(name, env) {
  const out = join(tmp, name);
  await run(process.execPath, ['tools/build.mjs'], { cwd: fileURLToPath(new URL('../', import.meta.url)), env: { ...process.env, OUT_DIR: out, SITE_URL: 'https://example.test/', ...env } });
  return f => readFile(join(out, f), 'utf8');
}
const status = async (name, o) => { const f = join(tmp, name + '.json'); await writeFile(f, JSON.stringify(o)); return f; };
const none = join(tmp, 'none.json');   // 없는 파일: 받기 결과를 모르는 상태

test('받아 둔 주가 없으면 권한 화분이라 말하지 않고 창 계산만 연다. 못 받은 사유를 적는다', async () => {
  const empty = join(tmp, 'no-weeks'); await mkdir(empty);
  const page = await build('empty', { WEEKS_DIR: empty, STATUS_FILE: await status('s1', { at: '2026-12-25', ok: false, why: 'GenRank가 키를 받아들이지 않음(401)' }) });
  const h = await page('index.html');
  assert.match(h, /AI 추천 목록은 아직 비어 있습니다/); assert.match(h, /받지 못했습니다\(GenRank가 키를 받아들이지 않음\(401\)\)/); assert.match(h, /창 계산만 엽니다/); assert.doesNotMatch(h, /GenRank 답 \d/);
});
test('새 주를 못 받은 날에는 지난주 자료로 열고 쪽마다 아래에 사유를 적는다', async () => {
  const page = await build('fail', { BUILD_DATE: '2026-12-25T03:00:00Z', STATUS_FILE: await status('s2', { at: '2026-12-25', ok: false, why: 'GenRank 응답을 받지 못함: /runs (503)' }) });
  for (const f of ['index.html', 'week/index.html', 'how/index.html']) assert.match(await page(f), /새 주 자료를 받아 오지 못했습니다\(GenRank 응답을 받지 못함: \/runs \(503\)\)\. \d+월\s\d+일 주 자료로 엽니다/, f);
});
test('받은 날에는 확인한 날을 적고, 측정이 9일 넘게 묵으면 며칠 전 것인지 적는다', async () => {
  let page = await build('ok', { BUILD_DATE: '2026-12-25T03:00:00Z', STATUS_FILE: await status('s3', { at: '2026-12-25', ok: true, why: '' }) });
  assert.match(await page('index.html'), /GenRank 자료 확인 12월\s25일: \d+월\s\d+일 주까지 받았습니다/);
  page = await build('old', { BUILD_DATE: '2099-01-01T03:00:00Z', STATUS_FILE: none });
  assert.match(await page('index.html'), /가장 새 측정이 \d+일 전/);
});
test('첫 화면: 느릴 때와 스크립트가 꺼졌을 때의 안내, 지난주와 달라진 이름, 새 주 소식', async () => {
  const page = await build('home', { BUILD_DATE: '2026-12-25T03:00:00Z', STATUS_FILE: none }), h = await page('index.html');
  assert.match(h, /id="slow"[^>]* hidden/); assert.match(h, /<noscript>/); assert.match(h, /지난주와 달라진 것/); assert.match(h, /id="remind"/); assert.match(h, /GenRank 답 \d/);
  const feed = await page('feed.xml'); assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/); assert.ok(feed.split('<entry>').length > 1);
});
