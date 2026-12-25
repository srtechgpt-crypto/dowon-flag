// 전투 화면: 지도·장수 그리기, 누르기, 움직임 보여 주기 (규칙은 rules.js, 저장은 ui.js가 hooks로)
import { THEMES } from './data/themes.js';
import { TERRAIN, SKILLS, statsOf, moveRange, targetsFrom, forecast, fireDamage, healAmount, friends, dist,
  moveUnit, attack, useSkill, useTool, wait, judge, turnLimit, byUid, unitAt, canReach, toolNeed, runEvents,
  skillsOf, skillTargets, skillPreview, affinity, leadUnit, applyTerrain, isRattan, duelTargets, duel, duelPairs, persuadePairs, persuadeTargets, persuade } from './rules.js';
import { endPlayerTurn, allDone } from './battle.js';
import { OFFICERS, SOLDIERS, CLASSES, MAX_LV } from './data/units.js';
import { ITEMS } from './data/items.js';
import { raining, isPool, nextFires, simulate, watchHurt, DIRS, DIR_NAME, DIR_ARROW, dirTo, inSquare, hasKeg, onFire } from './field.js';

import { MOTION_KEYS, motionFile, sheetOk, frameOf, CELL, FOOT, LOOK_FILES, landFile, deck, needFiles, lookable, lookMap } from './look.js';
export const W = 960, H = 540, TOP = 40;
const $ = (id) => document.getElementById(id);
const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
export const nameOf = (u) => proto(u).name;
const clone = (o) => JSON.parse(JSON.stringify(o));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 그림 이름: 이름 있는 장수는 자기 그림, 병사는 병과 그림
const SPRITE = { rebel: 'rebel', rebelA: 'rebelA', inf: 'inf', cav: 'cav', arc: 'arc', str: 'str', car: 'car', sor: 'sor', rebelboss: 'rebelboss', chengyz: 'rebelboss', dengmao: 'rebelboss' };
// 그림 정책(⑤ v1.4 #23): 이름 있는 장수 = 자기 그림(+병과 표), 의용병·일반 병사 = 2·3단계면 그 병과 그림
export const named = (u) => !!OFFICERS[u.key] && !u.key.startsWith('vol_');
export const spriteKey = (u) => !named(u) && CLASSES[u.cls] && CLASSES[u.cls].tier > 1 ? u.cls : (SPRITE[u.key] || u.key);
export const FACE = (key) => `img/f_${key}.png`;
// 장수 얼굴: 이름 있는 장수는 자기 얼굴, 황건적은 황건 두령 얼굴, 그 밖의 병사는 병사 얼굴
export const faceOf = (u) => FACE(OFFICERS[u.key] ? u.key : (u.key === 'rebel' || u.key === 'rebelA') ? 'rebelboss' : 'soldier');

// ---------- 지도 그림(한 번 그려 둠) ----------
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function drawTile(g, ch, x, y, T, r) {
  const X = x * T, Y = y * T;
  const base = { '.': '#d4cba6', r: '#dccfa6', f: '#cdc59e', m: '#c9bea0', v: '#d4cba6', c: '#c4b9a3', g: '#c4b9a3', w: '#8fb0bd', '#': '#7a7064', b: '#8fb0bd', S: '#8a6a45', F: '#d9622b', P: '#6f6a8f' }[ch];
  g.fillStyle = base; g.fillRect(X, Y, T, T);
  // 한지 결
  g.fillStyle = 'rgba(90,70,40,0.06)';
  for (let i = 0; i < 4; i++) g.fillRect(X + r() * T, Y + r() * T, 2 + r() * 4, 1);
  g.lineWidth = Math.max(1, T / 32);
  if (ch === 'F') { g.fillStyle = 'rgba(255,210,80,0.6)'; for (let i = 0; i < 4; i++) g.fillRect(X + r() * T * 0.8, Y + r() * T * 0.8, 4, 6); }
  if (ch === 'P') { g.fillStyle = 'rgba(160,90,190,0.5)'; for (let i = 0; i < 4; i++) g.fillRect(X + r() * T * 0.8, Y + r() * T * 0.8, 3, 3); }
  if (ch === 'S') { g.fillStyle = 'rgba(60,40,20,0.35)'; for (let i = 1; i < 4; i++) g.fillRect(X, Y + T * i / 4, T, 1); }
  if (ch === 'r') { g.fillStyle = 'rgba(150,120,70,0.35)'; g.fillRect(X + T * 0.2, Y, T * 0.6, T); }
  if (ch === 'f') {
    for (let i = 0; i < 3; i++) {
      const cx = X + T * (0.25 + 0.25 * i) + (r() - 0.5) * 6, cy = Y + T * (0.45 + (i % 2) * 0.2);
      g.fillStyle = '#5c4a32'; g.fillRect(cx - 1.5, cy, 3, T * 0.22);
      g.fillStyle = i % 2 ? '#4f6b4a' : '#3f5a3d';
      g.beginPath(); g.arc(cx, cy, T * 0.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(cx - T * 0.06, cy - T * 0.06, T * 0.08, 0, Math.PI * 2); g.fill();
    }
  }
  if (ch === 'm') {
    g.fillStyle = '#8d8170'; g.strokeStyle = '#3b332b';
    g.beginPath(); g.moveTo(X + T * 0.05, Y + T * 0.92); g.lineTo(X + T * 0.45, Y + T * 0.15); g.lineTo(X + T * 0.95, Y + T * 0.92); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#efe8da'; g.beginPath(); g.moveTo(X + T * 0.35, Y + T * 0.34); g.lineTo(X + T * 0.45, Y + T * 0.15); g.lineTo(X + T * 0.56, Y + T * 0.34); g.closePath(); g.fill();
    g.fillStyle = 'rgba(40,30,20,0.25)'; g.beginPath(); g.moveTo(X + T * 0.45, Y + T * 0.15); g.lineTo(X + T * 0.95, Y + T * 0.92); g.lineTo(X + T * 0.6, Y + T * 0.92); g.closePath(); g.fill();
  }
  if (ch === 'v') {
    for (const [ox, oy, s] of [[0.28, 0.5, 0.32], [0.66, 0.66, 0.28]]) {
      const cx = X + T * ox, cy = Y + T * oy, w = T * s;
      g.fillStyle = '#efe4cc'; g.fillRect(cx - w / 2, cy - w * 0.3, w, w * 0.6);
      g.fillStyle = '#6b4a35'; g.beginPath(); g.moveTo(cx - w * 0.65, cy - w * 0.25); g.lineTo(cx, cy - w * 0.75); g.lineTo(cx + w * 0.65, cy - w * 0.25); g.closePath(); g.fill();
      g.fillStyle = '#3b2c22'; g.fillRect(cx - w * 0.1, cy, w * 0.2, w * 0.3);
    }
  }
  if (ch === 'c' || ch === 'g') {
    g.strokeStyle = 'rgba(60,50,40,0.35)';
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X, Y + T * i / 4); g.lineTo(X + T, Y + T * i / 4); g.stroke(); }
    if (ch === 'g') { g.fillStyle = '#3b2c22'; g.beginPath(); g.moveTo(X + T * 0.25, Y + T); g.lineTo(X + T * 0.25, Y + T * 0.45); g.arc(X + T * 0.5, Y + T * 0.45, T * 0.25, Math.PI, 0); g.lineTo(X + T * 0.75, Y + T); g.closePath(); g.fill(); g.fillStyle = '#a8322b'; g.fillRect(X + T * 0.44, Y + T * 0.05, T * 0.12, T * 0.18); }
  }
  if (ch === '#') {
    g.fillStyle = '#5e564c'; g.fillRect(X, Y, T, T * 0.25);
    g.fillStyle = '#8a8072'; for (let i = 0; i < 3; i++) g.fillRect(X + T * (0.05 + i * 0.34), Y, T * 0.22, T * 0.2);
    g.strokeStyle = 'rgba(30,25,20,0.4)'; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X, Y + T * i / 4); g.lineTo(X + T, Y + T * i / 4); g.stroke(); }
  }
  if (ch === 'w' || ch === 'b') {
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 3; i++) { const yy = Y + T * (0.25 + i * 0.25); g.beginPath(); g.moveTo(X + T * 0.1, yy); g.quadraticCurveTo(X + T * 0.3, yy - 4, X + T * 0.5, yy); g.quadraticCurveTo(X + T * 0.7, yy + 4, X + T * 0.9, yy); g.stroke(); }
  }
  if (ch === 'b') {
    g.fillStyle = '#8a6440'; g.fillRect(X + T * 0.12, Y, T * 0.76, T);
    g.strokeStyle = '#4e3a26'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(X + T * 0.12, Y + T * i / 5 + 2); g.lineTo(X + T * 0.88, Y + T * i / 5 + 2); g.stroke(); }
  }
}
// 도트 타일(img/t_*.png, 32×32). 그림이 아직 없으면 그 칸만 손그림(drawTile)으로 — 하나 빠져도 전투는 그대로
export const TILE_FILES = ['grass', 'dirt', 'forest1', 'forest2', 'mount1', 'mount2', 'village1', 'village2',
  'stone', 'gate', 'water', 'bridge', 'wall', 'ship', 'fire', 'swamp', 'grass2', 'grass3'].map((n) => `img/t_${n}.png`);
// v2.5 계절·지역 땅빛이 있는 타일(js/data/themes.js). 풀밭은 세 가지를 섞어 밋밋하지 않게
const THEMED = ['grass', 'grass2', 'grass3', 'forest1', 'forest2', 'mount1', 'mount2', 'village1', 'village2'];
export const THEME_FILES = THEMES.filter(Boolean).flatMap((t) => THEMED.map((n) => `img/t_${n}_${t}.png`));
export const tileFile = (name, theme) => `img/t_${name}${theme && THEMED.includes(name) ? '_' + theme : ''}.png`;
const grassOf = (x, y) => { const h = ((x * 73856093) ^ (y * 19349663)) >>> 0; return h % 7 === 0 ? 'grass2' : h % 11 === 3 ? 'grass3' : 'grass'; };
// 유닛 도트 그림(img/p_*.png) — spriteKey가 돌려주는 이름 전부
export const PIXEL_KEYS = ['liubei', 'caopi', 'lord2', 'guanyu', 'zhangfei', 'jianyong', 'zhaoyun', 'taishici', 'sunqian', 'mizhu', 'gongsun',
  'caocao', 'rebelboss', 'huaxiong', 'lubu', 'guanhai', 'jiling', 'chengong', 'gaoshun', 'liudai', 'wangzhong', 'xiahoudun',
  'rebel', 'rebelA', 'inf', 'inf2', 'cav', 'cav2', 'arc', 'arc2', 'str', 'mifang', 'vol_inf', 'vol_arc', 'vol_cav',
  'inf3', 'cav3', 'arc3', 'lord3', 'car', 'car2', 'car3', 'sor', 'sor2', 'sor3', 'str2', 'str3', 'vol_car', 'vol_sor',
  'zhugeliang', 'huangzhong', 'weiyan', 'bianxi', 'caoren', 'zhangliao', 'zhaofan', 'hanxuan',
  'pangtong', 'machao', 'fazheng', 'zhangren', 'xiahouyuan', 'zhanghe', 'yujin', 'pangde',
  'guanxing', 'zhangbao', 'xuhuang', 'lvmeng', 'zhuran', 'handang', 'luxun', 'menghuo', 'zhurong', 'wutugu', 'tengjia', 'manbing',
  'jiangwei', 'wangping', 'madai', 'simayi', 'xiahoumao', 'haozhao', 'caozhen',
  'guanping', 'zhoucang', 'liaohua', 'maliang', 'chendao', 'yanyan', 'wuyi', 'dengzhi', 'zhangyi', 'mazhong',
  // v2.2
  'housheng', 'weixu', 'songxian', 'kongxiu', 'qinqi', 'xuchu', 'caiyang', 'lidian', 'xiahouen', 'zhangyun', 'chenying', 'baolong', 'lengbao', 'wulan', 'leitong', 'liyan', 'huangquan', 'mengda', 'xiahoude', 'liyi', 'xiejing', 'jinhuan', 'hande', 'wangshuang'];
