// 창 계산. 브라우저와 빌드가 같은 파일을 쓴다.
// 식과 상수의 근거는 /how/ 페이지와 README 에 적었다.
const R = Math.PI / 180;
export const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
export const dirName = az => DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8] + '향';

// 지역: 시도청 소재지의 위도·경도(소수 둘째 자리)
export const PLACES = [
  ['서울', 37.57, 126.98], ['인천', 37.46, 126.71], ['수원', 37.26, 127.03], ['춘천', 37.88, 127.73], ['강릉', 37.75, 128.88],
  ['청주', 36.64, 127.49], ['대전', 36.35, 127.38], ['세종', 36.48, 127.29], ['전주', 35.82, 127.15], ['광주', 35.16, 126.85],
  ['목포', 34.81, 126.39], ['대구', 35.87, 128.60], ['안동', 36.57, 128.73], ['부산', 35.18, 129.08], ['울산', 35.54, 129.31],
  ['창원', 35.23, 128.68], ['제주', 33.50, 126.53],
];
// 창: 너비, 화분 잎 높이에서 창 아래끝·위끝까지(m)
export const WINDOWS = [
  { name: '작은 방 창', w: 1.2, lo: -0.2, hi: 1.0, note: '폭 1.2m, 잎 위로 1m' },
  { name: '거실 큰 창', w: 2.4, lo: -0.4, hi: 1.7, note: '폭 2.4m, 잎 위로 1.7m' },
];
export const SPOTS = [
  { name: '창에 붙여', d: 0.2, note: '유리에서 20cm' },
  { name: '한 걸음 안', d: 0.7, note: '유리에서 70cm' },
  { name: '두 걸음 안', d: 1.5, note: '유리에서 1.5m' },
];
export const GLASS = 0.7;      // 유리 투과율
export const CAP = 10000;      // 농촌진흥청 '높은 광도' 구간의 위끝. 이보다 센 빛은 더 쳐 주지 않는다
export const NEED = { low: 300, mid: 800, high: 1500 };

// 한국시각 기준 태양 위치 (NOAA 식). doy: 1월 1일 = 1, hour: 0~24
export function sun(lat, lon, doy, hour) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (hour - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = ((hour * 60 + eq + 4 * lon - 540) / 4 - 180) * R;
  const la = lat * R;
  const s = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha);
  const el = Math.asin(s);
  const az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(ha));
  return { el: el / R, az: (az / R + 360) % 360 };
}
export const rel = (az, face) => ((az - face + 540) % 360) - 180;

// 하늘선: 창 정면을 0도로 두고 -90도부터 90도까지 5도 간격 37칸, 값은 올려다본 각(도)
export const STEP = 5, N = 37;
export const flat = el => Array(N).fill(el);
// 손가락으로 끄는 기본 건물: 정면이 가장 높고 옆이 트인 한 동
export const block = el => Array.from({ length: N }, (_, i) => {
  const a = Math.abs(-90 + i * STEP);
  return a <= 40 ? el : a <= 55 ? el * 0.55 : Math.min(el, 6);
});
export function skyAt(line, a) {
  const x = (Math.max(-90, Math.min(90, a)) + 90) / STEP, i = Math.min(N - 2, Math.floor(x));
  return line[i] + (line[i + 1] - line[i]) * (x - i);
}

// 화분 잎에서 창을 통해 보이는 하늘. 흐린 하늘(CIE 표준)과 맑은 하늘(고르게 밝다고 침)의 바깥 대비 비율
export function skyShare(win, d, line) {
  const nx = 24, nz = 20, da = win.w / nx, dz = (win.hi - Math.max(0, win.lo)) / nz;
  let cloudy = 0, clear = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -win.w / 2 + (i + .5) * da, z = Math.max(0, win.lo) + (j + .5) * dz;
    const r2 = x * x + d * d + z * z, r = Math.sqrt(r2);
    const s = z / r, el = Math.asin(s) / R, az = Math.atan2(x, d) / R;
    const w = s * (d / r) * da * dz / r2;             // 바닥 면에 떨어지는 몫
    const open = el > skyAt(line, az) ? 1 : 0.1;      // 건물 벽은 하늘의 10% 밝기로 친다
    cloudy += w * open * (1 + 2 * s) / 3 * (9 / (7 * Math.PI));
    clear += w * open / Math.PI;
  }
  return { cloudy: cloudy * GLASS, clear: clear * GLASS };
}
export function direct(win, d, line, face, p) {
  if (p.el <= 0.5) return false;
  const a = rel(p.az, face);
  if (Math.abs(a) >= 88) return false;
  const x = d * Math.tan(a * R), z = d * Math.tan(p.el * R) / Math.cos(a * R);
  return Math.abs(x) <= win.w / 2 && z >= win.lo && z <= win.hi && p.el > skyAt(line, a);
}
// 바깥 밝기(lux): 북미조명학회(IES) 주광 식
const outside = el => { const s = Math.sin(Math.max(0, el) * R); return s <= 0 ? { cloudy: 0, clear: 0, beam: 0 } : { cloudy: 300 + 21000 * s, clear: 800 + 15500 * Math.sqrt(s), beam: 128000 * Math.exp(-0.21 / s) * s }; };

