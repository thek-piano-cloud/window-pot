import * as E from './engine.mjs';
import * as V from './view.mjs';
// 첫 화면(/)만 움직인다: 지붕 끌기, 폰으로 재기, 저장, 꽃집에 보낼 글, 달력 파일. 목록과 숫자는 빌드가 넣은 첫 HTML 에 이미 있다.
// 식물·질문·창 방향별 쪽은 주소가 따로 있다(/plant/<식물>/, /q/<질문>/, /window/<방향>/, tools/build.mjs 가 만든다). 주소 뒤 #f=… 는 내 창 설정을 담아 보내는 링크일 뿐이다.
// 이 파일이 5초 안에 뜨지 않거나 오류가 나면 첫 HTML 의 #slow 안내가 보인다(V.slowNote). 뜨면 맨 아래에서 그 안내를 지우고, 자료가 묵었으면 목록 위에 알린다.
const $ = i => document.getElementById(i), data = JSON.parse($('data').textContent), known = data.plants.filter(p => p.need), doy = E.doyOf(new Date());
const s = { ...V.DEFAULT, line: V.DEFAULT.line.slice() }; let y, t;
const say = m => { $('msg').textContent = m; clearTimeout(t); t = setTimeout(() => $('msg').textContent = '', 6000); };
const store = { get() { try { return localStorage.getItem('window') } catch { return null } }, set(v) { try { localStorage.setItem('window', v); return true } catch { return false } } };

const pack = () => `f=${Math.round(s.face)}&e=${Math.round(s.roof)}&w=${s.win}&s=${s.spot}&p=${s.place}` + (s.traced ? '&l=' + s.line.map(v => Math.round(v)).join('.') : '');
function unpack(h) {
  const q = new URLSearchParams(h), n = (k, lo, hi, d) => { const v = q.has(k) ? Number(q.get(k)) : NaN; return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };
  s.face = n('f', 0, 360, s.face) % 360; s.roof = n('e', 0, 65, s.roof); s.win = Math.round(n('w', 0, 1, s.win)); s.spot = Math.round(n('s', 0, 2, s.spot)); s.place = Math.round(n('p', 0, E.PLACES.length - 1, s.place));
  const l = (q.get('l') || '').split('.').map(Number); s.traced = l.length === E.N && l.every(v => v >= 0 && v <= 85); s.line = s.traced ? l : E.block(s.roof);
}
const link = () => location.href.split('#')[0] + '#' + pack();

function live() { // 끌 때마다: 장면과 한 줄
  y = E.year(s); const p = V.paths(s, doy);
  $('p-sun').setAttribute('d', p.sun); $('p-lit').setAttribute('d', p.lit); $('p-top').setAttribute('cx', p.top.x); $('p-top').setAttribute('cy', p.top.y); $('p-roof').setAttribute('points', p.roof);
  $('grip').setAttribute('transform', `translate(195 ${p.grip})`); $('grip-t').textContent = (s.traced ? '잰 지붕선 ' : '건너편 지붕 ') + Math.round(s.line[18]) + '°';
  for (const g of document.querySelectorAll('.pot')) { const st = E.judge(known.find(p => p.key === g.dataset.k).need, y).state; g.setAttribute('class', 'pot ' + st); g.querySelector('.wd').textContent = V.WORD[st]; }
  $('say').innerHTML = V.headline(s, known, y, doy);
}
function rest() { // 손을 뗀 뒤: 아래 목록들
  $('yr').innerHTML = V.yearChart(y, doy); $('yr-t').textContent = `가장 어두운 때 ${V.lx(y.min)}lx, 가장 밝은 때 ${V.lx(y.max)}lx. 검은 막대가 지금입니다.`;
  if ($('rows')) $('rows').innerHTML = V.rows(s, data.plants, y);
  if ($('reply')) $('reply').textContent = V.reply(s, y);
}
let later; const draw = () => { live(); clearTimeout(later); later = setTimeout(rest, 120); };
function form() {
  $('roof').value = s.roof; $('place').value = s.place;
  for (const [n, v] of [['face', Math.round(s.face / 45) % 8 * 45], ['spot', s.spot], ['win', s.win]]) document.querySelector(`input[name=${n}][value="${v}"]`).checked = true;
}
const roof = v => { s.roof = Math.max(0, Math.min(65, Math.round(v))); s.traced = false; s.line = E.block(s.roof); $('roof').value = s.roof; draw(); };

$('roof').addEventListener('input', e => roof(+e.target.value));
for (const n of ['face', 'spot', 'win']) $(n).addEventListener('change', e => { s[n] = +e.target.value; draw(); });
$('place').addEventListener('change', e => { s.place = +e.target.value; draw(); });
const svg = $('scene'); let grab = null;
const at = e => { const r = svg.getBoundingClientRect(); return (e.clientY - r.top) / r.height * 470; };
$('grip').addEventListener('pointerdown', e => { grab = at(e) - V.Y(s.line[18]); svg.setPointerCapture(e.pointerId); e.preventDefault(); });
svg.addEventListener('pointermove', e => { if (grab !== null) roof((V.G.hor - (at(e) - grab)) / 3.1); });
for (const k of ['pointerup', 'pointercancel']) svg.addEventListener(k, () => grab = null);

