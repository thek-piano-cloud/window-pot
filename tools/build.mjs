// data/ → dist/ 정적 HTML. 네트워크를 쓰지 않는다.
// 주소마다 따로 열리는 쪽을 만든다. 쪽마다 제목·설명·공유 그림(og:image)이 다르다(page() 한 번이 쪽 하나, 그림은 tools/og.py).
//   /                내 창에 맞추는 첫 화면               /week/           이번 주 AI가 권한 화분
//   /plant/<식물>/   GenRank 답에 나온 식물마다 한 쪽      /q/<질문>/       GenRank 질문마다 한 쪽
//   /window/<방향>/  남향·동향·서향·북향 한 쪽씩           /how/            계산법
//   /feed.xml 새 주 소식, /sitemap.xml 모든 쪽의 주소, /robots.txt, /404.html
// 자료 상태(V.notice): tools/fetch.mjs 가 남긴 data/status.json 을 읽어, 새 주를 못 받은 날에는 사유를 쪽마다 적는다.
//   SITE_URL  배포 주소(끝 / 포함). 절대 주소가 필요한 og:image, canonical, sitemap 에 쓴다
//   WEEKS_DIR, OUT_DIR, STATUS_FILE, BUILD_DATE  시험·미리보기용
import { mkdir, writeFile, readFile, readdir, copyFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import * as E from '../src/engine.mjs';
import * as V from '../src/view.mjs';
import { QUESTIONS, PLANTS, GR, NONGSARO, CATEGORY } from '../src/config.mjs';
import { summarize } from '../src/derive.mjs';
const root = new URL('../', import.meta.url), at = p => new URL(p, root);
const dir = (v, d) => v ? pathToFileURL(resolve(v) + '/') : at(d);
const OUT = dir(process.env.OUT_DIR, 'dist/'), WEEKS = dir(process.env.WEEKS_DIR, 'data/weeks/');
const SITE = (process.env.SITE_URL || 'http://localhost:4510/').replace(/\/?$/, '/');
const { esc, lx, day, josa } = V, enc = encodeURIComponent;
const built = process.env.BUILD_DATE ? new Date(process.env.BUILD_DATE) : new Date(), kst = d => new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10);
// tools/fetch.mjs 가 남긴 받기 결과 { at, ok, why }. 파일이 없거나 꼴이 다르면 결과를 모르는 것으로 친다
let status = null;
try { const s = JSON.parse(await readFile(process.env.STATUS_FILE ? pathToFileURL(resolve(process.env.STATUS_FILE)) : at('data/status.json'), 'utf8')); if (/^\d{4}-\d\d-\d\d$/.test(s?.at)) status = { at: s.at, ok: s.ok === true, why: String(s.why || '사유를 남기지 못함') }; } catch { /* 없음 */ }