// 병과 표(지도·장수 화면): 갈래 글자 + 단계 별
export const CLS_MARK = { lord: '군', inf: '보', cav: '기', car: '차', arc: '궁', str: '책', sor: '술', ban: '적' };
export const stars = (cls) => '★'.repeat(CLASSES[cls] ? CLASSES[cls].tier : 1);
export const PIXEL_FILES = ['img/o_keg.png', ...MOTION_KEYS.map(motionFile), ...LOOK_FILES, ...TILE_FILES, ...THEME_FILES, ...PIXEL_KEYS.map((k) => `img/p_${k}.png`)];
const ROADLIKE = 'rbgcv';
export function cellTiles(st, x, y) {
  const ch = st.map[y][x], alt = (x + y) % 2 ? 2 : 1;
  const at = (X, Y) => (Y < 0 || Y >= st.map.length || X < 0 || X >= st.map[0].length) ? null : st.map[Y][X];
  switch (ch) {
    case 'f': return [`forest${alt}`];
    case 'm': return [`mount${alt}`];
    case 'v': return [`village${alt}`];
    case 'c': return ['stone'];
    case 'g': return ['gate'];
    case '#': return ['wall'];
    case 'w': return ['water'];
    case 'S': return ['ship'];
    case 'F': return ['fire'];      // v1.7 이릉 불길
    case 'P': return ['swamp'];     // v1.7 독룡동 독 늪
    case 'b': { const rl = (t) => t !== null && ROADLIKE.includes(t); const v = rl(at(x, y - 1)) || rl(at(x, y + 1)); return ['water', v ? 'bridge|v' : 'bridge']; }
    case 'r': {
      const link = (X, Y) => { const t = at(X, Y); return t === null || ROADLIKE.includes(t); };
      return ['grass', `road|${link(x, y - 1) ? 1 : 0}${link(x + 1, y) ? 1 : 0}${link(x, y + 1) ? 1 : 0}${link(x - 1, y) ? 1 : 0}`];
    }
    default: return ['grass'];
  }
}
function drawPixelCell(g, st, x, y, T, get, theme) {
  const parts = cellTiles(st, x, y), X = x * T, Y = y * T;
  for (const p of parts) {
    const [name, opt] = p.split('|');
    if (name === 'road') {
      const im = get('img/t_dirt.png'); if (!im) return false;
      const w = Math.round(T * 0.46), o = Math.round((T - w) / 2), [n, e, s, wst] = opt.split('').map(Number);
      const rects = [[o, o, w, w]];
      if (n) rects.push([o, 0, w, o]); if (s) rects.push([o, o + w, w, T - o - w]);
      if (wst) rects.push([0, o, o, w]); if (e) rects.push([o + w, o, T - o - w, w]);
      for (const [rx, ry, rw, rh] of rects) g.drawImage(im, rx * 32 / T, ry * 32 / T, rw * 32 / T, rh * 32 / T, X + rx, Y + ry, rw, rh);
      continue;
    }
    const im = get(tileFile(name === 'grass' ? grassOf(x, y) : name, theme)); if (!im) return false;
    if (opt === 'v') { g.save(); g.translate(X + T / 2, Y + T / 2); g.rotate(Math.PI / 2); g.drawImage(im, -T / 2, -T / 2, T, T); g.restore(); }
    else g.drawImage(im, X, Y, T, T);
  }
  return true;
}
// 지도 한 장을 그린다. get(src) → 읽힌 Image|null. 반환: { c: canvas, done: 도트로 그린 칸 수 }
// 그리기용 지도: 길이 대각선으로만 이어진 곳은 모퉁이 풀밭 한 칸에 길을 이어 그린다(규칙 지도는 그대로)
function drawMap(map) {
  const m = map.map((row) => row.split('')), H = m.length, W = m[0].length;
  const at = (x, y) => (y < 0 || y >= H || x < 0 || x >= W) ? null : map[y][x];
  const road = (t) => t === 'r' || t === 'b' || t === 'g';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) !== 'r') continue;
    for (const [dx, dy] of [[1, 1], [-1, 1]]) {
      if (at(x + dx, y + dy) !== 'r' || road(at(x + dx, y)) || road(at(x, y + dy))) continue;
      if (at(x + dx, y) === '.') m[y][x + dx] = 'r'; else if (at(x, y + dy) === '.') m[y + dy][x] = 'r';
    }
  }
  return m.map((row) => row.join(''));
}
export function mapImage(st0, T, get = () => null, grid = true, theme = '') {
  const st = { map: drawMap(st0.map) };
  const c = document.createElement('canvas');
  const Wn = st.map[0].length, Hn = st.map.length;
  c.width = Wn * T; c.height = Hn * T;
  const g = c.getContext('2d'), r = rnd(12345);
  g.imageSmoothingEnabled = false;
  let done = 0;
  for (let y = 0; y < Hn; y++) for (let x = 0; x < Wn; x++) {
    // 손그림을 먼저 깔고(그림이 없을 때 대신), 도트가 다 있으면 그 위에 덮는다
    const save = r();
    if (drawPixelCell(g, st, x, y, T, get, theme)) done++;
    else { const rr = rnd(Math.floor(save * 1e9) + 1); drawTile(g, st.map[y][x], x, y, T, rr); }
  }
  if (!grid) return { c, done };
  g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 1;
  for (let x = 0; x <= Wn; x++) { g.beginPath(); g.moveTo(x * T + 0.5, 0); g.lineTo(x * T + 0.5, Hn * T); g.stroke(); }
  for (let y = 0; y <= Hn; y++) { g.beginPath(); g.moveTo(0, y * T + 0.5); g.lineTo(Wn * T, y * T + 0.5); g.stroke(); }
  return { c, done };
}

