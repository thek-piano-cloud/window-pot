// 빌드(첫 HTML)와 브라우저가 같이 쓰는 화면 조각
import * as E from './engine.mjs';
export const TIER = { low: '낮은 광도', mid: '중간 광도', high: '높은 광도' };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const lx = v => (v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10).toLocaleString('ko-KR');
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
export const day = w => { const [, m, d] = w.split('-'); return `${+m}월\u00a0${+d}일`; };
export const DEFAULT = { place: 0, win: 1, spot: 2, face: 180, roof: 25, line: E.block(25), traced: false };

// ── 자료 상태를 화면에 알리는 글: API 오류, 묵은 자료, 느린 응답, 빈 결과. 빌드(tools/build.mjs)가 쪽에 넣는다 ──
// status = tools/fetch.mjs 가 남긴 { at: 확인한 날, ok, why: 못 받은 사유 } 또는 null, week = 가장 새 측정 주 또는 null, today = 만든 날
export function notice(status, week, today) {
  const age = week ? Math.round((Date.parse(today) - Date.parse(week)) / 864e5) : 0;
  if (status && !status.ok) return `<p class="warn" role="status">GenRank 자료 확인 ${day(status.at)}: 새 주 자료를 받아 오지 못했습니다(${esc(status.why)}).${week ? ` ${day(week)} 주 자료로 엽니다.` : ' 창 계산만 엽니다.'}</p>`;   // API 오류
  if (week && age > 9) return `<p class="warn" role="status">가장 새 측정이 ${age}일 전(${day(week)} 주)입니다. 새 주가 올라오면 목록이 바뀝니다.</p>`;   // 묵은 자료
  return status && week ? `<p>GenRank 자료 확인 ${day(status.at)}: ${day(week)} 주까지 받았습니다.</p>` : '';
}
// 느린 응답: app.mjs 가 5초 안에 뜨지 않거나, 받지 못했거나, 오류가 나거나, 스크립트가 꺼져 있으면 보인다. app.mjs 가 뜨면 지운다
export const slowNote = (seed, today) => `<p class="warn" id="slow" role="status" hidden>화면이 아직 움직이지 않습니다. 연결이 느리거나 스크립트를 받지 못했을 수 있습니다. 아래 밝기와 목록은 ${seed} 기준으로 ${day(today)}에 셈해 둔 것이라 그대로 읽을 수 있습니다. <button type="button" onclick="location.reload()">다시 열기</button></p><noscript><p class="warn">스크립트가 꺼져 있어 지붕을 끌 수 없습니다. 아래 밝기와 목록은 ${seed} 기준으로 셈해 둔 것입니다.</p></noscript><script>(function(){var d=document,show=function(){var p=d.getElementById("slow");if(p&&!d.documentElement.dataset.on)p.hidden=false};setTimeout(show,5000);addEventListener("error",show,true)})()</script>`;
// 빈 결과: 받아 둔 주가 하나도 없을 때 목록 자리에 넣는다. 가짜 목록으로 채우지 않는다
export const emptyList = status => `<section id="rows0"><h2>AI 추천 목록은 아직 비어 있습니다</h2><p>GenRank에서 이번 주 답을 받지 못했습니다${status && !status.ok ? `(${esc(status.why)})` : ''}. 위의 볕 시각과 밝기 계산은 그대로 쓸 수 있습니다. 화분 라벨에 적힌 광도와 견줘 보세요.</p><ul class="lnk"><li>300lx부터: 낮은 광도 식물</li><li>800lx부터: 중간 광도 식물</li><li>1,500lx부터: 높은 광도 식물</li></ul></section>`;