const farm = JSON.parse(await readFile(at('data/source/rda_light.json'), 'utf8'));
const tier = id => { const l = farm.plants[id]?.light.join() || ''; return l.includes('낮은') ? 'low' : l.includes('중간') ? 'mid' : l.includes('높은') ? 'high' : null; };
const files = (await readdir(WEEKS).catch(() => [])).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
const weeks = []; for (const f of files) weeks.push(summarize(JSON.parse(await readFile(new URL(f, WEEKS), 'utf8'))));
const now = weeks.at(-1) || null;
const all = new Map(); // 어느 주에든 나온 식물
for (const w of weeks) for (const p of w.plants) all.set(p.key, { ...all.get(p.key), ...p, total: (all.get(p.key)?.total || 0) + p.n, weeks: (all.get(p.key)?.weeks || 0) + 1, n: 0 });
if (now) for (const p of now.plants) Object.assign(all.get(p.key), { n: p.n, by: p.by });
const plants = [...all.values()].map(p => {
  const c = PLANTS.find(x => x.key === p.key), need = c.id ? tier(c.id) : null;
  return { ...p, path: p.key.replace(/\s/g, '-'), need, shape: c.shape, id: c.id, note: c.note, why: c.many ? '종마다 기준이 다름' : '농촌진흥청 자료에 없음', gr: `${GR}/e/${enc(p.slug)}` };
}).sort((a, b) => b.n - a.n || b.total - a.total || a.key.localeCompare(b.key, 'ko'));
const cur = plants.filter(p => p.n), scenePlants = cur.filter(p => p.need);
const today = E.doyOf(built);
// 자료 상태 한 줄(V.notice): 못 받은 날은 사유, 묵은 자료는 며칠 전 것인지, 평소에는 확인한 날. 모든 쪽 아래와 첫 화면 목록 위에 넣는다
const state = V.notice(status, now?.week || null, kst(built));
// 스크립트가 늦거나 못 받았거나 꺼져 있을 때의 안내(V.slowNote). 첫 HTML 의 밝기와 목록은 기본 창으로 미리 셈한 값이라 그대로 읽힌다
const slow = V.slowNote(`${E.PLACES[V.DEFAULT.place][0]} ${V.placeWords(V.DEFAULT)}, 건너편 지붕 ${V.DEFAULT.roof}°`, kst(built));
// 지난주와 달라진 이름: 다시 열 이유
const prev = weeks.at(-2), prevKeys = new Set(prev?.plants.map(p => p.key)), curKeys = new Set(cur.map(p => p.key));
const fresh = prev ? cur.filter(p => !prevKeys.has(p.key)) : [], gone = prev ? prev.plants.filter(p => !curKeys.has(p.key)).map(p => plants.find(x => x.key === p.key)) : [];
const plink = (p, r) => `<a href="${r}plant/${enc(p.path)}/">${esc(p.key)}</a>`;
const changed = r => prev ? `<p class="chg"><b>지난주와 달라진 것</b> ${fresh.length ? `새로 나온 이름 ${fresh.length}종: ${fresh.map(p => plink(p, r)).join(', ')}.` : '새로 나온 이름은 없습니다.'}${gone.length ? ` 빠진 이름 ${gone.length}종: ${gone.map(p => plink(p, r)).join(', ')}.` : ''}</p>` : '';
const quoteOf = key => weeks.slice().reverse().flatMap(w => (w.quotes[key] || []).map(q => ({ ...q, week: w.week })));
// 핵심 대조: AI는 어두워도 된다고 적었는데 농촌진흥청 하한이 800lx 이상인 식물
const clash = plants.filter(p => p.need && p.need !== 'low').map(p => ({ p, q: quoteOf(p.key).filter(q => q.dark) })).filter(x => x.q.length);
const qlink = (slug, t) => `<a href="${GR}/q/${slug}">${esc(t || QUESTIONS[slug].text)}</a>`;
const cite = q => `<cite>${esc(q.model)} · ${qlink(q.slug)} · ${day(q.week || now.week)} 주</cite>`;

