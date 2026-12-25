// 만들어진 dist 를 훑는다: node --test test/site.test.mjs (OUT_DIR 로 다른 곳을 볼 수 있다)
import test from 'node:test'; import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises'; import { join, resolve, dirname } from 'node:path';
const D = resolve(process.env.OUT_DIR || 'dist'), files = (await readdir(D, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)), html = files.filter(f => f.endsWith('index.html'));
const T = new Map(); for (const f of html) T.set(f, await readFile(f, 'utf8'));
test('페이지마다 제목·설명·미리보기 그림이 있고 서로 다르다', () => { const a = new Set(), b = new Set(); for (const [f, h] of T) { const t = h.match(/<title>(.+?)<\/title>/)[1], d = h.match(/name="description" content="(.+?)"/)[1]; assert.ok(!a.has(t) && !b.has(d), f); a.add(t); b.add(d); assert.match(h, /og:image" content="https?:/); assert.match(h, /출처: GenRank\.com/); assert.match(h, /<h1/); assert.doesNotMatch(h, /noindex|undefined|NaN/); } });
test('안쪽 링크가 모두 있는 파일을 가리킨다', async () => { for (const [f, h] of T) for (const [, u] of h.matchAll(/(?:href|src)="([^"#]+?)(?:#[^"]*)?"/g)) { if (/^https?:/.test(u)) continue; let p = resolve(dirname(f), decodeURIComponent(u)); if (u.endsWith('/')) p = join(p, 'index.html'); await access(p); } });
test('키가 새지 않는다', async () => { for (const f of files.filter(f => /\.(html|mjs|json|xml|txt)$/.test(f))) assert.doesNotMatch(await readFile(f, 'utf8'), /grk_[A-Za-z0-9]|Bearer|GENRANK_API_KEY/, f); });
test('GenRank 자료가 있는 페이지에는 GenRank 링크와 주가 같이 있다', () => { for (const [f, h] of T) if (/AI 답 \d|나온 답/.test(h)) { assert.match(h, /genrank\.com\/ko-kr\/(e|q|c)\//, f); assert.match(h, /월\s\d+일 주/, f); } });