// 장면 좌표: 가로 390 세로 470. 창 유리 x 18~372, y 14~262
export const G = { x0: 18, x1: 372, top: 14, hor: 250, bench: 398 };
export const X = a => 195 + a * (177 / 75), Y = el => G.hor - el * 3.1;
export function paths(s, doy) {
  const o = E.setup(s), sunP = [], lit = []; let seg = null, top = null;
  for (let m = 300; m <= 1200; m += 10) {
    const p = E.sun(o.lat, o.lon, doy, m / 60), a = E.rel(p.az, o.face);
    if (p.el < 0 || Math.abs(a) > 86) { seg = null; continue; }
    const c = `${X(a).toFixed(1)},${Y(p.el).toFixed(1)}`;
    if (!top || p.el > top.el) top = { el: p.el, x: X(a), y: Y(p.el) };
    sunP.push((sunP.length ? 'L' : 'M') + c);
    if (E.direct(o.win, o.d, o.line, o.face, p)) { lit.push((seg ? 'L' : 'M') + c); seg = 1; } else seg = null;
  }
  const b = [`${X(-90)},${G.hor + 14}`];
  for (let i = 0; i < E.N; i++) {
    const a = -90 + i * E.STEP, y = Y(s.line[i]).toFixed(1);
    if (!s.traced && i && s.line[i] !== s.line[i - 1]) b.push(`${X(a - 2.5).toFixed(1)},${Y(s.line[i - 1]).toFixed(1)}`, `${X(a - 2.5).toFixed(1)},${y}`);
    b.push(`${X(a).toFixed(1)},${y}`);
  }
  b.push(`${X(90)},${G.hor + 14}`);
  return { sun: sunP.join(''), lit: lit.join(''), roof: b.join(' '), grip: Math.min(G.hor - 8, Y(s.line[18]) + 30), top: top || { x: -40, y: 0 } };
}

const LEAF = {
  blade: '<path d="M0 0C-7-24-15-40-20-52-9-44-3-24 0 0ZM0 0C-3-28-6-52-4-70 4-52 5-26 0 0ZM0 0C6-22 12-40 21-56 19-34 11-14 0 0Z"/>',
  feather: '<path d="M0 0Q-9-32-22-54M0 0Q0-34 1-66M0 0Q9-32 23-52" class="st"/><path d="M-22-54q-9 2-8 11 9-1 8-11ZM-16-42q-10 0-11 9 10 1 11-9ZM-10-29q-10 0-11 9 10 1 11-9ZM-16-44q2-9 11-8-1 9-11 8ZM1-66q-7 7 0 13 7-6 0-13ZM0-50q-10-3-13 5 9 5 13-5ZM1-50q10-3 13 5-9 5-13-5ZM0-34q-10-3-13 5 9 5 13-5ZM1-34q10-3 13 5-9 5-13-5ZM23-52q9 2 8 11-9-1-8-11ZM17-40q10 0 11 9-10 1-11-9ZM11-28q10 0 11 9-10 1-11-9Z"/>',
  trail: '<path d="M0-4Q-12-26-24-12-28 4-27 22M0-4Q2-34 20-24 28-10 27 14M0-4Q-4-26-2-36" class="st"/><path d="M-2-36q-13-3-10-16 14 2 10 16ZM-20-16q-14 2-14-11 13-3 14 11ZM-27 4q-11 6-14-6 10-7 14 6ZM-27 24q-9 9-14-1 7-10 14 1ZM20-24q-2-14 11-14 3 12-11 14ZM27-6q3-13 14-8 0 12-14 8ZM27 16q4-11 13-5-2 11-13 5ZM6-22q-3-13 9-16 5 12-9 16Z"/>',
  palm: '<path d="M0 0Q-3-30-1-44M0 0Q5-28 13-38M0 0Q-8-24-16-32" class="st"/><path d="M-1-44Q-19-60-31-42-18-46-1-44ZM-1-44Q-14-70-22-66-14-56-1-44ZM-1-44Q0-72 8-74 8-58-1-44ZM13-38Q22-60 33-54 24-48 13-38ZM13-38Q32-42 35-26 24-34 13-38ZM-16-32Q-33-34-35-18-26-28-16-32Z"/>',
  split: '<path d="M0 0Q-8-24-15-36M0 0Q8-20 17-28M0 0Q-1-34 3-50" class="st"/><path d="M-15-34Q-37-34-33-55L-26-49-25-60-17-53-12-61Q-2-46-15-34ZM17-26Q6-40 18-52L21-44 29-50 28-41 37-40Q35-25 17-26ZM3-48Q-9-58-2-74L3-66 9-75 11-65 19-66Q19-50 3-48Z"/>',
  tree: '<path d="M0 0Q-2-24 0-58M0-24Q-8-30-13-36M0-30Q9-36 13-44" class="st"/><path d="M0-58q-8-9 0-20 9 10 0 20ZM-1-50q-15 2-20-9 14-5 20 9ZM1-46q14 1 20-10-14-5-20 10ZM-13-34q-14 2-18-9 13-4 18 9ZM13-40q14 4 20-6-12-7-20 6ZM-12-37q-3-13 6-17 6 11-6 17ZM10-34q6 11 18 5-6-12-18-5Z"/>',
  broad: '<path d="M0 0Q-8-20-18-30M0 0Q8-22 17-34M0 0V-44" class="st"/><path d="M-17-28Q-36-32-34-54-16-48-17-28ZM16-32Q14-54 32-60 37-38 16-32ZM0-42Q-12-56 0-76 12-56 0-42ZM-5-12Q-24-6-32-20-16-28-5-12ZM5-12Q22-4 31-16 18-26 5-12Z"/>',
  orchid: '<path d="M0 0Q-14-14-32-12-22 0 0 0ZM0 0Q14-16 33-12 22 0 0 0Z"/><path d="M0-2Q-8-50 10-62 22-66 28-54" class="st"/><path class="fl" d="M8-62q-9-1-8-9 9-1 8 9ZM8-62q1-10 9-8 0 9-9 8ZM20-62q-3-9 5-11 5 8-5 11ZM20-62q9-3 12 4-7 6-12-4ZM28-52q8-3 11 4-7 5-11-4ZM28-52q-2 9-9 6 0-8 9-6Z"/>',
};
export const pot = shape => `<g class="leaf">${LEAF[shape] || LEAF.tree}</g><path class="clay" d="M-17 0H17V7H15L11 30H-11L-15 7H-17Z"/>`;
export const WORD = { ok: '1년 내내', part: '철 따라', no: '못 버팀', unknown: '기준 없음' };