async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); say(ok); }
  catch { const a = document.createElement('textarea'); a.value = text; a.className = 'cp'; a.readOnly = true; a.setAttribute('aria-label', '직접 복사할 글'); $('msg').after(a); a.focus(); a.select(); say('자동 복사가 막혀 있습니다. 아래 글을 직접 복사하세요.'); }
}
$('share').addEventListener('click', async () => {
  const text = V.florist(s, known, y, link());
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(text, '꽃집에 보낼 글을 복사했습니다. 문자나 채팅에 붙여 넣으세요.');
});
$('copy')?.addEventListener('click', async e => { await copy($('reply').textContent, '복사했습니다.'); e.target.textContent = '복사했습니다'; setTimeout(() => e.target.textContent = '답 복사', 2500); });
$('save').addEventListener('click', () => {
  const ok = known.filter(p => E.judge(p.need, y).state === 'ok').map(p => p.key);
  say(store.set(JSON.stringify({ h: pack(), week: data.week, ok })) ? '저장했습니다. 다시 열면 이 창으로 시작하고, 새 주가 올라와 있으면 이 창에 맞는 새 화분을 맨 위에 알려 드립니다.' : '이 브라우저는 저장을 막고 있습니다. ‘꽃집에 보낼 글’의 링크로 다시 열 수 있습니다.');
});

// 달력 파일(.ics) 내려받기. 쉼표는 형식에 맞게 \, 로 적는다
function toCal(lines) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.map(l => l.replace(/,/g, '\\,')).join('\r\n')], { type: 'text/calendar' })); a.download = 'window-pot.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// 상태가 바뀌는 날을 달력 파일로
function ics(need) {
  const names = known.filter(p => p.need === need).map(p => p.key).join(', '), c = E.nextChange(need, y, doy), d = new Date(Date.now() + 9 * 36e5 + (c.days || 1) * 864e5), f = x => x.toISOString().slice(0, 10).replace(/-/g, '');
  const t = c.now ? '화분을 창 쪽으로 당기는 날' : '화분을 제자리로 돌려도 되는 날';
  toCal(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//window-pot//KO', 'BEGIN:VEVENT', `UID:${f(d)}-${need}-${doy}@window-pot`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${f(d)}`, `SUMMARY:${t}`, `DESCRIPTION:${names}\\n${V.placeWords(s)}\\n${V.lx(E.NEED[need])}lx 기준\\n${link()}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${t}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ics]'); if (b) b.textContent = ics(b.dataset.ics) + ' 달력 파일을 만들었습니다'; });
// 다시 올 이유: 새 주 측정은 일요일 새벽에 끝나고 일·월·화 아침에 받아 올린다. 월요일 아침마다 알리는 달력 파일을 만든다. 링크에 지금 맞춘 창이 들어 있다
$('remind')?.addEventListener('click', e => {
  const k = new Date(Date.now() + 9 * 36e5), d = new Date(k.getTime() + (((8 - k.getUTCDay()) % 7) || 7) * 864e5), t = '이번 주 AI가 권한 화분 보기';
  toCal(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//window-pot//KO', 'BEGIN:VEVENT', 'UID:weekly@window-pot', `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${d.toISOString().slice(0, 10).replace(/-/g, '')}`, 'RRULE:FREQ=WEEKLY', `SUMMARY:${t}`, `DESCRIPTION:내 창(${V.placeWords(s)})에 맞는 새 화분이 있는지 봅니다\\n${link()}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT10H', `DESCRIPTION:${t}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']);
  e.target.textContent = '달력 파일을 만들었습니다. 월요일 아침마다 알립니다';
});

// ── 창 앞에서 재기 ──
const dlg = $('dlg'); let zero = 0, pts = [], mode = '', last = null, stream, heading = null, wait;
const step = (h, d, b) => { $('dt').textContent = h; $('dd').textContent = d; $('go').textContent = b; };
function onTilt(e) {
  if (e.alpha === null || e.beta === null) return;
  last = E.aim(e.alpha, e.beta, e.gamma);
  heading = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute ? last.az : null;
  $('deg').textContent = `올려본 각 ${Math.round(last.el)}°`;
  if (mode === 'sweep') { pts.push([E.rel(last.az, zero), last.el]); trace(); }
  else if (mode === 'wait' || mode === 'fist') { mode = 'front'; $('fist').hidden = true; dlg.classList.remove('f'); clearTimeout(wait); step('창 정면 맞추기', '화분 놓을 자리에 서서 폰을 세우고 창 한가운데를 똑바로 보세요.', '여기가 정면'); }
}
function trace() { // 지금 보는 곳을 가운데 두고 이미 훑은 지붕선을 겹친다
  const c = E.rel(last.az, zero); $('tr').setAttribute('d', pts.filter((_, i) => i % 3 === 0).map(([a, el], i) => `${i ? 'L' : 'M'}${(195 + (a - c) * 6.5).toFixed(0)} ${(260 - (el - last.el) * 6.5).toFixed(0)}`).join(''));
}
function byFist() { mode = 'fist'; clearTimeout(wait); dlg.classList.add('f'); $('fist').hidden = false; $('deg').textContent = ''; step('주먹으로 재기', '기울기 센서를 쓸 수 없습니다. 팔을 쭉 뻗어 눈높이부터 건너편 지붕까지 주먹을 몇 개 쌓을 수 있는지 세어 보세요. 주먹 하나가 약 10도입니다.', '이 높이로'); }
function close() { mode = ''; removeEventListener('deviceorientation', onTilt); removeEventListener('deviceorientationabsolute', onTilt); stream?.getTracks().forEach(x => x.stop()); stream = null; if (dlg.open) dlg.close(); }
$('measure').addEventListener('click', async () => {
  pts = []; last = null; heading = null; mode = 'wait'; dlg.classList.remove('f'); $('fist').hidden = true; $('tr').setAttribute('d', ''); $('deg').textContent = ''; step('센서 켜는 중', '폰이 물으면 동작 및 방향 접근을 허용해 주세요.', '잠시만요'); dlg.showModal();
  const D = window.DeviceOrientationEvent; if (!D) return byFist();
  if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return byFist(); } catch { return byFist(); } }
  if (mode !== 'wait') return;
  addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onTilt); wait = setTimeout(byFist, 2500);
  try { const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!dlg.open) return m.getTracks().forEach(x => x.stop()); stream = m; $('cam').srcObject = m; await $('cam').play(); } catch { /* 카메라 없이도 각도는 잴 수 있다 */ }
});
$('go').addEventListener('click', () => {
  if (mode === 'front') { zero = last.az; if (heading !== null) s.face = Math.round(heading) % 360; mode = 'ready'; step('지붕선 훑기', '십자를 건너편 지붕 왼쪽 끝에 맞춘 뒤 누르고, 지붕 윤곽을 따라 오른쪽 끝까지 천천히 돌리세요.', '훑기 시작'); }
  else if (mode === 'ready') { mode = 'sweep'; pts = []; step('지붕선 훑는 중', '굴뚝이나 나무도 해를 가리면 따라가세요. 오른쪽 끝에 닿으면 누릅니다.', '다 훑었어요'); }
  else if (mode === 'sweep') {
    const l = E.toLine(pts), w = pts.length ? Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])) : 0;
    if (!l || w < 20) { mode = 'ready'; return step('조금 더 넓게', '좌우로 20도 넘게 훑어야 지붕선이 됩니다. 왼쪽 끝부터 다시 해 보세요.', '다시 훑기'); }
    s.line = l; s.roof = Math.min(65, Math.round(l[18])); s.traced = true; close(); form(); draw(); say(heading === null ? '지붕선을 넣었습니다. 창이 보는 쪽은 직접 골라 주세요.' : `지붕선을 넣었습니다. 창은 ${E.dirName(s.face)}으로 읽었습니다. 다르면 고쳐 주세요.`);
  } else if (mode === 'fist') { const n = Number($('fi').value); if (!(n >= 0 && n <= 7)) return; close(); roof(n * 10); form(); }
});
$('cl').addEventListener('click', close); dlg.addEventListener('close', close);