// 그날 9시~15시 평균 밝기. 맑은 날과 흐린 날을 반씩 섞는다
export function dayLux(o, share, doy) {
  let sum = 0, n = 0;
  for (let h = 9; h <= 15.001; h += 0.5) {
    const p = sun(o.lat, o.lon, doy, h), out = outside(p.el);
    const beam = direct(o.win, o.d, o.line, o.face, p) ? out.beam * GLASS : 0;
    sum += Math.min(CAP, out.cloudy * share.cloudy) / 2 + Math.min(CAP, out.clear * share.clear + beam) / 2; n++;
  }
  return sum / n;
}
// 볕이 드는 때: [[시작, 끝], …] (시)
export function sunSpans(o, doy) {
  const out = []; let from = null;
  for (let m = 300; m <= 1200; m += 5) {
    const on = direct(o.win, o.d, o.line, o.face, sun(o.lat, o.lon, doy, m / 60));
    if (on && from === null) from = m;
    if (!on && from !== null) { out.push([from / 60, m / 60]); from = null; }
  }
  return out;
}
export const spanHours = s => s.reduce((t, [a, b]) => t + b - a, 0);
export const setup = s => ({ lat: PLACES[s.place][1], lon: PLACES[s.place][2], win: WINDOWS[s.win], d: SPOTS[s.spot].d, face: s.face, line: s.line });

// 1년치: 7일 간격 53칸
export function year(s) {
  const o = setup(s), share = skyShare(o.win, o.d, o.line), lux = [];
  for (let i = 0; i < 53; i++) lux.push(dayLux(o, share, 1 + i * 7));
  return { o, share, lux, min: Math.min(...lux), max: Math.max(...lux) };
}
// 이 식물이 버티는가. ok: 1년 내내 / part: 어떤 철만 / no: 늘 모자람 / unknown: 광도 자료 없음
export function judge(need, y) {
  if (!need) return { state: 'unknown' };
  const n = NEED[need], good = y.lux.map(v => v >= n);
  if (good.every(Boolean)) return { state: 'ok', need: n };
  if (!good.some(Boolean)) return { state: 'no', need: n };
  return { state: 'part', need: n, good };
}
// part 인 식물에게 오늘 뒤로 처음 상태가 바뀌는 날
export function nextChange(need, y, doy) {
  const n = NEED[need], at = d => dayLux(y.o, y.share, ((d - 1) % 365) + 1) >= n, now = at(doy);
  for (let k = 1; k <= 365; k++) if (at(doy + k) !== now) return { days: k, now };
  return { days: null, now };
}
// 이 방향·자리에서 건너편 지붕을 몇 도까지 견디나 (없으면 null)
export function maxRoof(need, base) {
  let best = null;
  for (let el = 0; el <= 60; el += 5) { if (judge(need, year({ ...base, line: block(el) })).state === 'ok') best = el; else break; }
  return best;
}
export const doyOf = d => { const k = new Date(d.getTime() + 9 * 36e5); return Math.floor((Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5) + 1; };
export const hhmm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

// 폰 뒷면 카메라가 보는 방향. DeviceOrientation 의 alpha·beta·gamma(도) → 방위(북=0, 시계 방향)·올려다본 각
export function aim(alpha, beta, gamma) {
  const a = alpha * R, b = beta * R, g = gamma * R;
  const x = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g));
  const y = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g));
  const z = -Math.cos(b) * Math.cos(g);
  return { az: (Math.atan2(x, y) / R + 360) % 360, el: Math.asin(Math.max(-1, Math.min(1, z))) / R };
}
// 훑은 점들 → 하늘선. 빈 칸은 이웃 값으로 잇고, 훑지 않은 바깥쪽은 가장 가까운 값을 쓴다
export function toLine(points) {
  const b = Array.from({ length: N }, () => []);
  for (const [a, el] of points) { if (Math.abs(a) <= 90) b[Math.round((a + 90) / STEP)].push(Math.max(0, Math.min(85, el))); }
  const v = b.map(l => l.length ? l.sort((p, q) => p - q)[l.length >> 1] : null), known = v.map((x, i) => x === null ? -1 : i).filter(i => i >= 0);
  if (!known.length) return null;
  return v.map((x, i) => {
    if (x !== null) return x;
    const l = known.filter(k => k < i).pop(), r = known.find(k => k > i);
    if (l === undefined) return v[r]; if (r === undefined) return v[l];
    return v[l] + (v[r] - v[l]) * (i - l) / (r - l);
  });
}