export function scene(s, plants, y, doy) {
  const p = paths(s, doy), six = plants.slice(0, 5);
  return `<svg id="scene" viewBox="0 0 390 470" role="img" aria-label="창밖 건너편 지붕과 오늘 해가 지나는 길, 창 안쪽 화분">
<defs><clipPath id="gl"><rect x="18" y="14" width="354" height="248"/></clipPath><pattern id="wd" width="22" height="24" patternUnits="userSpaceOnUse"><rect width="22" height="24" fill="#8A8F88"/><rect x="6" y="8" width="10" height="9" fill="#747A73"/></pattern></defs>
<rect width="390" height="470" fill="#DCE3DC"/><rect x="18" y="14" width="354" height="248" fill="#BFD9E6"/>
<g clip-path="url(#gl)"><path id="p-lit" d="${p.lit}" fill="none" stroke="#FFD84A" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
<polygon id="p-roof" points="${p.roof}" fill="url(#wd)" stroke="#17251C" stroke-width="2"/><path id="p-sun" d="${p.sun}" fill="none" stroke="#17251C" stroke-width="2" stroke-dasharray="2 6"/><circle id="p-top" cx="${p.top.x.toFixed(1)}" cy="${p.top.y.toFixed(1)}" r="8" fill="#FFD84A" stroke="#17251C" stroke-width="2"/></g>
<path d="M195 14V262" stroke="#F6F8F3" stroke-width="7"/><rect x="14" y="10" width="362" height="256" fill="none" stroke="#F6F8F3" stroke-width="9"/><path d="M4 268H386V280H4Z" fill="#F6F8F3"/><path d="M4 280H386" stroke="#17251C" stroke-width="1.5"/>
<g id="grip" transform="translate(195 ${p.grip.toFixed(1)})"><rect x="-74" y="-17" width="148" height="34" rx="3" fill="#17251C"/><path d="M-60-4l5-6 5 6M-60 4l5 6 5-6" fill="none" stroke="#FFD84A" stroke-width="2.5"/><text id="grip-t" x="10" y="5" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">건너편 지붕 ${Math.round(s.line[18])}°</text></g>
<path d="M0 ${G.bench + 30}H390V${G.bench + 38}H0Z" fill="#A9794F"/><path d="M0 ${G.bench + 38}H390" stroke="#17251C" stroke-width="1.5"/>
${six.map((q, i) => { const st = E.judge(q.need, y).state, x = 41 + i * 77; return `<g class="pot ${st}" data-k="${esc(q.key)}" transform="translate(${x.toFixed(1)} ${G.bench})"><g class="body">${pot(q.shape)}</g><text y="54" text-anchor="middle" class="nm" ${q.key.length > 6 ? 'textLength="74" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(q.key)}</text><text y="68" text-anchor="middle" class="wd">${WORD[st]}</text></g>`; }).join('')}
${six.length ? '' : `<text x="195" y="${G.bench + 4}" text-anchor="middle" font-size="14" fill="#17251C">이번 주 AI 추천 화분을 아직 받지 못했습니다</text>`}</svg>`;
}
export const placeWords = s => `${E.dirName(s.face)} ${E.WINDOWS[s.win].name}, ${E.SPOTS[s.spot].note}`;
export function headline(s, plants, y, doy) {
  const spans = E.sunSpans(y.o, doy), known = plants.filter(p => p.need), ok = known.filter(p => E.judge(p.need, y).state === 'ok').length;
  const sunT = spans.length ? `오늘 볕은 <b>${spans.map(([a, b]) => E.hhmm(a) + '~' + E.hhmm(b)).join(', ')}</b>에 화분에 닿습니다.` : '오늘은 볕이 화분에 <b>닿지 않습니다</b>.';
  const c = known.length ? ` AI가 권한 식물 ${known.length}종 가운데 ${ok ? `<b>${ok}종</b>이 이 자리에서 1년을 버팁니다.` : '이 자리에서 1년을 버티는 것은 <b>없습니다</b>.'}` : '';
  return sunT + c;
}
export function yearChart(y, doy) {
  const h = v => 164 - Math.max(0, Math.log10(Math.max(v, 100) / 100) / 2) * 156, w = 358 / 53;
  const line = (v, t) => `<path d="M0 ${h(v).toFixed(1)}H390" stroke="#17251C" stroke-width="1" stroke-dasharray="3 3"/><text x="390" y="${(h(v) - 3).toFixed(1)}" text-anchor="end" font-size="12" fill="#17251C" class="ct">${t}</text>`;
  const now = Math.min(52, Math.floor((doy - 1) / 7));
  return `<svg viewBox="0 0 390 184" role="img" aria-label="한 해 밝기: 가장 어두울 때 ${lx(y.min)}lx, 가장 밝을 때 ${lx(y.max)}lx">${y.lux.map((v, i) => `<rect x="${(i * w).toFixed(1)}" y="${h(v).toFixed(1)}" width="${(w - 1.2).toFixed(1)}" height="${(164 - h(v)).toFixed(1)}" fill="${i === now ? '#17251C' : '#FFD84A'}"/>`).join('')}${line(300, '300')}${line(800, '800')}${line(1500, '1,500lx')}${[1, 4, 7, 10].map(m => `<text x="${((m - 1) * 30.4 / 7 * w).toFixed(1)}" y="180" font-size="12" fill="#17251C">${m}월</text>`).join('')}</svg>`;
}
export function months(j) { // 버티는 철을 월로. 한 달의 네 번 가운데 세 번 넘게 넘기면 그 달로 친다
  const ok = Array.from({ length: 12 }, (_, m) => [0, 1, 2, 3].filter(k => j.good[Math.min(52, Math.round((m * 30.4 + k * 8) / 7))]).length >= 3);
  if (ok.every(Boolean)) return '거의 1년';
  if (!ok.some(Boolean)) return '한 해 며칠만';
  const out = [];
  for (let m = 0; m < 12; m++) if (ok[m] && !ok[(m + 11) % 12]) { let e = m; while (ok[(e + 1) % 12]) e = (e + 1) % 12; out.push(e === m ? `${m + 1}월` : `${m + 1}~${e + 1}월`); }
  return out.join(', ') + '에만';
}
export function rows(s, plants, y, root = '') {
  const g = { ok: [], part: [], no: [], unknown: [] };
  for (const p of plants) { const j = E.judge(p.need, y); g[j.state].push([p, j]); }
  // 식물 이름 → 이 서비스의 그 식물 쪽(/plant/<이름>/), 'GenRank 답 n개' → GenRank.com 의 그 식물 페이지(p.gr = https://www.genrank.com/ko-kr/e/<이름>)
  const row = ([p]) => `<li><a class="n" href="${root}plant/${encodeURIComponent(p.path)}/">${esc(p.key)}</a><a class="g" href="${esc(p.gr)}" title="GenRank.com에서 ${esc(p.key)} 보기">GenRank 답 ${p.n}개</a><span class="r">${p.need ? `${lx(E.NEED[p.need])}lx부터` : p.why === '종마다 기준이 다름' ? '종마다 다름' : '자료 없음'}</span></li>`;
  const sec = (k, t, d) => g[k].length ? `<section class="grp ${k}"><h3>${t} <span>${g[k].length}종</span></h3>${d}<ul>${g[k].map(row).join('')}</ul></section>` : '';
  const move = [...new Set(g.part.map(([p]) => p.need))].map(n => `<div class="mv"><p>${lx(E.NEED[n])}lx 식물은 <b>${months(E.judge(n, y))}</b> 빛이 넉넉합니다. 나머지 철에는 창 쪽으로 당겨 놓으세요.</p><button type="button" data-ics="${n}">옮길 날 달력에 넣기</button></div>`).join('');
  return sec('ok', '여기서 1년 내내 버팁니다', '') + sec('part', '어떤 철에만 버팁니다', move) + sec('no', '이 자리에는 두지 마세요', '<p>한 해 중 가장 밝은 때에도 빛이 모자랍니다.</p>') + sec('unknown', '빛 기준을 못 찾았습니다', '<p>농촌진흥청 자료에 없거나 종마다 기준이 다릅니다. 살 때 물어보세요.</p>');
}
export function florist(s, plants, y, url) {
  const l = plants.filter(p => E.judge(p.need, y).state === 'ok').map(p => p.key);
  const sp = E.spanHours(E.sunSpans(y.o, 355));
  const sun = sp >= 0.5 ? `하루 ${Math.round(sp * 2) / 2}시간쯤 듭니다` : sp ? '하루 30분이 안 됩니다' : '들지 않습니다';
  return `화분 놓을 자리입니다.\n${placeWords(s)}. 건너편 건물이 ${Math.round(s.line[18])}도까지 가립니다.\n한겨울 볕은 ${sun}. 낮 밝기는 계산값으로 ${lx(y.min)}~${lx(y.max)}lx입니다.\n${l.length ? '이 가운데서 골라 주세요: ' + l.slice(0, 8).join(', ') : `${lx(y.min)}lx에서도 버티는 식물이 있을까요?`}\n${url}`;
}
export function reply(s, y) {
  const a = E.spanHours(E.sunSpans(y.o, 355)), b = E.spanHours(E.sunSpans(y.o, 172)), t = v => v ? `하루 ${Math.round(v * 10) / 10}시간 들어오고` : '안 들어오고';
  return `${placeWords(s)}에 둘 거예요. 앞 건물이 ${Math.round(s.line[18])}도까지 가리고, 직사광은 동지에 ${t(a)}, 하지에 ${t(b)}, 낮 밝기는 계산값으로 1년 중 ${lx(y.min)}~${lx(y.max)}lx예요. 이 밝기에서 1년을 버티는 식물만 다시 골라 주세요.`;
}
