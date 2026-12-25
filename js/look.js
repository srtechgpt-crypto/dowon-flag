// v2.9 화면 품질: 동작 그림(장수 6종)과 이음 땅(1장). 그리기 전용 — 규칙·저장은 건드리지 않음
// 그림판 img/m_<장수>.png: 80×80 칸 한 줄(발끝 76줄). 0 서기 · 1~6 걷기 · 7~12 공격(7~9 준비, 10이 때리는 순간) · 13~15 맞기
export const CELL = 80, FOOT = 76, FRAMES = 16;
export const MOTION_KEYS = (`liubei caopi lord2 guanyu zhangfei jianyong zhaoyun taishici sunqian mizhu gongsun caocao rebelboss huaxiong lubu guanhai
  jiling chengong gaoshun liudai wangzhong xiahoudun rebel rebelA inf inf2 cav cav2 arc arc2 str mifang
  vol_inf vol_arc vol_cav inf3 cav3 arc3 lord3 car car2 car3 sor sor2 sor3 str2 str3 vol_car
  vol_sor zhugeliang huangzhong weiyan bianxi caoren zhangliao zhaofan hanxuan pangtong machao fazheng zhangren xiahouyuan zhanghe yujin
  pangde guanxing zhangbao xuhuang lvmeng zhuran handang luxun menghuo zhurong wutugu tengjia manbing jiangwei wangping madai
  simayi xiahoumao haozhao caozhen guanping zhoucang liaohua maliang chendao yanyan wuyi dengzhi zhangyi mazhong housheng weixu
  songxian kongxiu qinqi xuchu caiyang lidian xiahouen zhangyun chenying baolong lengbao wulan leitong liyan huangquan mengda
  xiahoude liyi xiejing jinhuan hande wangshuang`).split(/\s+/);