const WIN = [['south', 180, '남향'], ['east', 90, '동향'], ['west', 270, '서향'], ['north', 0, '북향']];
const pages = [], og = [];
function page(path, { title, desc, body, h, script = '', ogLine }) {
  const depth = path ? path.split('/').filter(Boolean).length : 0, r = '../'.repeat(depth), url = SITE + path.split('/').map(enc).join('/'), img = (path ? path.replace(/\/$/, '').replace(/\//g, '_') : 'home');
  og.push({ file: img + '.png', title: h || title, line: ogLine || '' });
  pages.push([path, `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="창이 고른 화분"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}og/${enc(img)}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#DCE3DC"><link rel="icon" href="${r}icon.svg"><link rel="manifest" href="${r}manifest.webmanifest"><link rel="preload" href="${r}f/g8.woff2" as="font" type="font/woff2" crossorigin><link rel="alternate" type="application/atom+xml" title="창이 고른 화분 새 주 소식" href="${r}feed.xml"><link rel="stylesheet" href="${r}style.css"></head>
<body><header><a class="logo" href="${r || './'}">창이 고른 화분</a><nav><a href="${r}week/">이번 주 화분</a><a href="${r}how/">계산법</a></nav></header>
<main>${body(r)}</main>
<footer>${state}<p><b>출처: GenRank.com</b> <a href="${GR}/c/${CATEGORY}">식물 및 가드닝</a>${now ? `, ${day(now.week)} 주까지 ${weeks.length}주 측정` : ', 측정 자료를 기다리는 중'}</p><p>빛 기준: 농촌진흥청 농사로 <a href="${NONGSARO}">잎을 관상하는 실내식물</a>, ${farm.read} 확인. 구간 이름과 숫자는 고치지 않고 옮겼습니다.</p><p>밝기는 계산값입니다. 방충망, 커튼, 위층 발코니는 넣지 않았습니다.</p></footer>${script}</body></html>`]);
}
const base = V.DEFAULT, y0 = E.year(base);
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const askBox = now?.asks.length ? now.asks[0] : null;

page('', {
  title: '창이 고른 화분 | 사려는 화분, 그 창 앞에서 살까', h: '사려는 화분, 그 창 앞에서 살까',
  desc: `창 방향과 건너편 지붕 높이를 넣으면 볕 드는 시각과 밝기를 계산해, AI가 권한 식물 가운데 그 자리에서 1년을 버티는 것만 남깁니다.${now ? ` ${day(now.week)} 주 답 ${now.answers}개 기준.` : ''}`,
  ogLine: 'AI가 권한 식물을 창 앞 빛으로 다시 고릅니다',
  body: r => `${now ? '<div id="back"></div>' : ''}<div class="top"><div class="stage"><h1>사려는 화분, 그&nbsp;창&nbsp;앞에서 살까</h1><p class="lead">AI가 권한 화분 가운데, 이 창에 드는 빛으로 1년을 버티는 것만 남깁니다.</p>${slow}
<div id="sc">${V.scene(base, scenePlants, y0, today)}</div>
<label class="hint" for="roof">건너편 지붕을 보이는 높이까지 끌어 보세요. 팔을 뻗은 주먹 하나가 약 10°입니다.</label><input id="roof" type="range" min="0" max="65" value="${base.roof}" aria-describedby="say"></div>
<div class="side"><p id="say" aria-live="polite">${V.headline(base, scenePlants, y0, today)}</p>
<button type="button" id="measure" class="main">창 앞에서 폰으로 재기</button>
<div class="set"><fieldset><legend>창이 보는 쪽</legend><div class="seg s4" id="face">${E.DIRS.map((d, i) => `<label><input type="radio" name="face" value="${i * 45}"${i === 4 ? ' checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>화분 놓을 자리</legend><div class="seg s3" id="spot">${E.SPOTS.map((d, i) => `<label><input type="radio" name="spot" value="${i}"${i === base.spot ? ' checked' : ''}><span>${d.name}<small>${d.note.replace('유리에서 ', '')}</small></span></label>`).join('')}</div></fieldset>
<fieldset><legend>창 크기</legend><div class="seg s2" id="win">${E.WINDOWS.map((d, i) => `<label><input type="radio" name="win" value="${i}"${i === base.win ? ' checked' : ''}><span>${d.name}</span></label>`).join('')}</div></fieldset>
<label class="pl">지역 <select id="place">${E.PLACES.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('')}</select></label></div>
<div class="act"><button type="button" id="share">꽃집에 보낼 글</button><button type="button" id="save">이 창 저장</button></div><p id="msg" role="status"></p></div></div>
<section class="yr"><h2>이 자리의 1년 밝기</h2><p id="yr-t">가장 어두운 때 ${lx(y0.min)}lx, 가장 밝은 때 ${lx(y0.max)}lx. 검은 막대가 지금입니다.</p><div id="yr">${V.yearChart(y0, today)}</div></section>
${now ? `<section><h2>AI가 권한 식물, 이 창이 다시 고르면</h2><p class="src">출처: GenRank.com <a href="${GR}/c/${CATEGORY}">식물 및 가드닝</a>, ${day(now.week)} 주 측정. 질문 ${Object.keys(QUESTIONS).length}개의 답 ${now.answers}개: ${Object.entries(QUESTIONS).map(([s, q]) => `<a href="${GR}/q/${s}">${q.short}</a>`).join(', ')}. 이름을 누르면 그 식물만 다룬 쪽에서 AI가 빛에 대해 적은 말을 볼 수 있고, ‘GenRank 답’을 누르면 GenRank의 그 식물 페이지가 열립니다.</p><div id="stale">${state.includes('class="warn"') ? state : ''}</div>${changed(r)}<p class="rem"><button type="button" id="remind">새 주 알림을 달력에 넣기</button><a href="${r}feed.xml">새 주 소식 피드</a></p><div id="rows">${V.rows(base, cur, y0, r)}</div></section>
${clash.length ? `<section class="clash"><h2>어두워도 된다던 화분</h2><p>AI는 빛이 적어도 괜찮다고 적었지만 농촌진흥청 기준은 ${lx(800)}lx부터인 식물이 ${clash.length}종 있습니다.</p>${clash.slice(0, 3).map(({ p, q }) => `<blockquote><p>${esc(q[0].q)}</p>${cite(q[0])}</blockquote><p class="vs"><a href="${r}plant/${enc(p.path)}/">${esc(p.key)}</a> 농촌진흥청 기준 <b>${lx(E.NEED[p.need])}lx</b>부터 (<a href="${NONGSARO}">농사로</a>)</p>`).join('')}</section>` : ''}
${askBox ? `<section class="ask"><h2>AI가 되물은 말에 답해 주기</h2><blockquote><p>${esc(askBox.q)}</p>${cite(askBox)}</blockquote><p>위에서 맞춘 창으로 쓴 답입니다. 쓰던 AI 대화에 그대로 붙여 넣으세요.</p><p id="reply" class="paper">${esc(V.reply(base, y0))}</p><button type="button" id="copy">답 복사</button></section>` : ''}
<section><h2>창 방향별로 보기</h2><ul class="lnk">${WIN.map(([s, , n]) => `<li><a href="${r}window/${s}/">${n} 거실에서 버티는 식물</a></li>`).join('')}</ul><h2>AI에게 던진 질문별로 보기</h2><ul class="lnk">${Object.entries(QUESTIONS).map(([s, q]) => `<li><a href="${r}q/${s}/">${q.text}</a></li>`).join('')}</ul></section>`
    : V.emptyList(status)}
<dialog id="dlg" aria-labelledby="dt"><div class="cam"><video id="cam" playsinline muted></video><svg id="ov" viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path id="tr" fill="none" stroke="#FFD84A" stroke-width="5" stroke-linejoin="round"/><path d="M195 236V284M171 260H219" stroke="#fff" stroke-width="3"/></svg><output id="deg"></output></div><div class="step"><h2 id="dt">창 정면 맞추기</h2><p id="dd"></p><div id="fist" hidden><label for="fi">주먹 개수</label><input id="fi" type="number" min="0" max="7" step="0.5" value="3" inputmode="decimal"></div><div class="act"><button type="button" id="go" class="main">시작</button><button type="button" id="cl">닫기</button></div></div></dialog>`,
  script: `<script type="application/json" id="data">${json({ week: now?.week || null, plants: cur.map(({ key, path, need, shape, why, gr, n }) => ({ key, path, need, shape, why, gr, n })) })}</script><script type="module" src="app.mjs"></script>`,
});

const roofs = [0, 15, 30, 45, 60];
const line = (need, face, spot) => { const m = E.maxRoof(need, { ...base, face, spot }); return m === null ? '<td class="x">안 됨</td>' : `<td>${m === 60 ? '60° 넘어도' : m === 0 ? '앞이 트였을 때만' : m + '°까지'}</td>`; };
for (const p of plants) {
  const qs = quoteOf(p.key), dark = qs.find(q => q.dark), f = p.id && farm.plants[p.id], hit = p.need && p.need !== 'low' && dark;
  const show = [...new Map([...(dark ? [dark] : []), ...qs].map(q => [q.q, q])).values()].slice(0, 3);
  const asked = Object.keys(p.by || {});
  page(`plant/${p.path}/`, {
    title: `${josa(p.key, '은', '는')} 어느 창에서 살까 | 창이 고른 화분`, h: `${p.key}, 어느 창에서 살까`,
    desc: p.need ? `${p.key} 빛 기준은 ${lx(E.NEED[p.need])}lx부터입니다. 남향·동향·서향·북향 거실에서 건너편 건물이 몇 도일 때까지 버티는지, AI는 뭐라고 했는지 봅니다.` : `AI가 권한 ${p.key}, 농촌진흥청 실내식물 자료에서는 빛 기준을 찾지 못했습니다. AI가 빛에 대해 적은 말과 측정 주를 모았습니다.`,
    ogLine: p.need ? `농촌진흥청 기준 ${lx(E.NEED[p.need])}lx부터` : '빛 기준을 찾지 못한 식물',
    body: r => `<div class="ph"><svg viewBox="-60 -84 120 118" aria-hidden="true">${V.pot(p.shape)}</svg><h1>${esc(p.key)}, 어느&nbsp;창에서 살까</h1></div>
${p.need ? `<p class="lead"><b>${lx(E.NEED[p.need])}lx</b>부터 자랍니다. ${hit ? 'AI가 어두워도 된다고 적은 답이 있지만 기준은 그보다 높습니다.' : p.need === 'low' ? '이번 자료의 식물 가운데 가장 어두운 자리를 견디는 축입니다.' : ''}</p>
<h2>거실 큰 창, 건너편 지붕 높이 한계</h2><p>서울에서 1년 내내 기준을 넘기는 가장 높은 지붕 각도입니다. 팔을 뻗어 주먹 하나가 약 10°입니다.</p>
<table><thead><tr><th scope="col">창</th>${E.SPOTS.map(x => `<th scope="col">${x.name}<small>${x.note.replace('유리에서 ', '')}</small></th>`).join('')}</tr></thead><tbody>${WIN.map(([, a, n]) => `<tr><th scope="row">${n}</th>${E.SPOTS.map((_, i) => line(p.need, a, i)).join('')}</tr>`).join('')}</tbody></table>` : `<p class="lead">${p.why === '종마다 기준이 다름' ? '한 이름 아래 여러 종이 팔리고 종마다 빛 기준이 달라 하나로 적지 않았습니다. 화분 이름표의 정확한 품종을 확인하세요.' : '농촌진흥청 실내식물 217종에 없어 빛 기준을 적지 못했습니다. 살 때 꽃집에 몇 lx부터 자라는지 물어보세요.'}</p>`}
<p><a class="btn" href="${r}">내 창에 대 보기</a></p>
${show.length ? `<h2>AI는 빛에 대해 이렇게 적었습니다</h2>${show.map(q => `<blockquote${q.dark ? ' class="dk"' : ''}><p>${esc(q.q)}</p>${cite(q)}</blockquote>`).join('')}` : `<h2>빛 이야기는 없었습니다</h2><p>${esc(josa(p.key, '을', '를'))} 권한 답에서 빛 조건을 적은 문장을 찾지 못했습니다.</p>`}
<h2>자료</h2><ul class="lnk"><li><a href="${p.gr}">GenRank ${esc(p.key)} 페이지</a> ${p.n ? `${day(now.week)} 주 답 ${now.answers}개 중 ${p.n}개에 나옴` : '이번 주 답에는 안 나옴'}, 받은 ${weeks.length}주 중 ${p.weeks}주에 나옴</li>${asked.map(q => `<li>${qlink(q)} 답 ${p.by[q]}개, ${day(now.week)} 주</li>`).join('')}${f ? `<li>농촌진흥청 <a href="${NONGSARO}">${esc(f.name)}</a> (${esc(f.sci)}) ${f.light.map(esc).join(', ')}${p.note ? '. ' + p.note : ''}</li>` : ''}</ul>`,
  });
}
if (now) {
  for (const [slug, q] of Object.entries(QUESTIONS)) {
    const list = now.plants.filter(p => p.by[slug]).map(p => plants.find(x => x.key === p.key)).sort((a, b) => b.by[slug] - a.by[slug]);
    const known = list.filter(p => p.need), y = E.year({ ...base, spot: 2 }), ok = known.filter(p => E.judge(p.need, y).state === 'ok');
    const lines = Object.entries(now.quotes).flatMap(([k, l]) => l.filter(x => x.slug === slug).map(x => ({ ...x, key: k }))).slice(0, 5), ask = now.asks.find(a => a.slug === slug);
    page(`q/${slug}/`, {
      title: `${q.text} 창 빛으로 다시 보기 | 창이 고른 화분`, h: q.text,
      desc: `AI들이 ‘${q.text}’에 권한 식물 ${list.length}종을 빛 기준으로 다시 봤습니다. 남향 거실 창에서 1.5m 안쪽이면 기준이 있는 ${known.length}종 중 ${ok.length}종이 1년을 버팁니다.`,
      ogLine: `창에서 1.5m, ${known.length}종 중 ${ok.length}종이 버팁니다`,
      body: r => `<h1>${q.text}</h1><p class="lead">건너편 지붕이 ${base.roof}°인 남향 거실, 유리에서 1.5m 안쪽. 빛 기준이 있는 ${known.length}종 가운데 <b>${ok.length}종</b>이 1년을 버팁니다.</p>
<p class="src">출처: GenRank.com ${qlink(slug, '이 질문의 답 전문')}, ${day(now.week)} 주 측정. 개수를 누르면 GenRank의 그 식물 페이지가 열립니다.</p>
<table><thead><tr><th scope="col">AI가 권한 식물</th><th scope="col">GenRank 답</th><th scope="col">빛 기준</th><th scope="col">1.5m 안쪽</th></tr></thead><tbody>${list.map(p => `<tr><th scope="row"><a href="${r}plant/${enc(p.path)}/">${esc(p.key)}</a></th><td><a href="${p.gr}">${p.by[slug]}개</a></td><td>${p.need ? lx(E.NEED[p.need]) + 'lx' : '없음'}</td><td>${V.WORD[E.judge(p.need, y).state]}</td></tr>`).join('')}</tbody></table>
${ask ? `<h2>AI가 되물은 말</h2><blockquote><p>${esc(ask.q)}</p>${cite(ask)}</blockquote>` : ''}
${lines.length ? `<h2>빛을 적은 문장</h2>${lines.map(x => `<blockquote><p>${esc(x.q)}</p>${cite(x)}</blockquote>`).join('')}` : ''}
<p><a class="btn" href="${r}">내 창에 대 보기</a></p>`,
    });
  }
  for (const [s, face, n] of WIN) {
    const cell = (p, spot, el) => V.WORD[E.judge(p.need, E.year({ ...base, face, spot, line: E.block(el) })).state];
    const sun = roofs.map(el => [el, E.spanHours(E.sunSpans(E.setup({ ...base, face, spot: 1, line: E.block(el) }), 355)), E.year({ ...base, face, spot: 1, line: E.block(el) })]);
    const good = scenePlants.filter(p => cell(p, 2, 15) === '1년 내내');
    page(`window/${s}/`, {
      title: `${n} 거실에 둘 화분 | 창이 고른 화분`, h: `${n} 거실에 둘 화분`,
      desc: `${n} 거실 창에서 건너편 지붕이 15°, 45°일 때 AI가 권한 식물 ${scenePlants.length}종이 1년을 버티는지 자리별로 계산했습니다.`,
      ogLine: `1.5m 안쪽에서 버티는 식물 ${good.length}종`,
      body: r => `<h1>${n} 거실에 둘 화분</h1><p class="lead">앞이 꽤 트인 집(지붕 15°)이라면 유리에서 1.5m 안쪽에서도 <b>${good.length}종</b>이 1년을 버팁니다.${good.length ? ' ' + good.slice(0, 5).map(p => esc(p.key)).join(', ') + (good.length > 5 ? ' 등입니다.' : '입니다.') : ''}</p>
<h2>건너편 지붕이 높아지면</h2><p>유리에서 70cm, 서울, 거실 큰 창.</p><table><thead><tr><th scope="col">지붕</th><th scope="col">동지 볕</th><th scope="col">가장 어두운 때</th></tr></thead><tbody>${sun.map(([el, h, y]) => `<tr><th scope="row">${el}°</th><td>${h ? (Math.round(h * 10) / 10) + '시간' : '없음'}</td><td>${lx(y.min)}lx</td></tr>`).join('')}</tbody></table>
<h2>식물별로</h2><table><thead><tr><th scope="col">식물</th><th scope="col">70cm<small>지붕 45°</small></th><th scope="col">1.5m<small>지붕 30°</small></th></tr></thead><tbody>${scenePlants.map(p => `<tr><th scope="row"><a href="${r}plant/${enc(p.path)}/">${esc(p.key)}</a></th><td>${cell(p, 1, 45)}</td><td>${cell(p, 2, 30)}</td></tr>`).join('')}</tbody></table>
<p class="src">식물 이름: <a href="${GR}/c/${CATEGORY}">GenRank 식물 및 가드닝</a>, ${day(now.week)} 주 측정</p><p><a class="btn" href="${r}#f=${face}">${n}으로 내 창 맞추기</a></p>`,
    });
  }
}
page('week/', {
  title: now ? `${day(now.week)} 주 AI가 권한 화분 ${cur.length}종 | 창이 고른 화분` : '이번 주 화분 | 창이 고른 화분', h: '이번 주 AI가 권한 화분',
  desc: now ? `${day(now.week)} 주 AI 답 ${now.answers}개에 나온 식물 ${cur.length}종과 농촌진흥청 빛 기준. 창 방향을 적은 답은 ${now.dir}개, 밝기를 숫자로 적은 답은 ${now.lux}개였습니다.` : 'GenRank 측정 자료를 받으면 이번 주 AI가 권한 식물과 빛 기준이 올라옵니다.',
  ogLine: now ? `${day(now.week)} 주, 답 ${now.answers}개` : '',
  body: r => now ? `<h1>${day(now.week)} 주, AI가 권한 화분</h1><p class="lead">답 ${now.answers}개 중 빛을 언급한 답은 ${now.talk}개, 창 방향을 적은 답은 ${now.dir}개, 밝기를 숫자로 적은 답은 <b>${now.lux}개</b>입니다.</p>
${changed(r)}<p class="rem"><a href="${r}feed.xml">새 주 소식 피드</a></p>
<p class="src">출처: GenRank.com <a href="${GR}/c/${CATEGORY}">식물 및 가드닝</a>, ${day(now.week)} 주 측정. 개수를 누르면 GenRank의 그 식물 페이지가 열립니다. 새 주가 올라오면 이 표가 바뀝니다.</p>
<table><thead><tr><th scope="col">식물</th><th scope="col">GenRank 답</th><th scope="col">나온 주</th><th scope="col">빛 기준</th></tr></thead><tbody>${cur.map(p => `<tr><th scope="row"><a href="${r}plant/${enc(p.path)}/">${esc(p.key)}</a></th><td><a href="${p.gr}">${p.n}개</a></td><td>${p.weeks}/${weeks.length}</td><td>${p.need ? lx(E.NEED[p.need]) + 'lx' : '없음'}</td></tr>`).join('')}</tbody></table>` : '<h1>이번 주 AI가 권한 화분</h1><p class="lead">아직 받은 측정 자료가 없습니다.</p><p>GenRank의 새 주 측정이 들어오면 여기에 식물 이름과 빛 기준이 올라옵니다.</p>',
});
page('how/', {
  title: '볕과 밝기를 계산하는 법 | 창이 고른 화분', h: '볕과 밝기를 계산하는 법',
  desc: '태양 위치, 건너편 지붕, 창 크기로 화분 자리의 낮 밝기를 구하고 농촌진흥청 광도 기준과 견주는 순서, 쓰지 않은 것과 틀릴 수 있는 곳.', ogLine: '태양 위치, 지붕선, 창 크기, 광도 기준',
  body: () => `<h1>볕과 밝기를 계산하는 법</h1><ol class="how"><li><b>해의 위치</b>는 미국 해양대기청(NOAA)이 공개한 태양 위치 식으로 구합니다. 위도와 경도는 고른 도시의 값입니다.</li><li><b>볕이 닿는 시각</b>은 해에서 화분까지 이은 선이 창틀 안을 지나고 건너편 지붕보다 위에 있을 때만 셉니다.</li><li><b>하늘빛</b>은 화분에서 창 너머로 보이는 하늘 조각을 더합니다. 흐린 날은 국제조명위원회(CIE) 표준 흐린 하늘, 맑은 날은 고르게 밝은 하늘로 칩니다. 바깥 밝기는 북미조명학회(IES) 주광 식을 씁니다.</li><li><b>밝기 숫자</b>는 오전 9시부터 오후 3시까지의 평균입니다. 맑은 날과 흐린 날을 반씩 섞고, 유리에서 30%가 깎이며, 1만 lx를 넘는 빛은 더 쳐 주지 않습니다.</li><li><b>판정</b>은 7일 간격 53번을 모두 견줍니다. 한 번이라도 농촌진흥청 광도 구간의 아래끝에 못 미치면 ‘철 따라’, 늘 못 미치면 ‘못 버팀’입니다.</li></ol>
<h2>AI 답에서 가져온 것</h2><p>GenRank API의 질문별 결과에서 답마다 추출된 식물 이름과 빛을 적은 문장만 씁니다. 학명을 맞춰 가며 농사로 식물과 손으로 이었고, 식물이 아닌 이름은 뺐습니다. 답 전문은 GenRank 질문 페이지에 있습니다.</p>
<ul class="lnk">${Object.keys(QUESTIONS).map(s => `<li>${qlink(s)}${now ? ` ${day(now.week)} 주` : ''}</li>`).join('')}</ul>
<h2>농촌진흥청 자료에서 가져온 것</h2><p>농사로 ‘잎을 관상하는 실내식물’에서 이 사이트에 나오는 식물의 이름, 학명, 광도 구간만 인용합니다. 구간 이름과 숫자는 원문 그대로이고, 밝기 계산과 판정은 이 사이트가 한 것이며 농촌진흥청의 판단이 아닙니다.</p><h2>틀릴 수 있는 곳</h2><p>맑은 날과 흐린 날을 반씩 섞은 것은 어림입니다. 방 안 벽에서 되비친 빛은 넣지 않아 실제보다 조금 어둡게 나오고, 방충망과 커튼과 위층 발코니는 넣지 않아 실제보다 밝게 나옵니다. 폰 센서는 몇 도쯤 어긋날 수 있습니다. 물 주기와 온도는 따지지 않습니다.</p><h2>폰에서 재는 값</h2><p>카메라 화면과 기울기 값은 폰 밖으로 나가지 않습니다. 저장한 창도 이 브라우저에만 남습니다.</p>`,
});
page('404/', { title: '없는 주소 | 창이 고른 화분', h: '없는 주소', desc: '찾는 페이지가 없습니다.', body: r => `<h1>없는 주소입니다</h1><p>이번 주에 이름이 바뀐 식물일 수 있습니다.</p><p><a class="btn" href="${SITE}week/">이번 주 화분 보기</a></p>` });

await mkdir(OUT, { recursive: true });
for (const [p, h] of pages) {
  if (p === '404/') { await writeFile(new URL('404.html', OUT), h.replaceAll('href="../', `href="${SITE}`)); continue; }
  const d = new URL(p.split('/').map(enc).join('/'), OUT); await mkdir(d, { recursive: true }); await writeFile(new URL('index.html', d), h);
}
for (const f of ['engine.mjs', 'view.mjs', 'app.mjs', 'style.css', 'icon.svg']) await copyFile(at('src/' + f), new URL(f, OUT));
await mkdir(new URL('f/', OUT), { recursive: true });
for (const f of ['g8.woff2', 'g5.woff2']) await copyFile(at('fonts/' + f), new URL('f/' + f, OUT));
await writeFile(new URL('manifest.webmanifest', OUT), JSON.stringify({ name: '창이 고른 화분', short_name: '창과 화분', start_url: './', display: 'standalone', background_color: '#DCE3DC', theme_color: '#DCE3DC', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] }));
await writeFile(new URL('robots.txt', OUT), `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
await writeFile(new URL('sitemap.xml', OUT), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(([p]) => p !== '404/').map(([p]) => `<url><loc>${SITE + p.split('/').map(enc).join('/')}</loc></url>`).join('')}</urlset>\n`);
// 새 주 소식(Atom): 주마다 한 줄, 지난주에 없던 이름을 적는다
const feed = weeks.slice(-8).reverse().map(w => { const o = weeks[weeks.indexOf(w) - 1], had = new Set(o?.plants.map(p => p.key)), add = o ? w.plants.filter(p => !had.has(p.key)).map(p => p.key) : []; return `<entry><id>${SITE}week/#${w.week}</id><title>${day(w.week)} 주: AI가 권한 화분 ${w.plants.length}종</title><updated>${w.week}T00:00:00+09:00</updated><link href="${SITE}week/"/><summary>${esc(`AI 답 ${w.answers}개. ` + (!o ? '처음 받은 주입니다.' : add.length ? `새로 나온 이름: ${add.join(', ')}` : '새로 나온 이름은 없습니다.'))}</summary></entry>`; }).join('');
await writeFile(new URL('feed.xml', OUT), `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><id>${SITE}</id><title>창이 고른 화분: 새 주 소식</title><updated>${now?.week || kst(built)}T00:00:00+09:00</updated><link href="${SITE}"/><link rel="self" href="${SITE}feed.xml"/><author><name>창이 고른 화분</name></author>${feed}</feed>\n`);
await writeFile(new URL('.nojekyll', OUT), '');
await writeFile(new URL('og.json', OUT), JSON.stringify(og));
console.log(now ? `${now.week} 주까지 ${weeks.length}주, 식물 ${plants.length}종, ${pages.length}쪽` : `측정 자료 없음: 계산 화면만 ${pages.length}쪽`);