// 처음: 링크 > 저장한 창 > 기본
let saved = null; try { saved = JSON.parse(store.get()); } catch { /* 깨진 값은 무시 */ }
if (location.hash.length > 1) unpack(location.hash.slice(1)); else if (saved?.h) unpack(saved.h);
form(); live(); rest();
document.documentElement.dataset.on = '1'; $('slow')?.remove();   // 화면이 떴다. 느릴 때의 안내를 지운다
// 묵은 자료: 정적 화면이라 만든 날과 보는 날이 다르다. 보는 날이 측정 주보다 9일 넘게 뒤인데 빌드가 남긴 안내가 없으면 여기서 알린다
const old = data.week ? Math.floor((Date.now() + 9 * 36e5 - Date.parse(data.week)) / 864e5) : 0;
if (old > 9 && $('stale') && !$('stale').firstChild) $('stale').innerHTML = `<p class="warn" role="status">이 목록은 ${old}일 전(${V.day(data.week)} 주) 측정입니다. 새 주 자료를 아직 받지 못했습니다.</p>`;
if (saved?.h && !location.hash && $('back')) {
  const ok = known.filter(p => E.judge(p.need, y).state === 'ok').map(p => p.key), add = ok.filter(k => !(saved.ok || []).includes(k));
  $('back').className = 'back'; $('back').textContent = saved.week === data.week ? '저장한 창으로 열었습니다.' : add.length ? `저장한 창에 맞는 새 화분: ${add.join(', ')}` : '새 주가 올라왔지만 이 창에 맞는 새 화분은 없습니다.';
}
addEventListener('hashchange', () => { unpack(location.hash.slice(1)); form(); draw(); });