export const motionFile = (key) => MOTION_KEYS.includes(key) ? `img/m_${key}.png` : null;
export const sheetOk = (im) => !!im && im.width === CELL * FRAMES && im.height === CELL;
// 동작 act = { k: 'walk'|'atk'|'hit', t0(초), wind(때리기까지 초), until } → 칸 번호. 시간이 지나면 저절로 서기(0)
export function frameOf(act, t) {
  if (!act) return 0;
  const el = t - act.t0;
  if (el < 0) return 0;
  if (act.k === 'walk') return act.until !== undefined && t > act.until ? 0 : 1 + Math.floor(el * 11) % 6;
  if (act.k === 'hit') return el < 0.3 ? 13 + Math.floor(el / 0.1) : 0;
  if (act.k === 'atk') {
    const w = act.wind;
    if (el < w) return 7 + Math.min(2, Math.floor(el / w * 3));
    const s = Math.floor((el - w) / 0.09);
    return s < 3 ? 10 + s : 0;
  }
  return 0;
}
// ---------- 이음 땅 ----------
// 반 칸 어긋난 격자: 타일의 네 모서리 = 네 칸의 한가운데. 그래서 숲·길의 가장자리가 칸 경계선에 놓인다
const LAND = ['grass', 'road', 'forest', 'village1', 'village2', 'mount1', 'mount2', 'water', 'stone'];
// 그 계절 땅에 쓰는 그림들(js/data/themes.js의 이름). 늪은 남만에만
export const landFile = (n, theme) => `img/l_${n}${theme ? '_' + theme : ''}.png`;
export const landFiles = (theme) => [...LAND, ...(!theme || theme === 'jungle' ? ['swamp'] : [])].map((n) => landFile(n, theme));
export const LOOK_FILES = ['', 'autumn', 'snow', 'dry', 'jungle'].flatMap(landFiles);
const CELLS = { '#': 'wall', g: 'gate', S: 'ship', F: 'fire', b: 'bridge' };      // 네모 한 칸짜리는 예전 타일을 그대로 얹음
const USES = { grass: null, road: 'rb', stone: 'cg#', swamp: 'P', water: 'wbS', forest: 'f', village1: 'v', village2: 'v', mount1: 'm', mount2: 'm' };   // 그 그림을 쓰는 지형 글자
// 이 지도에 꼭 있어야 하는 그림만(안 쓰는 그림 하나가 늦어도 새 땅이 나오게, ⑦)
export const needFiles = (map, theme) => [...Object.keys(USES).filter((n) => !USES[n] || map.some((r) => [...USES[n]].some((c) => r.includes(c)))).map((n) => landFile(n, theme)), ...Object.keys(CELLS).filter((c) => map.some((r) => r.includes(c))).map((c) => `img/t_${CELLS[c]}.png`)];
const KNOWN = '.rfmvcg#wbSFP';
export const lookable = (map) => map.every((row) => [...row].every((c) => KNOWN.includes(c)));
// 지도 밖은 가장자리 지형을 이어 씀(집·산은 풀밭, 성벽·성문은 돌바닥, 배·다리는 물로)
const OUT = { '#': 'c', g: 'c', S: 'w', b: 'w', m: '.', v: '.', F: '.' };
export function at(map, x, y) {
  const Y = Math.max(0, Math.min(map.length - 1, y)), X = Math.max(0, Math.min(map[0].length - 1, x)), c = map[Y][X];
  return X !== x || Y !== y ? OUT[c] || c : c;
}
// (x, y) = 타일 왼쪽 위 모서리가 놓이는 칸. ch에 든 글자면 그 지형. 번호: 왼위1 오른위2 왼아래4 오른아래8
export const maskAt = (map, x, y, ch) => (ch.includes(at(map, x, y)) ? 1 : 0) + (ch.includes(at(map, x + 1, y)) ? 2 : 0) + (ch.includes(at(map, x, y + 1)) ? 4 : 0) + (ch.includes(at(map, x + 1, y + 1)) ? 8 : 0);
// 갑판 널 한 칸(32×32 기준, k배). 지도와 배 위 대결 바닥이 같이 씀
export function deck(g, X, Y, x, y, k = 1) {
  const U = 32 * k;
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#8a6340', '#7f5a39', '#916a45', '#7a5636'][i]; g.fillRect(X, Y + i * 8 * k, U, 8 * k); g.fillStyle = '#5b3f27'; g.fillRect(X, Y + (i * 8 + 7) * k, U, k); g.fillRect(X + (hash(x, y * 4 + i) >>> 5) % 30 * k, Y + i * 8 * k, k, 7 * k); }
}
// 다리 방향: 이어진 다리의 왼쪽 끝과 오른쪽 끝이 모두 땅이면 가로로, 아니면 세로로 건넘
export function bridgeFlat(map, x, y) {
  const one = (Y) => {
    let a = x, b = x; while (at(map, a, Y) === 'b' && a >= 0) a--; while (at(map, b, Y) === 'b' && b < map[0].length) b++;
    return !'wS'.includes(at(map, a, Y)) && !'wS'.includes(at(map, b, Y));
  };
  let top = y; while (top > 0 && map[top - 1][x] === 'b') top--;
  for (let Y = top; Y < map.length && map[Y][x] === 'b'; Y++) if (!one(Y)) return false;   // 위아래로 이어진 다리는 방향을 같게
  return true;
}
export const LAYERS = ['road', 'stone', 'swamp', 'water'].map((n) => [n, USES[n]]);
const hash = (x, y) => (((x + 50) * 73856093) ^ ((y + 50) * 19349663)) >>> 0;
// 지도 + 둘레 mx·my칸을 한 장으로. 그림이 하나라도 아직 없으면 null(부르는 쪽이 예전 방식으로 그림)
export function lookMap(map, T, get, mx, my, theme = '') {
  if (!lookable(map)) return null;
  if (!needFiles(map, theme).every((f) => get(f))) return null;
  const L = (n) => get(landFile(n, theme)), grass = L('grass'), forest = L('forest'), v1 = L('village1'), v2 = L('village2'), m1 = L('mount1'), m2 = L('mount2');
  const layers = LAYERS.filter(([, ch]) => map.some((r) => [...ch].some((c) => r.includes(c)))).map(([n, ch]) => [L(n), ch]).filter(([im]) => im);
  const Wn = map[0].length, Hn = map.length, U = 32;
  const s = document.createElement('canvas'); s.width = (Wn + mx * 2) * U; s.height = (Hn + my * 2) * U;
  const g = s.getContext('2d'); g.imageSmoothingEnabled = false;
  const px = (x) => (x + mx) * U, py = (y) => (y + my) * U;
  // 땅·덮개는 반 칸 어긋나게
  for (let y = -my - 1; y < Hn + my; y++) for (let x = -mx - 1; x < Wn + mx; x++) {
    const X = px(x) + U / 2, Y = py(y) + U / 2;
    g.drawImage(grass, X, Y);
    for (const [im, ch] of layers) { const r = maskAt(map, x, y, ch); if (r) g.drawImage(im, r * U, 0, U, U, X, Y, U, U); }
  }
  // 풀밭 얼룩(햇빛·그늘)과 들꽃: 같은 무늬가 되풀이돼 보이지 않게
  for (let y = -my; y < Hn + my; y++) for (let x = -mx; x < Wn + mx; x++) {
    const h = hash(x, y), X = px(x), Y = py(y);
    if (h % 3 === 0 && 'rf.'.includes(at(map, x, y))) {
      const cx = X + 16 + (h >>> 4) % 20 - 10, cy = Y + 16 + (h >>> 9) % 20 - 10, rad = 34 + (h >>> 13) % 26, gr = g.createRadialGradient(cx, cy, 2, cx, cy, rad), c = (h >>> 3) % 2 ? '255,246,170' : '18,58,34';
      gr.addColorStop(0, `rgba(${c},0.15)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    if (at(map, x, y) === '.' && theme !== 'snow' && h % (theme === 'dry' ? 9 : 4) === 1) for (let i = 0; i < 2; i++) {
      const fx = X + 4 + hash(x * 7 + i, y * 3) % 24, fy = Y + 4 + (hash(y * 5 + i, x * 11) >>> 7) % 24;
      g.fillStyle = '#3f7a35'; g.fillRect(fx, fy + 1, 1, 2); g.fillStyle = (theme === 'autumn' ? ['#d9602b', '#c23b22', '#f0c24a'] : theme === 'jungle' ? ['#ff8a5c', '#ffd34d', '#f59ad0'] : ['#fff3c4', '#f7b3c2', '#ffffff'])[(h >>> 6) % 3]; g.fillRect(fx - 1, fy, 3, 1); g.fillRect(fx, fy - 1, 1, 3);
    }
  }
  for (let y = -my - 1; y < Hn + my; y++) for (let x = -mx - 1; x < Wn + mx; x++) {
    const f = maskAt(map, x, y, 'f'); if (f) g.drawImage(forest, f * U, 0, U, U, px(x) + U / 2, py(y) + U / 2, U, U);
  }
  // 성벽·성문·다리·배·불: 한 칸짜리 타일. 벽은 윗면을 밝게, 아래 칸에 그림자를 드리워 높아 보이게
  for (let y = 0; y < Hn; y++) for (let x = 0; x < Wn; x++) {
    const c = map[y][x], im = CELLS[c] && get(`img/t_${CELLS[c]}.png`); if (!im) continue;
    const X = px(x), Y = py(y), to = (X1, Y1) => at(map, X1, Y1);
    if (c === 'b') {
      const v = !bridgeFlat(map, x, y);
      g.save(); g.translate(X + U / 2, Y + U / 2); if (v) g.rotate(Math.PI / 2); g.fillStyle = 'rgba(10,30,60,0.35)'; g.fillRect(-U / 2, -7, U, 19); g.drawImage(im, 0, 7, U, 18, -U / 2, -9, U, 18); g.restore(); continue;
    }
    if (c === 'S') {     // 배: 갑판 널을 이어 깔고 짐은 드문드문, 물 쪽 가장자리는 뱃전
      deck(g, X, Y, x, y);
      const h = hash(x, y) >>> 3; if (h % 7 === 0) { g.drawImage(im, 4, 0, 24, 15, X + 4, Y + 4, 24, 15); } else if (h % 7 === 3) g.drawImage(im, 9, 20, 14, 12, X + 9, Y + 10, 14, 12);
      const w = (X1, Y1) => to(X1, Y1) === 'w'; g.fillStyle = '#4a3220';
      if (w(x, y - 1)) g.fillRect(X, Y, U, 3); if (w(x - 1, y)) g.fillRect(X, Y, 3, U); if (w(x + 1, y)) g.fillRect(X + U - 3, Y, 3, U);
      if (w(x, y + 1)) { g.fillRect(X, Y + U - 3, U, 9); g.fillStyle = '#2f1f14'; g.fillRect(X, Y + U + 3, U, 3); g.fillStyle = 'rgba(10,35,80,0.35)'; g.fillRect(X, Y + U + 6, U, 5); }
      continue;
    }
    g.drawImage(im, X, Y, U, U);
    if (c === '#' || c === 'g') {
      if (c === '#') {
        const top = to(x, y - 1) !== '#' && to(x, y - 1) !== 'g';
        if (top) { g.fillStyle = '#c9ccc6'; g.fillRect(X, Y - 3, U, 6); g.fillStyle = '#8b9190'; g.fillRect(X, Y + 3, U, 2); g.fillStyle = '#c9ccc6'; for (let i = 0; i < 4; i++) g.fillRect(X + i * 8 + 1, Y - 7, 5, 5); g.fillStyle = '#5b6163'; for (let i = 0; i < 4; i++) g.fillRect(X + i * 8 + 6, Y - 7, 1, 5); }
      }
      if (!'#g'.includes(to(x, y + 1))) { const sh = g.createLinearGradient(0, Y + U, 0, Y + U + 11); sh.addColorStop(0, 'rgba(15,20,25,0.50)'); sh.addColorStop(1, 'rgba(15,20,25,0)'); g.fillStyle = sh; g.fillRect(X, Y + U, U, 11); }
    }
  }
  // 산·집: 칸 아래쪽에 세우고 바닥 그림자
  for (let y = 0; y < Hn; y++) for (let x = 0; x < Wn; x++) {
    const c = map[y][x]; if (c !== 'm' && c !== 'v') continue;
    const im = c === 'm' ? ((x + y) % 2 ? m2 : m1) : ((x + y) % 2 ? v2 : v1), k = c === 'm' ? 1 : 0.86;
    const w = Math.round(im.width * k), h = Math.round(im.height * k), X = px(x) + 16, Y = py(y) + 31;
    g.fillStyle = 'rgba(15,35,15,0.30)'; g.beginPath(); g.ellipse(X + 3, Y - 3, w * 0.48, 7, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(im, Math.round(X - w / 2), Y - h, w, h);
  }
  // 화면 크기로 한 번에 키움(칸마다 따로 키우면 이음선이 보임)
  const c = document.createElement('canvas'); c.width = (Wn + mx * 2) * T; c.height = (Hn + my * 2) * T;
  const G = c.getContext('2d', { alpha: false }); G.imageSmoothingEnabled = false; G.drawImage(s, 0, 0, c.width, c.height);
  const x0 = mx * T, y0 = my * T, w = Wn * T, h = Hn * T;
  // 칸 선은 옅게, 싸움터 밖은 어둡게 + 테두리(여기까지만 갈 수 있음)
  G.strokeStyle = 'rgba(20,50,20,0.16)'; G.lineWidth = 1; G.beginPath();
  for (let x = 1; x < Wn; x++) { G.moveTo(x0 + x * T + 0.5, y0); G.lineTo(x0 + x * T + 0.5, y0 + h); }
  for (let y = 1; y < Hn; y++) { G.moveTo(x0, y0 + y * T + 0.5); G.lineTo(x0 + w, y0 + y * T + 0.5); }
  G.stroke();
  G.fillStyle = 'rgba(18,26,20,0.55)'; G.beginPath(); G.rect(0, 0, c.width, c.height); G.rect(x0, y0, w, h); G.fill('evenodd');
  G.strokeStyle = 'rgba(255,236,190,0.55)'; G.lineWidth = 2; G.strokeRect(x0, y0, w, h);
  return { c, ox: x0, oy: y0 };
}