// ---------- 전투 화면 ----------
export class BattleView {
  // hooks: { img(src) → Image|null, save(st) → Promise, result(kind, st), sfx(name), title }
  constructor(canvas, st, hooks) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.h = hooks;
    this.st = st; this.ds = clone(st);              // st = 규칙 상태, ds = 보이는 상태(움직임 보여 주는 중엔 늦게 따라옴)
    const Wn = st.map[0].length, Hn = st.map.length;
    this.look = lookable(st.map);                     // v2.9: 새 땅·동작·대결 무대(모르는 지형 글자가 있으면 예전 방식)
    this.T = Math.round(Math.max(48, Math.min(72, Math.min(W / Wn, (H - TOP) / (Hn + (this.look ? 0.45 : 0))))));   // 첫 줄 머리가 위쪽 막대에 안 가리게
    this.mapW = Wn * this.T; this.mapH = Hn * this.T;
    this.cells = Wn * Hn;
    this.remap();
    this.cam = { x: 0, y: 0 }; this.clampCam();
    const lord = leadUnit(st);
    if (lord) this.centerOn(lord.x, lord.y);
    this.mode = 'idle'; this.sel = null; this.busy = false; this.fx = []; this.t = 0;
    this.bindInput(); this.bindHud();
    this.updateHud();
    $('hud').hidden = false;
    this.guide();
  }
  destroy() { this.dead = true; if (this.tapOff) this.tapOff(); $('hud').hidden = true; this.hideMenus(); this.cv.onpointerdown = this.cv.onpointermove = this.cv.onpointerup = null; }

  // 지도 그림은 이 화면이 가진다. 도트 타일이 더 읽힐 때마다 다시 그림(다 그렸으면 멈춤)
  remap(map = this.st.map) {                     // ⑦ v1.6 #4: 재생 중에는 그 사건까지의 지도(d.map)
    this.mapNow = map; this.big = null;
    if (this.look && lookable(map)) { const mx = Math.max(1, Math.ceil((W - this.mapW) / 2 / this.T)); this.big = lookMap(drawMap(map), this.T, (src) => this.h.img(src), mx, 2, this.h.theme); }
    const m = mapImage({ map }, this.T, (src) => this.h.img(src), true, this.h.theme);
    this.img = m.c; this.mapDone = m.done;
  }
  clampCam() {
    const vw = W, vh = H - TOP;
    this.cam.x = this.mapW <= vw ? -(vw - this.mapW) / 2 : Math.max(0, Math.min(this.mapW - vw, this.cam.x));
    this.cam.y = this.mapH <= vh ? -(vh - this.mapH) * (this.look ? 0.85 : 0.5) : Math.max(this.look ? -Math.round(this.T * 0.45) : 0, Math.min(this.mapH - vh, this.cam.y));
  }
  centerOn(x, y) { this.cam.x = x * this.T + this.T / 2 - W / 2; this.cam.y = y * this.T + this.T / 2 - (H - TOP) / 2; this.clampCam(); }
  toScreen(x, y) { return [x * this.T - this.cam.x, y * this.T - this.cam.y + TOP]; }
  toTile(px, py) { return [Math.floor((px + this.cam.x) / this.T), Math.floor((py - TOP + this.cam.y) / this.T)]; }

  // ---------- 그리기 ----------
  draw(dt) {
    this.t += dt / 1000;
    const g = this.g, T = this.T;
    // 도트 타일이 새로 읽혔을 때만 지도를 다시 그림(⑦ 하: 상태가 그대로면 다시 그리지 않음)
    if (this.mapDone < this.cells && (this.remapAt = (this.remapAt || 0) + dt) > 500) {
      this.remapAt = 0;
      const have = [...TILE_FILES, ...THEME_FILES].filter((f) => this.h.img(f)).length;
      if (have !== this.tilesHave) { this.tilesHave = have; this.remap(this.ds && this.ds.map ? this.ds.map : this.st.map); }
    }
    g.fillStyle = '#2b2420'; g.fillRect(0, 0, W, H);
    if (this.look && !this.big && (this.bigAt = (this.bigAt || 0) + dt) > 300 && needFiles(this.mapNow, this.h.theme).every((f) => this.h.img(f))) { this.bigAt = 0; if (lookable(this.mapNow)) this.remap(this.mapNow); }
    if (this.big) g.drawImage(this.big.c, Math.round(-this.cam.x) - this.big.ox, Math.round(TOP - this.cam.y) - this.big.oy);
    else g.drawImage(this.img, -this.cam.x, TOP - this.cam.y);
    const st = this.ds;
    this.drawField(st);
    // 탈출 깃발
    for (const w of st.win.type === 'any' ? st.win.list : [st.win]) if (w.type === 'escape') { const [sx, sy] = this.toScreen(w.x, w.y); this.flag(sx + T / 2, sy + T * 0.9, T, '#d9a520'); }
    // 범위 표시
    if (this.range) for (const k of this.range.keys()) { const [x, y] = k.split(',').map(Number); this.tileFill(x, y, this.rangeColor || 'rgba(60,110,200,0.32)'); }
    if (this.reach) for (const k of this.reach) { const [x, y] = k.split(',').map(Number); this.tileFill(x, y, 'rgba(200,50,40,0.30)'); }
    if (this.targets) for (const u of this.targets) this.tileFill(u.x, u.y, 'rgba(220,40,30,0.45)', true);
    if (this.pend) this.tileFill(this.pend.x, this.pend.y, 'rgba(255,230,120,0.45)', true);
    // 장수(위 줄부터)
    const list = st.units.filter((u) => !u.out || u.fade > 0).sort((a, b) => a.y - b.y);
    for (const u of list) this.drawUnit(u);
    for (const u of list) this.drawBars(u);
    this.drawMeets(st);
    this.drawPlan();
    if (raining(st)) this.drawRain();
    // 떠오르는 숫자
    for (const f of this.fx) {
      f.t += dt; const k = f.t / f.life;
      g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
      g.font = `900 ${f.size || 30}px Pretendard, "Malgun Gothic", sans-serif`; g.textAlign = 'center';
      g.lineWidth = 5; g.strokeStyle = '#2b2420'; g.strokeText(f.text, f.x, f.y - k * 34); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y - k * 34);
      g.restore();
    }
    this.fx = this.fx.filter((f) => f.t < f.life);
    if (this.duelSt) this.drawDuel(dt);
  }
  // v2.2: 일기토·설득 상대 머리 위 표(짝이 되는 우리 장수가 싸움터에 있을 때만)
  drawMeets(st) {
    const g = this.g, T = this.T, here = new Set(st.units.filter((u) => u.side === 'p' && !u.out).map((u) => u.key)), done = st.duelsDone || [], seen = new Set();
    const later = (d) => d.from > st.turn ? ` ${d.from}턴~` : '';
    const rows = [...(st.train === undefined ? persuadePairs(st) : []).map((d) => [d, '설득' + later(d), '#2f7d5b']), ...duelPairs(st).filter((d) => !done.includes(`${d.a}>${d.b}`)).map((d) => [d, '일기토' + later(d), '#b3261e'])];
    for (const [d, word, col] of rows) {
      const t = byUid(st, d.b);
      if (!t || t.out || t.side !== 'e' || seen.has(d.b) || !(d.a === 'any' || here.has(d.a))) continue;
      seen.add(d.b);
      const w = word.length * 12 + 10, x = (t.ax ?? t.x) * T - this.cam.x + T / 2, y = Math.max(this.look ? TOP + 13 : -99, (t.ay ?? t.y) * T - this.cam.y + TOP - 10) + Math.sin(this.t * 3) * 1.5;
      g.save(); g.fillStyle = col; g.strokeStyle = '#ffe9b0'; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(x - w / 2, y - 9, w, 18, 5); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '800 12px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, x, y + 0.5);
      g.restore();
    }
  }
  // v2.8 싸움터: 웅덩이 → 탄 자리 → 불 → 다음 턴 번질 칸 → 화약통 → 경계 칸
  drawField(st) {
    if (!st.fires) return;
    const g = this.g, T = this.T, each = (keys, fn) => { for (const k of keys) { const [x, y] = k.split(',').map(Number), [sx, sy] = this.toScreen(x, y); fn(sx, sy, x, y); } };
    if (raining(st)) {
      g.fillStyle = 'rgba(20,35,60,0.22)'; g.fillRect(-this.cam.x, TOP - this.cam.y, this.mapW, this.mapH);
      for (let y = 0; y < st.map.length; y++) for (let x = 0; x < st.map[0].length; x++) {
        if (!isPool(st, x, y)) continue;
        const [sx, sy] = this.toScreen(x, y), l = isPool(st, x - 1, y), r = isPool(st, x + 1, y), u = isPool(st, x, y - 1), d = isPool(st, x, y + 1), p = T * 0.1, q = T * 0.3;
        g.fillStyle = 'rgba(70,130,190,0.62)'; g.beginPath();
        g.roundRect(sx + (l ? 0 : p), sy + (u ? 0 : p), T - (l ? 0 : p) - (r ? 0 : p), T - (u ? 0 : p) - (d ? 0 : p), [l || u ? 0 : q, r || u ? 0 : q, r || d ? 0 : q, l || d ? 0 : q]); g.fill();
        const k = (this.t * 0.8 + ((x * 7 + y * 13) % 10) / 10) % 1;
        g.strokeStyle = `rgba(220,240,255,${0.7 * (1 - k)})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(sx + T * (0.35 + ((x + y) % 3) * 0.14), sy + T * 0.55, T * 0.2 * k + 1, T * 0.1 * k + 1, 0, 0, Math.PI * 2); g.stroke();
      }
    }
    each(st.burnt || [], (sx, sy) => { g.fillStyle = 'rgba(25,18,14,0.62)'; g.fillRect(sx, sy, T, T); });
    const fire = this.h.img('img/t_fire.png');
    each(Object.keys(st.fires), (sx, sy, x) => {
      if (fire) { g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = 0.82 + Math.sin(this.t * 7 + x) * 0.14; g.drawImage(fire, sx, sy, T, T); g.restore(); }
      else { g.fillStyle = 'rgba(230,90,20,0.6)'; g.fillRect(sx, sy, T, T); }
    });
    each(nextFires(st), (sx, sy) => { g.save(); g.setLineDash([5, 4]); g.lineDashOffset = -this.t * 12; g.strokeStyle = '#ff9a3c'; g.lineWidth = 3; g.strokeRect(sx + 3, sy + 3, T - 6, T - 6); g.restore(); });
    const keg = this.h.img('img/o_keg.png');
    each(st.kegs || [], (sx, sy) => {
      if (keg) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(keg, sx + T * 0.08, sy + T * 0.04, T * 0.84, T * 0.84); g.restore(); }
      else { g.fillStyle = '#7a3d1c'; g.beginPath(); g.roundRect(sx + T * 0.24, sy + T * 0.18, T * 0.52, T * 0.66, 8); g.fill(); g.fillStyle = '#e0b15a'; g.fillRect(sx + T * 0.24, sy + T * 0.32, T * 0.52, 4); g.fillRect(sx + T * 0.24, sy + T * 0.64, T * 0.52, 4); }
    });
    // 경계 중인 적의 칸은 늘, 우리 편은 그 장수를 골랐을 때만
    for (const u of st.units) {
      if (u.out || !u.fx || !u.fx.watch || (u.side !== 'e' && this.sel !== u)) continue;
      for (let y = 0; y < st.map.length; y++) for (let x = 0; x < st.map[0].length; x++) {
        if (!canReach(u, u.x, u.y, x, y) || unitAt(st, x, y)) continue;
        const [sx, sy] = this.toScreen(x, y);
        g.fillStyle = 'rgba(200,60,40,0.16)'; g.fillRect(sx + 1, sy + 1, T - 2, T - 2);
        g.strokeStyle = 'rgba(200,50,40,0.75)'; g.lineWidth = 2; g.beginPath(); g.arc(sx + T / 2, sy + T / 2, T * 0.14, 0, Math.PI * 2); g.moveTo(sx + T / 2, sy + T * 0.26); g.lineTo(sx + T / 2, sy + T * 0.74); g.moveTo(sx + T * 0.26, sy + T / 2); g.lineTo(sx + T * 0.74, sy + T / 2); g.stroke();
      }
    }
  }
  drawRain() {
    const g = this.g; g.save(); g.beginPath(); g.rect(-this.cam.x, TOP - this.cam.y, this.mapW, this.mapH); g.clip(); g.strokeStyle = 'rgba(210,228,250,0.42)'; g.lineWidth = 1.4; g.beginPath();
    for (let i = 0; i < 90; i++) { const x = ((i * 0.618034) % 1) * (W + 40) - 10, y = TOP + (((i * 0.7548777) % 1) * (H - TOP + 30) + this.t * (520 + (i % 5) * 60)) % (H - TOP + 30) - 20; g.moveTo(x, y); g.lineTo(x - 5, y + 17); }
    g.stroke(); g.restore();
  }
  // 예상: 밀려날 곳(화살표), 불붙을 숲, 터질 화약통 둘레
  drawPlan() {
    const P = this.plan; if (!P || this.mode !== 'target') return;
    const g = this.g, T = this.T;
    for (const k of P.fires) { const [x, y] = k.split(',').map(Number); this.tileFill(x, y, 'rgba(255,120,30,0.45)', true); }
    for (const [x, y] of P.booms) { const [sx, sy] = this.toScreen(x, y); g.save(); g.strokeStyle = '#ffb347'; g.lineWidth = 4; g.setLineDash([8, 5]); g.beginPath(); g.arc(sx + T / 2, sy + T / 2, T * 1.35, 0, Math.PI * 2); g.stroke(); g.restore(); }
    for (const [a, b] of P.moves) {
      const [x1, y1] = this.toScreen(...a), [x2, y2] = this.toScreen(...b), ang = Math.atan2(y2 - y1, x2 - x1), ex = x2 + T / 2, ey = y2 + T / 2;
      this.tileFill(b[0], b[1], 'rgba(255,230,120,0.4)', true);
      g.save(); g.strokeStyle = '#2b2420'; g.lineWidth = 11; g.lineCap = 'round';
      for (const [col, w] of [['#2b2420', 11], ['#ffe08a', 6]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1 + T / 2, y1 + T / 2); g.lineTo(ex, ey); g.moveTo(ex - 13 * Math.cos(ang - 0.6), ey - 13 * Math.sin(ang - 0.6)); g.lineTo(ex, ey); g.lineTo(ex - 13 * Math.cos(ang + 0.6), ey - 13 * Math.sin(ang + 0.6)); g.stroke(); }
      g.restore();
    }
  }
  tileFill(x, y, color, ring = false) {
    const [sx, sy] = this.toScreen(x, y), T = this.T, g = this.g;
    g.fillStyle = color; g.fillRect(sx + 1, sy + 1, T - 2, T - 2);
    if (ring) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.strokeRect(sx + 2, sy + 2, T - 4, T - 4); }
  }
  flag(x, y, T, color) {
    const g = this.g; g.fillStyle = '#3b2c22'; g.fillRect(x - 2, y - T * 0.8, 3, T * 0.8);
    g.fillStyle = color; g.beginPath(); g.moveTo(x + 1, y - T * 0.8); g.lineTo(x + T * 0.4, y - T * 0.68); g.lineTo(x + 1, y - T * 0.55); g.closePath(); g.fill();
  }
  // v2.9 동작 그림
  motion(u) { return this.look ? motionFile(spriteKey(u)) : null; }
  drawUnit(u) {
    const g = this.g, T = this.T;
    const px = u.ax ?? u.x, py = u.ay ?? u.y;
    const sx = px * T - this.cam.x, sy = py * T - this.cam.y + TOP;
    const sideCol = { p: '#355f8a', a: '#3f6b4f', e: '#a8322b' }[u.side];
    g.save();
    if (u.out) g.globalAlpha = Math.max(0, u.fade || 0);
    else if (u.appear > 0) g.globalAlpha = Math.max(0, 1 - u.appear);
    if (this.look) { g.fillStyle = 'rgba(12,30,14,0.38)'; g.beginPath(); g.ellipse(sx + T * 0.54, sy + T * 0.9, T * 0.42, T * 0.13, 0, 0, Math.PI * 2); g.fill(); }
    // 바닥 원(편 색)
    g.fillStyle = sideCol; g.globalAlpha *= 0.85;
    g.beginPath(); g.ellipse(sx + T / 2, sy + T * 0.86, T * 0.36, T * 0.12, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha /= 0.85;
    const key = spriteKey(u);
    const pix = this.h.img(`img/p_${key}.png`);
    const im = pix || this.h.img(`img/u_${key}.png`);
    const mf = this.motion(u), sheet0 = mf && this.h.img(mf), sheet = sheetOk(sheet0) ? sheet0 : null, face = u.act && u.act.face && frameOf(u.act, this.t) ? u.act.face : u.side === 'e' ? -1 : 1;
    const done = u.done && u.side === 'p' && this.ds.phase === 'p';
    if (done) g.filter = 'grayscale(0.85) brightness(0.9)';
    if (im || sheet) {
      // 도트(48×48, 발끝 맨 아래 줄): 배율 T/32, 발을 칸 아래쪽에. 옛 그림: 높이 T*1.18
      const hgt = pix || !im ? 48 * T / 32 : T * 1.18, wid = pix || !im ? hgt : im.width * hgt / im.height;
      const foot = pix ? T * 0.94 : T * 0.9;
      const bob = u.side === this.ds.phase && !u.done ? Math.sin(this.t * 4 + px) * (pix ? 1.5 : 1.2) : 0;
      g.save();
      g.imageSmoothingEnabled = !pix;
      if (face < 0) { g.translate(sx + T / 2, 0); g.scale(-1, 1); g.translate(-(sx + T / 2), 0); }
      if (sheet) { const f = frameOf(u.act, this.t), z = T / 32; g.imageSmoothingEnabled = false; g.drawImage(sheet, f * CELL, 0, CELL, CELL, Math.round(sx + T / 2 - CELL / 2 * z), Math.round(sy + T * 0.94 - FOOT * z + (f ? 0 : Math.round(bob))), CELL * z, CELL * z); }
      else g.drawImage(im, Math.round(sx + T / 2 - wid / 2), Math.round(sy + foot - hgt + (pix ? Math.round(bob) : bob)), wid, hgt);
      g.restore();
    } else {
      g.fillStyle = sideCol; g.beginPath(); g.arc(sx + T / 2, sy + T / 2, T * 0.34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = `700 ${Math.round(T * 0.32)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(nameOf(u)[0], sx + T / 2, sy + T / 2);
    }
    g.filter = 'none';
    if (u.hit > 0) { g.globalAlpha = Math.min(1, u.hit); g.fillStyle = 'rgba(255,60,40,0.45)'; g.fillRect(sx + 4, sy + 4, T - 8, T - 8); g.globalAlpha = 1; }
    // 병과 표(왼쪽 위 작은 깃발: 갈래 글자, 단계만큼 점) — 이름 있는 장수는 그림이 안 바뀌어 이것으로 단계를 봄
    const C = CLASSES[u.cls];
    if (C) {
      const bw = Math.round(T * (this.look ? 0.27 : 0.34)), bh = Math.round(T * (this.look ? 0.25 : 0.3)), bx = sx + 1, by = this.look ? sy + T - bh - 5 : sy + 1;
      g.fillStyle = sideCol; g.fillRect(bx, by, bw, bh); g.strokeStyle = '#f3e6c8'; g.lineWidth = 1; g.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      g.fillStyle = '#fff'; g.font = `800 ${Math.round(T * 0.2)}px Pretendard, "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(CLS_MARK[C.root] || '', bx + bw / 2, by + bh / 2 + 1);
      g.fillStyle = '#ffd54a';
      for (let i = 0; i < C.tier; i++) g.fillRect(bx + 2 + i * 4, this.look ? by - 4 : by + bh + 1, 3, 3);
    }
    // 상태 표시(오른쪽 위): 철벽 방패·고무 불꽃·혼란 별
    const fx = u.fx || {}, icons = [fx.guard && ['盾', '#5b8fd0'], fx.atk && ['勇', '#d07a2f'], fx.confuse && ['?', '#9a5bd0'], fx.watch && ['경', '#b3261e'], (fx.shock || fx.slow) && ['감', '#c9a21a'], fx.arrow && ['봉', '#d0572f'], !u.out && inSquare(this.ds, u) && ['방', '#3f7d6b']].filter(Boolean);
    icons.forEach(([ch, col], i) => {
      const cx = sx + T - 7 - i * 13, cy = sy + 8;
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 6.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = `800 9px "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, cx, cy + 0.5);
    });
    g.restore();
  }

  drawBars(u) {
    if (u.out) return;
    const g = this.g, T = this.T;
    const px = u.ax ?? u.x, py = u.ay ?? u.y;
    const sx = px * T - this.cam.x, sy = py * T - this.cam.y + TOP;
    // 체력 막대
    {
      const max = statsOf(u).hp, x0 = this.look ? T * 0.3 : T * 0.1, w = this.look ? T * 0.66 : T * 0.8;
      g.fillStyle = 'rgba(30,24,20,0.75)'; g.fillRect(sx + x0, sy + T - 7, w, 6);
      g.fillStyle = u.side === 'e' ? '#d9533f' : u.side === 'a' ? '#6aa67a' : '#5aa0d8';
      g.fillRect(sx + x0 + 1, sy + T - 6, (w - 2) * Math.max(0, u.hp) / max, 4);
    }
    if (u.boss && !u.out) this.flag(sx + T * 0.86, sy + T * 0.5, T * 0.6, '#a8322b');
  }

  // ---------- 누르기 ----------
  bindInput() {
    let down = null, moved = false;
    const pos = (e) => { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    this.cv.onpointerdown = (e) => {
      // 대결 화면 중 누르면 그 연출만 끝내고, 그 누름은 지도로 보내지 않음(⑤ #16)
      if (this.duelSt) { this.duelSt.t = Math.max(this.duelSt.t, this.duelSt.total); down = null; this.swallow = true; return; }
      down = { p: pos(e), cam: { ...this.cam } }; moved = false;
    };
    this.cv.onpointermove = (e) => {
      if (!down) return;
      const [x, y] = pos(e), dx = x - down.p[0], dy = y - down.p[1];
      if (!moved && Math.hypot(dx, dy) > 10) moved = true;
      if (moved) { this.cam.x = down.cam.x - dx; this.cam.y = down.cam.y - dy; this.clampCam(); }
    };
    this.cv.onpointerup = (e) => { if (this.swallow) { this.swallow = false; down = null; return; } if (down && !moved) this.tap(...pos(e)); down = null; };
  }
  bindHud() {
    $('aAttack').onclick = () => this.pickTargets('attack');
    $('aDuel').onclick = () => this.pickTargets('duel');   // v1.9 일기토
    $('aPersuade').onclick = () => this.pickTargets('persuade');   // v2.2 설득
    $('dCancel').onclick = (e) => { e.stopPropagation(); $('duelBox').hidden = true; const u = this.sel, p = this.pend; if (!u || !p) { this.cancel(); return; } this.meetSkip = `${u.uid}@${p.x},${p.y}`; this.openMenu(); };
    $('dOk').onclick = (e) => { e.stopPropagation(); const m = this.meet; this.meet = null; $('duelBox').hidden = true; if (m) this.commit({ type: m.kind, tid: m.tid }); };
    $('aSkill').onclick = () => this.skillMenu();
    $('aTool').onclick = () => this.toolMenu();
    $('aWait').onclick = () => this.commit({ type: 'wait' });
    $('aCancel').onclick = () => this.cancel();
    $('btnEnd').onclick = () => this.askEnd();
    $('btnInfo').onclick = () => { this.infoMode = !this.infoMode; $('btnInfo').classList.toggle('on', this.infoMode); this.h.toast(this.infoMode ? '칸이나 장수를 누르면 자세히 보여 줘요' : '정보 보기 끝'); };
  }
  tap(px, py) {
    if (this.busy || this.ds.phase !== 'p' || this.st.result) return;
    if (py < TOP) return;
    const [x, y] = this.toTile(px, py);
    if (y < 0 || x < 0 || y >= this.st.map.length || x >= this.st.map[0].length) return;
    const u = unitAt(this.st, x, y);
    this.h.sfx('tap');
    if (this.infoMode) { this.showInfo(u, x, y); return; }
    if (this.mode === 'target') {
      const t = this.targets && this.targets.find((o) => o.x === x && o.y === y);
      if (t) this.forecastCard(t); else this.h.toast('빨갛게 빛나는 칸을 눌러 주세요');
      return;
    }
    if (this.mode === 'menu') { this.cancel(); return; }
    if (this.mode === 'sel') {
      const me = this.sel;
      if (u && u === me) { this.pend = { x: me.x, y: me.y }; this.openMenu(); return; }
      if (u && !friends(u.side, me.side)) {      // 적을 바로 누르면 칠 수 있는 자리로 가며 예상 카드
        const spot = this.bestSpot(me, u);
        if (spot) { this.pend = spot; this.forecastCard(u); return; }
        this.h.toast('이 장수는 거기까지 닿지 않아요');
        return;
      }
      if (!u && this.range.has(`${x},${y}`)) { this.pend = { x, y }; this.openMenu(); return; }
      this.clearSel();
    }
    if (u && u.side === 'p' && !u.done) { this.select(u); return; }
    if (u) { this.showInfo(u, x, y); this.showEnemyRange(u); return; }
    this.clearSel();
  }
  select(u) {
    this.clearSel();
    this.sel = u; this.mode = 'sel';
    this.range = moveRange(this.st, u); this.rangeColor = null;
    const reach = new Set();
    for (const k of this.range.keys()) { const [x, y] = k.split(',').map(Number); for (const t of targetsFrom(this.st, u, x, y)) reach.add(`${t.x},${t.y}`); }
    this.reach = reach;
    this.showInfo(u);
    this.guide();
  }
  showEnemyRange(u) { this.clearSel(false); this.range = moveRange(this.st, u); this.rangeColor = 'rgba(200,60,40,0.18)'; }
  bestSpot(me, t) {
    let best = null;
    for (const k of this.range.keys()) {
      const [x, y] = k.split(',').map(Number);
      if (!canReach(me, x, y, t.x, t.y)) continue;
      const f = forecast(this.st, me, t, x, y);
      const score = -(f.back + watchHurt(this.st, me, x, y)) * 2 - dist(x, y, me.x, me.y) * 0.5 - TERRAIN[this.st.map[y][x]].mul * 10;
      if (!best || score > best.score) best = { x, y, score };
    }
    return best ? { x: best.x, y: best.y } : null;
  }
  clearSel(all = true) {
    this.plan = null; this.clampCam();
    this.range = this.reach = this.targets = this.pend = null; this.sel = all ? null : this.sel; this.mode = all ? 'idle' : this.mode;
    this.hideMenus();
    if (all) $('unitCard').hidden = true;
  }
  hideMenus() { for (const id of ['actMenu', 'subMenu', 'fcCard', 'duelBox']) $(id).hidden = true; }
  cancel() { const u = this.sel; this.plan = null; this.clampCam(); this.hideMenus(); this.targets = null; this.pend = null; if (u) this.select(u); else this.clearSel(); }

  // 이동 뒤 메뉴(못 쓰는 것은 숨김, ⑤ #11)
  openMenu() {
    const u = this.sel, p = this.pend, st = this.st;
    this.mode = 'menu'; this.range = null; this.reach = null; this.plan = null;
    const ghost = { ...u, x: p.x, y: p.y };
    const canAtk = targetsFrom(st, ghost, p.x, p.y).length > 0;
    const skills = skillsOf(u).filter((s) => this.skillTargets(ghost, s).length);
    const tools = [...new Set(u.items || [])];      // v1.1: 그 장수의 소지품만
    const toolOk = tools.some((k) => this.toolTargets(u, p, k).length);
    $('aAttack').hidden = !canAtk; $('aSkill').hidden = !skills.length; $('aTool').hidden = !toolOk;
    // v2.2: 맞닿은 짝이 있으면 상자를 먼저 엶([다른 행동]을 누르면 보통 메뉴 — 단추는 남음, ⑤ v2.2 #11)
    const duels = duelTargets(st, u, p.x, p.y), talks = persuadeTargets(st, u, p.x, p.y);
    $('aDuel').hidden = !duels.length; $('aPersuade').hidden = !talks.length;
    if ((duels.length || talks.length) && this.meetSkip !== `${u.uid}@${p.x},${p.y}`) { this.openMeet(talks.length ? 'persuade' : 'duel', (talks[0] || duels[0])); return; }
    $('actMenu').hidden = false; $('subMenu').hidden = true; $('fcCard').hidden = true;
    this.guide();
  }
  // 기술 대상: 규칙(rules.skillTargets)과 같은 것(⑤ v1.4 #12)
  skillTargets(ghost, s) { return skillTargets(this.st, this.sel || ghost, ghost.x, ghost.y, s); }
  // 도구 대상: 곁 1칸(자기 자신 포함)의 같은 편 중 그 도구가 쓸모 있는 장수
  toolTargets(u, p, item) {
    const I = ITEMS[item];
    return this.st.units.filter((o) => !o.out && friends(o.side, u.side) && dist(p.x, p.y, o.uid === u.uid ? p.x : o.x, o.uid === u.uid ? p.y : o.y) <= 1 && toolNeed(I, o) > 0);
  }
  pickTargets(kind, extra) {
    const u = this.sel, p = this.pend, ghost = { ...u, x: p.x, y: p.y };
    this.action = { type: kind, ...extra };
    if (kind === 'attack') this.targets = targetsFrom(this.st, ghost, p.x, p.y);
    else if (kind === 'skill') this.targets = this.skillTargets(ghost, extra.skill);
    else if (kind === 'duel') this.targets = duelTargets(this.st, u, p.x, p.y);
    else if (kind === 'persuade') this.targets = persuadeTargets(this.st, u, p.x, p.y);
    else this.targets = this.toolTargets(u, p, extra.item);
    this.mode = 'target';
    $('actMenu').hidden = true; $('subMenu').hidden = true;
    if (this.targets.length === 1) this.forecastCard(this.targets[0]);
    this.guide();
  }
  // v2.8 지금 못 쓰는 까닭 한 줄
  whyNot(u, s) {
    const S = SKILLS[s], st = this.st, wet = raining(st);
    return u.sp < S.sp ? '책략점이 모자라요' : S.quick && u.quick ? '이번 차례에 이미 한 번 더 움직였어요' : S.burn && wet ? '비가 와서 불이 안 붙어요' : S.wet && !wet ? '비가 와야 쓸 수 있어요'
      : S.high && st.map[this.pend.y][this.pend.x] !== 'm' ? '산 위에 서야 쓸 수 있어요' : S.kind === 'rain' ? (wet ? '이미 비가 와요' : '이 싸움터에는 비를 부를 수 없어요') : S.kind === 'watch' ? '이미 경계 중이에요' : '닿는 상대가 없어요';
  }
  skillMenu() {
    const u = this.sel, m = $('subMenu'); m.innerHTML = '';
    for (const s of skillsOf(u)) {
      const S = SKILLS[s], b = document.createElement('button');
      b.disabled = u.sp < S.sp || !this.skillTargets({ ...u, x: this.pend.x, y: this.pend.y }, s).length;
      b.innerHTML = `${S.name}<small>책략점 ${S.sp} · ${b.disabled ? this.whyNot(u, s) : S.desc}</small>`;
      b.onclick = () => this.pickTargets('skill', { skill: s });
      m.appendChild(b);
    }
    m.hidden = false;
  }
  toolMenu() {
    const u = this.sel, m = $('subMenu'); m.innerHTML = '';
    const own = u.items || [];
    for (const k of [...new Set(own)]) {
      const b = document.createElement('button');
      b.innerHTML = `${ITEMS[k].name} ×${own.filter((x) => x === k).length}<small>${ITEMS[k].desc}</small>`;
      b.disabled = !this.toolTargets(u, this.pend, k).length;
      b.onclick = () => this.pickTargets('tool', { item: k });
      m.appendChild(b);
    }
    const n = document.createElement('div'); n.className = 'subNote'; n.textContent = `${nameOf(u)}의 소지품`; m.prepend(n);
    m.hidden = false;
  }
  // 예상 카드: 그 난이도의 실제 숫자(⑤ #2)
  // ---------- 일기토·설득 상자(v2.2, 영걸전 방식): 맞닿으면 저절로 열림 → [겨룬다]/[설득한다] 또는 [다른 행동] ----------
  meetInfo(kind, A, B) {
    const list = kind === 'duel' ? duelPairs(this.st) : persuadePairs(this.st);
    return list.find((d) => d.b === B.uid && (d.a === A.key || d.a === 'any')) || { say: [], end: '' };
  }
  meetFill(kind, A, B) {
    const box = $('duelBox'); box.className = `duelBox ${kind}`;
    $('dTitle').textContent = kind === 'duel' ? '일기토' : '설득';
    $('dVs').textContent = kind === 'duel' ? 'VS' : '…';
    $('dFaceA').src = faceOf(A); $('dFaceB').src = faceOf(B);
    $('dNameA').textContent = `${nameOf(A)} Lv${A.lv}`; $('dNameB').textContent = `${nameOf(B)} Lv${B.lv}`;
  }
  openMeet(kind, t) {
    const u = this.sel;
    this.mode = 'duel'; this.meet = { kind, tid: t.uid };
    for (const id of ['actMenu', 'subMenu', 'fcCard', 'unitCard']) $(id).hidden = true;
    this.meetFill(kind, u, t);
    const up = this.st.train !== undefined || u.lv >= MAX_LV ? '' : ` ${nameOf(u)}의 레벨도 1 올라요.`;
    $('dLog').textContent = kind === 'duel' ? `${nameOf(t)}에게 일기토를 청할까요? 이기면 ${nameOf(t)}의 부대가 바로 물러나요.${up}`
      : `${nameOf(t)}의 마음을 움직여 볼까요? 우리 편이 되면 이 전투를 이긴 뒤 함께해요.${up}`;
    $('dOk').textContent = kind === 'duel' ? '겨룬다!' : '설득한다'; $('dEnd').hidden = false;
    $('duelBox').hidden = false; this.h.sfx('phase'); this.guide();
  }
  // 연출: 대사(누르면 다음) → 세 번 부딪힘 → 결정타 / 설득은 대사 → 투항. 훈련장은 대사 없이
  async meetScene(kind, A, B) {
    const box = $('duelBox'), M = this.meetInfo(kind, A, B), log = $('dLog');
    this.meetFill(kind, A, B); $('dEnd').hidden = true; box.hidden = false;
    const tap = (html) => new Promise((res) => {
      if (this.dead) { res(); return; }
      log.innerHTML = html + '<small class="dTap">눌러서 계속 ▼</small>'; this.h.sfx('page');
      const end = () => { box.onclick = null; this.tapOff = null; res(); };
      box.onclick = end; this.tapOff = end;   // ⑦ v2.2 #3: 기다리는 중에 화면이 닫히면 destroy가 풀어 줌
    });
    const line = (who, text) => {
      const mine = who === A.key;
      box.classList.toggle('sayA', mine); box.classList.toggle('sayB', !mine);
      return tap(`<b>${this.h.who(who).name}</b> 「${text}」`);
    };
    if (this.st.train === undefined) for (const [who, text] of M.say) { if (this.dead) break; await line(who, text); }
    box.classList.remove('sayA', 'sayB');
    if (this.dead) { box.hidden = true; box.className = 'duelBox'; return; }
    if (kind === 'duel') {
      for (let i = 0; i < 3 && !this.dead; i++) {
        log.textContent = ['챙!', '채앵!', '이얍!'][i];
        box.classList.add('clash'); this.h.sfx(i % 2 ? 'hit2' : 'hit'); await sleep(330); box.classList.remove('clash'); await sleep(110);
      }
      box.classList.add('final'); this.h.sfx('hit'); await sleep(620);
      if (M.end && this.st.train === undefined) await tap(`<b>${nameOf(B)}</b> 「${M.end}」`);
      await tap(`<b class="dWin">${nameOf(A)}의 승리!</b> ${nameOf(B)}의 부대가 물러납니다.`);
    } else {
      box.classList.add('won'); this.h.sfx('heal');
      await tap(this.ownKeys && this.ownKeys.includes(B.key) ? `<b class="dWin">${nameOf(B)} 투항!</b>` : `<b class="dWin">${nameOf(B)} 투항!</b> 이 전투를 이기면 동료가 됩니다.`);
    }
    box.hidden = true; box.className = 'duelBox';
  }
  forecastCard(t0) {
    let t = t0; const p = this.pend;
    if (this.action && ['duel', 'persuade'].includes(this.action.type) && this.mode === 'target') { this.openMeet(this.action.type, t); return; }
    if (!this.action || this.mode !== 'target') this.action = { type: 'attack' };
    this.mode = 'target';
    this.target = t;
    // 가는 길에 경계에 맞은 뒤의 모습으로 셈(⑦ v2.8 #3)
    const pre = simulate(this.st, this.sel.uid, p.x, p.y, null), st = pre ? pre.st : this.st, u = byUid(st, this.sel.uid);
    const c = $('fcCard'), a = this.action, extra = this.planLines(a, t);
    t = byUid(st, t0.uid) || t0;
    const face = (o) => `<img src="${faceOf(o)}" onerror="this.style.visibility='hidden'">`;
    let html = '';
    if (a.type === 'attack') {
      const f = forecast(st, u, t, p.x, p.y);
      const aff = { 1.25: '유리 ▲', 0.8: '불리 ▼', 1: '' }[[1.25, 0.8, 1].find((v) => v === statsAff(u, t)) ?? 1] || '';
      html = `<div class="fcRow">${face(u)}<b>${nameOf(u)}</b> → <span class="num">${f.give}</span> ${face(t)}<b>${nameOf(t)}</b> <span>남는 체력 ${Math.max(0, t.hp - f.give)}</span> <b style="color:#3f6b4f">${aff}</b></div>
${isRattan(t) ? '<div class="fcRow"><b style="color:#8a5a1f">등갑: 물리 공격 피해 절반, 불 2배</b></div>' : ''}
        <div class="fcRow">${f.kills ? '<b class="lvup">물리칠 수 있어요!</b>' : f.flees ? '<b class="lvup">물러나게 할 수 있어요!</b>' : f.back ? `반격 <span class="num back">${f.back}</span> 받아요 (내 체력 ${Math.max(0, u.hp - f.back)})` : '반격 없음'}</div>`;
    } else if (a.type === 'skill') {
      const S = SKILLS[a.skill], res = skillPreview(st, u, a.skill, t, p.x, p.y);
      const harm = S.kind === 'magic' || S.kind === 'strike', heal = S.kind === 'heal';
      const main = res.find((r) => r.uid === t.uid) || res[0] || { n: 0 };
      const many = res.length > 1 ? ` <span>외 ${res.length - 1}명</span>` : '';
      const kills = res.filter((r) => r.kill).length;
      const num = harm ? `<span class="num">${main.n}</span>${many}` : heal ? `<span class="num back">+${main.n}</span>${many}` : `<span>${S.desc}</span>${res.length > 1 ? ` <span>(${res.length}명)</span>` : ''}`;
      html = `<div class="fcRow">${face(u)}<b>${S.name}</b> → ${face(t)}<b>${nameOf(t)}</b> ${num}</div>${(S.burn || S.kind === 'strike') && res.some((r) => isRattan(byUid(st, r.uid))) ? `<div class="fcRow"><b style="color:#8a5a1f">${S.burn ? '🔥 등갑은 불에 2배로 타요' : '등갑: 물리 공격 피해 절반'}</b></div>` : ''}
        <div class="fcRow">${kills ? `<b class="lvup">${kills}명 물리칠 수 있어요!</b> · ` : ''}${res.some((r) => r.flee) ? '<b class="lvup">물러나게 할 수 있어요!</b> · ' : ''}${res.some((r) => r.spread) ? `<b style="color:#c0571f">🔥 옆 배로 번져요(${res.filter((r) => r.spread).length}명)</b> · ` : ''}책략점 ${S.sp} 써요${harm ? ' · 반격 없음' : ''}</div>`;
    } else {
      const I = ITEMS[a.item], n = Math.min(toolNeed(I, t), I.heal || I.spHeal);
      html = `<div class="fcRow">${face(t)}<b>${nameOf(t)}</b> ${I.name}으로 <span class="num back">+${n}</span>${I.spHeal ? ' 책략점' : ''}</div><div class="fcRow"><small>${nameOf(u)}의 소지품에서 1개 써요</small></div>`;
    }
    if (pre && pre.dead) html = `<div class="fcRow">${face(u)}<b class="bad">${nameOf(u)}, 가는 길에 쓰러져 아무것도 못 해요</b></div>`;
    c.innerHTML = html + extra + `<div class="fcBtns"><button id="fcGo" class="big">${a.type === 'attack' ? '공격!' : a.type === 'skill' ? '쓰기!' : '쓰기!'}</button><button id="fcNo" class="mid">취소</button></div>`;
    c.hidden = false; $('actMenu').hidden = true; $('subMenu').hidden = true; $('unitCard').hidden = true;
    $('fcGo').onclick = () => this.commit({ ...a, tid: t.uid });
    $('fcNo').onclick = () => this.cancel();
    this.guide();
  }

  // v2.8 예상 줄: 복사본에 실제 규칙을 돌려 보고, 카드에 적을 말과 지도에 그릴 것(this.plan)을 만듦
  planLines(a, t) {
    this.plan = null;
    if (!['attack', 'skill'].includes(a.type)) return '';
    const u = this.sel, p = this.pend, st = this.st, r = simulate(st, u.uid, p.x, p.y, { ...a, tid: t.uid });
    if (!r) return '';
    const P = { moves: [], booms: [], fires: Object.keys(r.st.fires).filter((k) => !st.fires[k]) }, out = [], who = (id) => nameOf(byUid(st, id));
    const skillAt = r.ev.findIndex((e) => e.k === 'skill' || (e.k === 'hit' && !e.tag)), booms = [];
    r.ev.forEach((e, i) => {
      if (e.tag === 'watch' && (skillAt < 0 || i < skillAt)) out.push(`<b class="bad">가는 길에 ${who(e.from)}의 경계에 먼저 맞음 −${e.n}</b>`);
      else if (e.tag === 'watch') out.push(`<b class="lvup">${who(e.from)}, 경계로 받아침 −${e.n}</b>`);
      else if (e.tag === 'pincer') out.push(`<b class="lvup">${who(e.from)}, 협공 −${e.n}</b>`);
      else if (e.k === 'move' && e.forced) { P.moves.push([e.from, e.to]); out.push(a.skill === 'pull' ? '한 칸 끌려와요' : '한 칸 밀려나요'); }
      else if (e.k === 'bump') out.push(e.hold ? '자리를 지키는 장수라 안 밀려요' : `막혀서 부딪힘 −${e.n}`);
      else if (e.k === 'boom') P.booms.push(e.at);
      else if (e.boom) booms.push([byUid(st, e.to), e.n]);
      else if (e.k === 'fx' && e.fx === 'shock' && e.uid === t.uid) out.push('감전: 반격 못 하고 다음 차례 걸음 −2');
    });
    if (P.booms.length) { const ours = booms.filter(([o]) => friends(o.side, u.side)); out.push(`<b class="lvup">화약통 폭발! ${booms.map(([o, n]) => `${nameOf(o)} −${n}`).join(', ') || '맞는 사람 없음'}</b>`); if (ours.length) out.push('<b class="bad">우리 편도 다쳐요!</b>'); }
    if (P.fires.length) out.push(`숲에 불이 붙어 ${DIR_NAME[st.wind]}으로 번져요`);
    if (a.skill === 'wind') out.push(`바람이 ${DIR_NAME[dirTo(p.x, p.y, t)]}으로 바뀌어요`);
    if (a.skill && SKILLS[a.skill].quick) out.push('쓰고 나서 제자리에서 한 번 더 행동해요');
    this.plan = P;
    // 아래 예상 카드에 가리지 않게 맞는 칸을 위쪽으로
    const [, ty] = this.toScreen(t.x, t.y); if (ty + this.T * 2 > 275) this.cam.y += ty + this.T * 2 - 275;
    return out.length ? `<div class="fcRow fcPlan">${out.map((x) => `<span>${x}</span>`).join('')}</div>` : '';
  }
  // 바뀐 규칙 안내: 이 싸움터에 있는 것만 짧게
  fieldNote() {
    const st = this.st, n = [];
    n.push(raining(st) ? '비가 와요 — 불은 못 쓰고 벼락은 웅덩이로 이어져요' : `맑음 · 바람은 ${DIR_NAME[st.wind || 0]}으로 불어요`);
    if ((st.kegs || []).length) n.push('화약통 곁에 불을 쓰거나 적을 밀어 넣으면 터져요');
    return n.join(' / ');
  }

  // ---------- 확정: 규칙 적용 → 저장 → 보여 주기 ----------
  async commit(a) {
    if (this.busy) return;
    const u = this.sel, p = this.pend || { x: u.x, y: u.y }, st = this.st;
    this.busy = true; this.hideMenus();
    const ev = [];
    const meet = { duel, persuade }[a.type];
    if (meet) {                                    // ⑤ v1.9 #1: 복사본에서 먼저 해 보고, 거절이면 아무것도 안 바꿈
      const c = clone(st);
      if ((p.x !== u.x || p.y !== u.y) && !moveUnit(c, u.uid, p.x, p.y)) { this.busy = false; this.cancel(); return; }
      if (!meet(c, u.uid, a.tid)) { this.busy = false; this.h.toast('지금은 할 수 없어요'); this.cancel(); return; }
    }
    if (p.x !== u.x || p.y !== u.y) { const m = moveUnit(st, u.uid, p.x, p.y); if (!m) { this.busy = false; this.cancel(); return; } ev.push(...m); }
    let r = null;
    if (a.type === 'attack') r = attack(st, u.uid, a.tid);
    else if (meet) r = meet(st, u.uid, a.tid);
    else if (a.type === 'skill') r = useSkill(st, u.uid, a.skill, a.tid);
    else if (a.type === 'tool') r = useTool(st, u.uid, a.item, a.tid);
    if (!r) r = wait(st, u.uid) || [];
    ev.push(...r);
    ev.push(...runEvents(st));                     // 행동 끝 이벤트 → 그다음 승패(⑤ #8)
    const res = judge(st);
    if (res) st.result = res;
    this.clearSel();
    await this.h.save(st);
    await this.play(ev);
    if (this.dead) return;                         // ⑦ v2.2 #3: 닫힌 화면은 뒤처리 안 함(결과는 저장됨)
    this.busy = false;
    this.updateHud();
    if (res) { this.h.result(res, st); return; }
    if (allDone(st)) { await sleep(250); this.endTurn(); }
    else if (u.quick && !u.done && !u.out) { this.select(u); this.pend = { x: u.x, y: u.y }; this.openMenu(); }   // v2.8 빠른 기술: 바로 다음 행동을 고름
    this.guide();
  }
  askEnd() {
    if (this.busy || this.ds.phase !== 'p' || this.st.result) return;
    const left = this.st.units.filter((u) => u.side === 'p' && !u.out && !u.done).length;
    if (left) this.h.confirm(`아직 움직이지 않은 장수가 ${left}명 있어요. 턴을 끝낼까요?`, () => this.endTurn());
    else this.endTurn();
  }
  async endTurn() {
    if (this.busy) return;
    this.busy = true; this.clearSel();
    const { events, result } = endPlayerTurn(this.st);
    await this.h.save(this.st);                   // 결과를 먼저 저장하고 보여 줌(⑤ #5)
    await this.play(events);
    if (this.dead) return;
    this.busy = false;
    this.updateHud();
    if (result) { this.h.result(result, this.st); return; }
    this.guide();
  }
  // 바로 결과 상태로(다시 열었을 때)
  sync() { this.ds = clone(this.st); this.updateHud(); }

  async play(events) {
    const d = this.ds;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (this.dead) return;
      if (e.k === 'phase') {
        d.phase = e.side; if (e.turn) d.turn = e.turn;
        for (const u of d.units) if (u.side === e.side) { u.done = false; u.moved = false; }
        this.updateHud(d); this.guide();
        await this.banner(e.side === 'e' ? '적의 차례' : e.side === 'a' ? '동맹군의 차례' : `제${e.turn}턴 · 우리 차례`);
        continue;
      }
      // 공격 한 번(치기 → 퇴각 → 반격 → 퇴각)은 대결 화면으로(v1.1)
      if (e.k === 'hit' && !e.counter && !e.area && this.h.duel && this.h.duel()) {
        const seq = [e]; let j = i + 1;
        while (j < events.length) {
          const x = events[j];
          if ((x.k === 'out' || x.k === 'leave') && (x.uid === e.to || x.uid === e.from)) { seq.push(x); j++; continue; }
          if (x.k === 'hit' && x.counter && x.from === e.to && x.to === e.from) { seq.push(x); j++; continue; }
          break;
        }
        await this.duel(seq, d.phase !== 'p');
        i = j - 1;
        continue;
      }
      const u = e.uid ? byUid(d, e.uid) : null;
      if (e.k === 'terrain') {                      // v1.6: 지도 칸이 바뀜(성문·수공) — 그림을 다시 그림
        const [cx, cy] = e.cells[0]; this.followIfFar(cx, cy);
        this.h.sfx('fire'); d.map = applyTerrain(d.map, e.cells); this.remap(d.map);
        for (const [x, y] of e.cells.slice(0, 12)) this.pop({ x, y }, '~', '#9fd3ff', 18);
        await sleep(600);
        continue;
      }
      if (e.k === 'field') {                      // v2.8 날씨·불·화약통이 바뀜
        const was = d.sky, wind = d.wind, more = Object.keys(e.fires).length > Object.keys(d.fires || {}).length;
        for (const k of ['sky', 'skyT', 'wind', 'burnt', 'kegs']) d[k] = e[k]; d.fires = { ...e.fires };
        this.updateHud(d);
        if (was !== d.sky) { this.h.sfx('phase'); await this.banner(d.sky === 'rain' ? '비가 내립니다' : '비가 그쳤습니다'); }
        else if (wind !== d.wind) { this.h.sfx('phase'); await this.banner(`바람이 ${DIR_NAME[d.wind]}으로 붑니다 ${DIR_ARROW[d.wind]}`); }
        else if (more) { this.h.sfx('fire'); await sleep(350); }
        continue;
      }
      if (e.k === 'boom') {
        const [x, y] = e.at; this.followIfFar(x, y); this.h.sfx('fire'); this.h.sfx('hit');
        d.kegs = (d.kegs || []).filter((k) => k !== `${x},${y}`);
        this.pop({ x, y }, '쾅!', '#ffb347', 44); await sleep(380);
        continue;
      }
      if (e.k === 'watch') { if (u) { u.fx = { ...(u.fx || {}) }; if (e.n) u.fx.watch = e.n; else delete u.fx.watch; } continue; }
      if (e.k === 'arrow') { for (const id of e.uids) { const o = byUid(d, id); if (o) o.fx = { ...(o.fx || {}), arrow: true }; } continue; }
      if (e.k === 'bump') { if (u) { u.hp = Math.max(0, u.hp - e.n); this.h.sfx('hit2'); this.pop(u, e.hold ? '꿈쩍 않음' : `쿵! -${e.n}`, '#ffd9a0', 24); } await sleep(380); continue; }
      if (e.k === 'move') {
        const m = byUid(d, e.uid);
        if (e.forced && m.fx) delete m.fx.arrow;
        this.followIfFar(e.to[0], e.to[1]);
        // v2.9: 멀리 갈수록 걷는 시간을 늘려 걸음이 보이게(동작 그림이 있는 장수만). 밀려나는 것은 맞는 동작
        const far = Math.abs(e.to[0] - e.from[0]) + Math.abs(e.to[1] - e.from[1]), can = !!this.motion(m), steps = can && !e.forced ? Math.max(10, Math.min(30, far * 6)) : 10, dirX = Math.sign(e.to[0] - e.from[0]);
        if (can) m.act = e.forced ? { k: 'hit', t0: this.t } : { k: 'walk', t0: this.t, face: dirX };
        for (let k = 1; k <= steps; k++) { m.ax = e.from[0] + (e.to[0] - e.from[0]) * k / steps; m.ay = e.from[1] + (e.to[1] - e.from[1]) * k / steps; await sleep(18); }
        m.x = e.to[0]; m.y = e.to[1]; delete m.ax; delete m.ay; if (m.act && m.act.k === 'walk') delete m.act;
      } else if (e.k === 'hit' || e.k === 'fire') {
        const t = byUid(d, e.to), f = byUid(d, e.from);
        this.followIfFar(t.x, t.y);
        const snd = () => this.h.sfx(e.k === 'fire' ? 'fire' : e.counter ? 'hit2' : 'hit'), act = !!f && e.k === 'hit' && !!this.motion(f);
        const word = async () => { if (e.counter) this.pop(f, '반격!', '#ffd34d', 22); if (e.tag) { this.pop(f, e.tag === 'watch' ? '경계! 받아치기' : '협공!', '#ffd34d', 24); await sleep(480); } };
        if (act) await word(); else snd();         // ⑦ v2.9 #1: 동작이 있으면 말 → 휘두름 → 닿는 순간 소리·숫자·맞는 동작을 함께
        if (act) { f.act = { k: 'atk', t0: this.t, wind: 0.2, face: Math.sign(t.x - f.x) }; await sleep(90); }
        if (f && e.k === 'hit') { f.ax = f.x + Math.sign(t.x - f.x) * 0.2; f.ay = f.y + Math.sign(t.y - f.y) * 0.2; await sleep(110); delete f.ax; delete f.ay; }
        if (act) snd(); else await word();
        t.hp = Math.max(0, t.hp - e.n); t.hit = 1; if (this.motion(t)) t.act = { k: 'hit', t0: this.t, face: f ? Math.sign(f.x - t.x) : 0 };
        this.pop(t, `-${e.n}`, e.k === 'fire' ? '#ff9a3c' : '#ff5a4a');
        for (let k = 0; k < 6; k++) { t.hit -= 0.17; await sleep(40); }
        t.hit = 0;
        await sleep(160);
      } else if (e.k === 'heal' || e.k === 'regen') {
        const t = byUid(d, e.to || e.uid);
        t.hp += e.n; this.h.sfx('heal');
        this.pop(t, `+${e.n}`, '#7fd68f');
        await sleep(e.k === 'regen' ? 200 : 450);
      } else if (e.k === 'poison') {          // v1.7 독 늪
        const t = byUid(d, e.uid);
        if (t) { t.hp -= e.n; this.pop(t, `${e.fire ? '불' : '독'} -${e.n}`, e.fire ? '#ff9a3c' : '#c08ae0'); }
        await sleep(240);
      } else if (e.k === 'skill') {
        const f = byUid(d, e.from), t = byUid(d, e.to);
        if (f) { this.followIfFar(f.x, f.y); this.pop(f, SKILLS[e.skill].name + '!', '#ffe08a', 26); }
        if (f) f.sp = Math.max(0, f.sp - SKILLS[e.skill].sp);
        this.h.sfx(SKILLS[e.skill].kind === 'magic' ? 'fire' : 'phase');
        if (t && t !== f) this.followIfFar(t.x, t.y);
        await sleep(420);
      } else if (e.k === 'fx') {
        if (u) { u.fx = { ...(u.fx || {}), [e.fx]: e.fx === 'guard' ? 0.5 : e.fx === 'atk' ? 1.2 : e.fx === 'watch' ? 2 : true }; if (e.fx === 'shock' || e.fx === 'confuse') delete u.fx.watch; this.pop(u, { guard: '철벽', atk: '공격↑', confuse: '혼란', watch: '경계', shock: '감전' }[e.fx], e.fx === 'confuse' ? '#c79bff' : '#9fd0ff', 22); }
        await sleep(300);
      } else if (e.k === 'confused') {
        if (u) { u.done = true; u.moved = true; u.fx = {}; this.followIfFar(u.x, u.y); this.pop(u, '혼란으로 쉼', '#c79bff', 22); }
        await sleep(450);
      } else if (e.k === 'sp') {
        const t = byUid(d, e.to);
        t.sp += e.n; this.h.sfx('heal');
        this.pop(t, `책략 +${e.n}`, '#8fc6ff', 24);
        await sleep(450);
      } else if (e.k === 'out' || e.k === 'leave') {
        u.out = true; u.fade = 1; this.h.sfx('out');
        this.pop(u, e.k === 'leave' ? '물러남' : '퇴각', '#fff4e0', 26);
        for (let k = 0; k < 10; k++) { u.fade -= 0.1; await sleep(35); }
      } else if (e.k === 'lvup') {
        u.lv = e.lv; this.h.sfx('lvup');
        this.pop(u, `레벨 업! Lv${e.lv}`, '#ffd54a', 26);
        // v1.9: 오른 능력치 카드
        if (e.d) this.h.toast(`${nameOf(u)} Lv${e.lv}! 공격 +${e.d.atk} · 방어 +${e.d.def} · 체력 +${e.d.hp}${e.d.int > 0 && ['str', 'sor'].includes(CLASSES[u.cls] && CLASSES[u.cls].root) ? ` · 지력 +${e.d.int}` : ''}`);
        await sleep(e.d ? 1100 : 650);
      } else if (e.k === 'gold') {           // v1.9 장수를 물리치면 돈
        if (u) this.pop(u, `+${e.n}냥`, '#ffd54a', 22);
        await sleep(300);
      } else if (e.k === 'duel' || e.k === 'persuade') {   // v2.2
        const A = byUid(d, e.from), B = byUid(d, e.to);
        await this.meetScene(e.k, clone(A), clone(B));
        if (e.k === 'persuade') { B.out = true; B.fade = 1; this.pop(B, '투항!', '#9fe0a8', 28); for (let k = 0; k < 10; k++) { B.fade -= 0.1; await sleep(35); } }
      } else if (e.k === 'exp') {
        if (u) u.exp = (u.exp || 0) + e.n;
      } else if (e.k === 'wait') {
        if (u) u.done = true;
      } else if (e.k === 'talk') {
        await this.talk(e.lines);
      } else if (e.k === 'spawn') {
        const n = clone(e.unit); n.appear = 1;
        d.units.push(n); this.centerOn(n.x, n.y);
        this.h.sfx('phase');
        this.pop(n, n.side === 'e' ? '증원!' : '합류!', n.side === 'e' ? '#ff8a6a' : '#9fe0a8', 26);
        for (let k = 0; k < 10; k++) { n.appear -= 0.1; await sleep(40); }
        n.appear = 0;
        await sleep(200);
      } else if (e.k === 'give') {
        this.h.sfx('buy');
        const what = [e.gold ? `${e.gold}냥` : '', ...Object.entries(e.items).map(([k, n]) => `${ITEMS[k].name} ${n}개`)].filter(Boolean).join(', ');
        this.h.toast(`${what}을(를) 얻었어요 (이기면 창고로)`);
        await sleep(700);
      } else if (e.k === 'goal') {
        this.updateHud(d);
        await this.banner('목표가 바뀌었어요');
      }
    }
    // 끝나면 규칙 상태와 맞춤
    this.ds = clone(this.st);
  }
  // 전투 중 대화(이벤트): 누르면 다음 줄
  talk(lines) {
    return new Promise((res) => {
      const box = $('bTalk'); let i = -1;
      const next = () => {
        i += 1;
        if (i >= lines.length || this.dead) { box.hidden = true; box.onclick = null; this.tapOff = null; res(); return; }
        const [who, text] = lines[i], w = this.h.who(who);
        const face = $('bTalkFace');
        if (w.face) { face.src = w.face; face.hidden = false; } else face.hidden = true;
        $('bTalkWho').textContent = w.name; $('bTalkText').textContent = text;
        this.h.sfx('page');
      };
      box.onclick = next; this.tapOff = next; box.hidden = false; next();
    });
  }
  // ---------- 대결 화면(공격·반격 연출, ⑤ #15·#16) ----------
  // seq: [치기 hit, (out), (반격 hit), (out)]. 반격 있음 1.6초 / 없음 1.0초, 적·동맹 차례는 ×0.75. 누르면 바로 끝
  duel(seq, fast) {
    const d = this.ds, h = seq[0];
    const A = byUid(d, h.from), D = byUid(d, h.to);
    const back = seq.find((x) => x.counter) || null;
    const k = fast ? 0.75 : 1;
    const left = A.side === 'e' ? D : A, right = left === A ? D : A;
    const tileOf = (u) => cellTiles(d, u.x, u.y)[0];
    this.duelSt = {
      A: clone(A), D: clone(D), left: left.uid, h, back, k, t: 0, total: (this.look ? (back ? 2.0 : 1.25) : back ? 1.6 : 1.0) * k,
      outD: seq.some((x) => (x.k === 'out' || x.k === 'leave') && x.uid === D.uid), outA: seq.some((x) => (x.k === 'out' || x.k === 'leave') && x.uid === A.uid),
      ranged: dist(A.x, A.y, D.x, D.y) > 1, backRanged: back && dist(A.x, A.y, D.x, D.y) > 1,
      tiles: { [left.uid]: tileOf(left), [right.uid]: tileOf(right) }, sounds: new Set(),
    };
    $('hud').classList.add('duelOn');
    return new Promise((res) => { this.duelSt.done = res; }).then(() => {
      $('hud').classList.remove('duelOn');
      // 지도 쪽 보이는 상태도 결과로
      D.hp = h.hp1; if (back) A.hp = back.hp1;
      for (const [u, out] of [[D, this.duelSt.outD], [A, this.duelSt.outA]]) if (out) { u.out = true; u.fade = 0; }
      this.duelSt = null;
    });
  }
  drawDuel(dt) {
    const S = this.duelSt, g = this.g;
    S.t += dt / 1000;
    const k = S.k, t = S.t / k;                     // t: 1배 속도 기준 시간
    const once = (key, at, fn) => { if (t >= at && !S.sounds.has(key)) { S.sounds.add(key); if (t - at < 0.3) fn(); } };   // ⑦ v2.9 #2: 눌러서 건너뛰면 지나친 소리는 안 냄
    const hit1 = this.look ? 0.45 : 0.25, hit2 = this.look ? 1.2 : 0.95, out1 = hit1 + 0.25, out2 = hit2 + 0.25;   // 초(1배 기준). 전체 길이와 함께 k배
    once('h1', hit1, () => this.h.sfx('hit'));
    if (S.back) once('h2', hit2, () => this.h.sfx('hit2'));
    if (S.outD) once('o1', out1, () => this.h.sfx('out'));
    if (S.outA) once('o2', out2, () => this.h.sfx('out'));
    // 바탕: 지도를 어둡게 + 가운데 지형 띠
    g.save();
    g.fillStyle = 'rgba(12,10,8,0.82)'; g.fillRect(0, 0, W, H);
    g.imageSmoothingEnabled = false;
    const L = S.left === S.A.uid ? S.A : S.D, Rt = L === S.A ? S.D : S.A;
    for (let x = 0; x < W; x += 96) {
      const im = this.h.img(tileFile(S.tiles[x < W / 2 ? L.uid : Rt.uid] || 'grass', this.h.theme)) || this.h.img('img/t_grass.png');
      for (const y of [216, 312]) { if (im) g.drawImage(im, x, y, 96, 96); else { g.fillStyle = '#6f8a4e'; g.fillRect(x, y, 96, 96); } }
    }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 216, W, 192);
    const bg = this.look && this.h.bg && this.h.img(this.h.bg), gr = this.look && this.h.img(landFile('grass', this.h.theme));
    if (bg && gr) this.duelStage(bg, gr, S.tiles[L.uid], S.tiles[Rt.uid]);
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, 0, W, 112); g.fillRect(0, 432, W, 108);
    // 이름·체력 막대
    const hpNow = (u) => {
      let hp = u.hp;
      const lerp = (a, b, s, e) => a + (b - a) * Math.min(1, Math.max(0, (t - s) / (e - s)));
      if (u.uid === S.D.uid) hp = lerp(S.h.hp0, S.h.hp1, hit1, hit1 + 0.2);
      if (S.back && u.uid === S.A.uid) hp = lerp(S.back.hp0, S.back.hp1, hit2, hit2 + 0.2);
      return Math.round(hp);
    };
    const bar = (u, x, col) => {
      const max = statsOf(u).hp, hp = hpNow(u);
      g.fillStyle = '#fff6e4'; g.font = '800 26px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'left';
      g.fillText(`${nameOf(u)}  Lv${u.lv}`, x, 46);
      g.fillStyle = '#4a3b30'; g.fillRect(x, 60, 300, 18);
      g.fillStyle = col; g.fillRect(x, 60, 300 * Math.max(0, hp) / max, 18);
      g.fillStyle = '#fff'; g.font = '700 18px Pretendard, "Malgun Gothic", sans-serif'; g.fillText(`${hp} / ${max}`, x + 310, 76);
    };
    bar(L, 40, L.side === 'a' ? '#6aa67a' : '#3f8fd0'); bar(Rt, 520, '#d04a3f');
    // 장수(48px 도트 ×4). 왼쪽은 오른쪽을 보고, 오른쪽은 뒤집어 왼쪽을 봄
    const lunge = (s) => (t > s && t < s + 0.4 ? Math.sin((t - s) / 0.4 * Math.PI) : 0);
    const shake = (s) => (t > s && t < s + 0.18 ? Math.sin(t * 90) * 7 : 0);
    const fade = (out, s) => (out ? Math.max(0, 1 - Math.max(0, t - s) / 0.3) : 1);
    const draw1 = (u, baseX, flip) => {
      const isA = u.uid === S.A.uid;
      let x = baseX;
      const dir = flip ? -1 : 1;
      if (isA && !S.ranged) x += dir * 250 * lunge(hit1 - 0.2);
      if (!isA && S.back && !S.backRanged) x += dir * 250 * lunge(hit2 - 0.2);
      x += isA ? shake(hit2) : shake(hit1);
      const alpha = isA ? fade(S.outA, out2) : fade(S.outD, out1);
      const mf = this.motion(u), sheet = mf && this.h.img(mf);
      const im = this.h.img(`img/p_${spriteKey(u)}.png`);
      g.save(); g.globalAlpha = alpha;
      if (this.look) g.fillStyle = 'rgba(10,20,10,0.35)', g.beginPath(), g.ellipse(x + 96, 384, 74, 13, 0, 0, Math.PI * 2), g.fill();
      if (sheetOk(sheet)) {
        // 치는 쪽: 때리는 순간(칸 10)이 hit 시각에 오게. 맞는 쪽: 그 시각부터 맞기
        const WIND = 0.32, my = isA ? hit1 : S.back ? hit2 : null, hurt = isA ? (S.back ? hit2 : null) : hit1;
        let f = my !== null ? frameOf({ k: 'atk', t0: my - WIND, wind: WIND }, t) : 0;
        if (!f && hurt !== null) f = frameOf({ k: 'hit', t0: hurt }, t);
        if (flip) { g.translate(x + 96, 0); g.scale(-1, 1); g.translate(-(x + 96), 0); }
        g.drawImage(sheet, f * CELL, 0, CELL, CELL, x + 96 - CELL * 2, 388 - FOOT * 4, CELL * 4, CELL * 4);
      } else if (im) {
        if (flip) { g.translate(x + 192, 196); g.scale(-1, 1); g.drawImage(im, 0, 0, 192, 192); }
        else g.drawImage(im, x, 196, 192, 192);
      } else { g.fillStyle = u.side === 'e' ? '#a8322b' : '#355f8a'; g.fillRect(x + 50, 240, 90, 140); }
      g.restore();
    };
    const LX = 150, RX = 618;
    draw1(L, LX, false); draw1(Rt, RX, true);
    // 베는 자국(맞붙어 칠 때): 맞는 쪽 몸을 가르는 초승달
    const slash = (victim, s) => {
      if (t < s - 0.02 || t > s + 0.2) return;
      const q = Math.min(1, (t - s + 0.02) / 0.09), a = 1 - Math.max(0, (t - s - 0.05) / 0.15), left = victim === L, cx = (left ? LX : RX) + 96, dir = left ? -1 : 1;
      g.save(); g.translate(cx, 300); g.scale(dir, 1); g.rotate(-0.35); g.globalAlpha = Math.max(0, a);
      for (const [r1, r2, col] of [[104, 60, 'rgba(255,214,120,0.75)'], [100, 74, '#fffdf2']]) { const e0 = -1.25, e1 = e0 + 2.5 * q; g.fillStyle = col; g.beginPath(); g.ellipse(-30, 0, r1, r1, 0, e0, e1); g.ellipse(-46, 0, r2 + 20, r2 + 20, 0, e1, e0, true); g.closePath(); g.fill(); }
      g.restore();
      for (let i = 0; i < 9; i++) { const an = i * 0.7 + 0.3, d = 20 + (t - s + 0.02) * (260 + i * 30); g.fillStyle = i % 2 ? '#ffe08a' : '#fff'; g.globalAlpha = Math.max(0, a); g.fillRect(Math.round((cx + Math.cos(an) * d) / 4) * 4, Math.round((296 + Math.sin(an) * d * 0.7) / 4) * 4, 8, 8); }
      g.globalAlpha = 1;
    };
    if (this.look && !S.ranged) slash(S.D.uid === L.uid ? L : Rt, hit1);
    if (this.look && S.back && !S.backRanged) slash(S.A.uid === L.uid ? L : Rt, hit2);
    // 화살(활로 칠 때)
    const arrow = (from, to, s) => {
      if (t < s || t > s + 0.22) return;
      const q = (t - s) / 0.22, fx = from === L ? LX + 150 : RX + 40, tx = to === L ? LX + 150 : RX + 40;
      const x = fx + (tx - fx) * q, y = 270 - Math.sin(q * Math.PI) * 40;
      g.strokeStyle = '#f3e6c8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 18 * Math.sign(tx - fx), y); g.lineTo(x, y); g.stroke();
    };
    if (S.ranged) arrow(S.A.uid === L.uid ? L : Rt, S.D.uid === L.uid ? L : Rt, hit1 - 0.22);
    if (S.backRanged) arrow(S.D.uid === L.uid ? L : Rt, S.A.uid === L.uid ? L : Rt, hit2 - 0.22);
    // 숫자(맞은 쪽 머리 위)와 「반격!」(되받아치는 쪽 발밑 띠) — 서로 겹치지 않게(시제품 지적)
    const num = (u, n, s, col) => {
      if (t < s || t > s + 0.55) return;
      const cx = (u.uid === L.uid ? LX : RX) + 96, y = 186 - (t - s) * 70;
      g.font = '900 54px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center';
      g.lineWidth = 7; g.strokeStyle = col; g.strokeText(String(n), cx, y); g.fillStyle = '#fff'; g.fillText(String(n), cx, y);
    };
    num(S.D, S.h.n, hit1, '#a8322b');
    if (S.back) {
      num(S.A, S.back.n, hit2, '#355f8a');
      if (t > out1 + 0.05 && t < hit2 + 0.2) {
        const cx = (S.D.uid === L.uid ? LX : RX) + 96;
        g.font = '900 46px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center';
        g.lineWidth = 7; g.strokeStyle = '#2b2420'; g.strokeText('반격!', cx, 478); g.fillStyle = '#ffd34d'; g.fillText('반격!', cx, 478);
      }
    }
    if (S.outD && t > out1) this.duelLabel('퇴각', (S.D.uid === L.uid ? LX : RX) + 96);
    if (S.outA && t > out2) this.duelLabel('퇴각', (S.A.uid === L.uid ? LX : RX) + 96);
    g.font = '600 16px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#cbbfae';
    g.fillText('화면을 누르면 넘어가요 · ≡ 메뉴에서 끌 수 있어요', W / 2, 524);
    g.restore();
    if (S.t >= S.total && S.done) { const f = S.done; S.done = null; f(); }
  }
  // v2.9 대결 무대: 그 전투의 수묵화 배경 + 풀밭 바닥
  duelStage(bg, gr, tl, tr) {
    const g = this.g, y0 = 112, y1 = 432, gy = 338;
    g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip();
    g.imageSmoothingEnabled = true; const s = W / bg.width; g.drawImage(bg, 0, y0 - 60, W, bg.height * s);
    g.fillStyle = 'rgba(40,30,20,0.18)'; g.fillRect(0, y0, W, gy - y0);
    g.imageSmoothingEnabled = false; for (let x = 0; x < W; x += 96) {
      const n = x < W / 2 ? tl : tr, l = ['stone', 'gate', 'wall'].includes(n) ? 'stone' : n === 'swamp' ? 'swamp' : null, sheet = l && this.h.img(landFile(l, this.h.theme));
      if (n === 'ship') deck(g, x, gy, x / 96, 0, 3); else if (sheet) g.drawImage(sheet, 15 * 32, 0, 32, 32, x, gy, 96, 96); else g.drawImage(gr, x, gy, 96, 96);
    }
    g.fillStyle = 'rgba(74,56,34,0.40)'; g.fillRect(0, gy, W, y1 - gy);   // 바닥을 배경 그림의 흐린 빛에 맞춤
    const sh = g.createLinearGradient(0, gy - 26, 0, gy + 50); sh.addColorStop(0, 'rgba(20,40,20,0)'); sh.addColorStop(0.34, 'rgba(20,40,20,0.55)'); sh.addColorStop(1, 'rgba(20,40,20,0)'); g.fillStyle = sh; g.fillRect(0, gy - 26, W, 76);
    g.restore();
  }
  duelLabel(text, cx) {
    const g = this.g;
    g.font = '900 34px Pretendard, "Malgun Gothic", sans-serif'; g.textAlign = 'center';
    g.lineWidth = 6; g.strokeStyle = '#2b2420'; g.strokeText(text, cx, 420); g.fillStyle = '#fff4e0'; g.fillText(text, cx, 420);
  }
  followIfFar(x, y) {
    const [sx, sy] = this.toScreen(x, y);
    if (sx < 40 || sx > W - 80 || sy < TOP + 30 || sy > H - 80) this.centerOn(x, y);
  }
  pop(u, text, color, size) { const [sx, sy] = this.toScreen(u.x, u.y); this.fx.push({ x: sx + this.T / 2, y: sy + 6, text, color, size, t: 0, life: 900 }); }
  async banner(text) { const b = $('banner'); b.textContent = text; b.hidden = false; this.h.sfx('phase'); await sleep(800); b.hidden = true; }

  updateHud(d = this.st) {
    $('hudName').textContent = this.h.title;
    const lim = turnLimit(this.st);
    $('hudTurn').textContent = lim ? `${d.turn} / ${lim}턴` : `${d.turn}턴`;
    $('hudSky').innerHTML = d.fires ? `<i class="sky ${d.sky}"></i>${raining(d) ? `비${d.skyT ? ` ${d.skyT}턴` : ''}` : '맑음'} · 바람 ${DIR_ARROW[d.wind]}` : '';
    $('hudGoal').textContent = '목표: ' + (this.st.goal || this.h.goal);
    $('btnEnd').disabled = d.phase !== 'p';
  }
  showInfo(u, x, y) {
    const c = $('unitCard');
    if (!u) {
      const t = TERRAIN[this.st.map[y][x]];
      const more = [hasKeg(this.st, x, y) && '화약통: 곁에서 불을 쓰거나 적을 밀어 부딪히면 폭발(둘레 1칸, 최대 체력의 25%)', onFire(this.st, x, y) && '불타는 중: 여기서 차례를 시작하면 체력 12% 잃음', isPool(this.st, x, y) && '웅덩이: 벼락이 같은 웅덩이의 적에게 이어짐', this.st.map[y][x] === 'f' && !onFire(this.st, x, y) && !(this.st.burnt || []).includes(`${x},${y}`) && '불 기술에 맞으면 불붙어 바람 쪽 숲으로 번짐', this.st.map[y][x] === 'm' && '보병·궁병은 여기서 낙석을 쓸 수 있음'].filter(Boolean);
      c.innerHTML = `<div><b>${t.name}</b>${more.map((m) => `<br><b class="bad">${m}</b>`).join('')}<br>받는 피해 ×${t.mul}${t.heal ? ` · 차례마다 체력 ${t.heal * 100}% 회복` : ''}<br>걸어서 ${t.foot || '못 감'} · 말 ${t.horse || '못 감'} · 전차 ${t.cart || '못 감'}</div>`;
      c.hidden = false; return;
    }
    const S = statsOf(u), C = CLASSES[u.cls];
    const tile = TERRAIN[this.st.map[u.y][u.x]];
    c.innerHTML = `<img src="${faceOf(u)}" onerror="this.style.visibility='hidden'">
      <div style="flex:1"><b>${nameOf(u)}</b> ${C.name}<span class="stars">${stars(u.cls)}</span> Lv${u.lv}${u.side === 'p' ? ` <small>경험 ${u.exp}/100</small>` : ''}
      <div class="bar ${u.side === 'e' ? 'e' : ''}"><i style="width:${100 * u.hp / S.hp}%"></i></div>
      체력 ${u.hp}/${S.hp}${S.sp ? ` · 책략 ${u.sp}/${S.sp}` : ''}<br>공격 ${S.atk} · 방어 ${S.def} · 지력 ${S.int} · 이동 ${S.move}<br><small>기술: ${skillsOf(u).map((k) => SKILLS[k].name).join('·') || '없음'}${u.fx && u.fx.guard ? ' · 철벽 중' : ''}${u.fx && u.fx.atk ? ' · 공격↑' : ''}${u.fx && u.fx.confuse ? ' · 혼란' : ''}</small><br><small>${tile.name}에 있음(받는 피해 ×${tile.mul})</small></div>`;
    c.hidden = false;
  }
  // 첫 전투 안내(손가락 대신 글)
  guide() {
    const gEl = $('guide');
    if (this.st.id !== 'b1' || this.st.turn > 2 || this.st.result || this.ds.phase !== 'p') { gEl.hidden = true; return; }
    let msg = '';
    if (this.ds.phase !== 'p') msg = '';
    else if (this.mode === 'idle') msg = '파란 바닥의 우리 장수를 눌러 보세요';
    else if (this.mode === 'sel') msg = '파란 칸을 누르면 그리로 가요 · 빨간 적을 바로 누르면 공격 준비!';
    else if (this.mode === 'menu') msg = '할 일을 골라요. 공격할 적이 없으면 [대기]';
    else if (this.mode === 'target') msg = '숫자를 보고 [공격!]을 눌러요';
    gEl.textContent = msg; gEl.hidden = !msg;
  }
}
function statsAff(u, t) { return affinity(CLASSES[u.cls].type, CLASSES[t.cls].type); }
