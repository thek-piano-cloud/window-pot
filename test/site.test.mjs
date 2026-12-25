// 만들어진 dist 를 훑는다: node --test test/site.test.mjs (OUT_DIR 로 다른 곳을 볼 수 있다)
import test from 'node:test'; import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises'; import { join, resolve, dirname } from 'node:path';
import { QUESTIONS } from '../src/config.mjs';
const D = resolve(process.env.OUT_DIR || 'dist'), files = (await readdir(D, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)), html = files.filter(f => f.endsWith('index.html'));
const T = new Map(); for (const f of html) T.set(f, await readFile(f, 'utf8'));
test('페이지마다 제목·설명·미리보기 그림이 있고 서로 다르다', () => { const a = new Set(), b = new Set(); for (const [f, h] of T) { const t = h.match(/<title>(.+?)<\/title>/)[1], d = h.match(/name="description" content="(.+?)"/)[1]; assert.ok(!a.has(t) && !b.has(d), f); a.add(t); b.add(d); assert.match(h, /og:image" content="https?:/); assert.match(h, /출처: GenRank\.com/); assert.match(h, /<h1/); assert.doesNotMatch(h, /noindex|undefined|NaN/); } });
test('안쪽 링크가 모두 있는 파일을 가리킨다', async () => { for (const [f, h] of T) for (const [, u] of h.matchAll(/(?:href|src)="([^"#]+?)(?:#[^"]*)?"/g)) { if (/^https?:/.test(u)) continue; let p = resolve(dirname(f), decodeURIComponent(u)); if (u.endsWith('/')) p = join(p, 'index.html'); await access(p); } });
test('식물·질문·창 방향마다 따로 열리는 주소가 있고 사이트맵에 모두 들어 있다', async () => {
  const map = await readFile(join(D, 'sitemap.xml'), 'utf8'), n = k => html.filter(f => f.includes(join(D, k) + '\\') || f.includes(join(D, k) + '/')).length;
  assert.equal(map.split('<loc>').length - 1, html.length);
  if (n('plant')) { assert.ok(n('plant') >= 20, '식물 쪽'); assert.equal(n('window'), 4); assert.equal(n('q'), Object.keys(QUESTIONS).length); for (const s of Object.keys(QUESTIONS)) assert.ok(map.includes(`/q/${s}/</loc>`), s); }
});
test('첫 화면: 느릴 때와 스크립트가 꺼졌을 때의 안내가 있고, 목록 위에 질문마다 GenRank 링크가 있다', async () => {
  const h = T.get(join(D, 'index.html')); assert.match(h, /id="slow"[^>]* hidden/); assert.match(h, /<noscript>/);
  if (/GenRank 답 \d/.test(h)) { for (const s of Object.keys(QUESTIONS)) assert.ok(h.includes(`genrank.com/ko-kr/q/${s}"`), s); assert.match(h, /id="remind"/); assert.match(h, /genrank\.com\/ko-kr\/e\//); assert.doesNotMatch(h, /답을 받지 못했습니다|비어 있습니다/); }
  assert.match(await readFile(join(D, 'feed.xml'), 'utf8'), /<feed xmlns/);
});
test('키가 새지 않는다', async () => { for (const f of files.filter(f => /\.(html|mjs|json|xml|txt)$/.test(f))) assert.doesNotMatch(await readFile(f, 'utf8'), /grk_[A-Za-z0-9]|Bearer|GENRANK_API_KEY/, f); });
test('GenRank 자료가 있는 페이지에는 GenRank 링크와 주가 같이 있다', () => { for (const [f, h] of T) if (/AI 답 \d|GenRank 답/.test(h)) { assert.match(h, /genrank\.com\/ko-kr\/(e|q|c)\//, f); assert.match(h, /월\s\d+일 주/, f); } });
