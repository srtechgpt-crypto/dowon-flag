// 전투 화면: 지도·장수 그리기, 누르기, 움직임 보여 주기 (규칙은 rules.js, 저장은 ui.js가 hooks로)
import { TERRAIN, SKILLS, statsOf, moveRange, targetsFrom, forecast, fireDamage, healAmount, friends, dist,
  moveUnit, attack, useSkill, useTool, wait, judge, turnLimit, byUid, unitAt, canReach } from './rules.js';
import { endPlayerTurn, allDone } from './battle.js';
import { OFFICERS, SOLDIERS, CLASSES } from './data/units.js';
import { ITEMS } from './data/items.js';

export const W = 960, H = 540, TOP = 40;
const $ = (id) => document.getElementById(id);
const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
export const nameOf = (u) => proto(u).name;
const clone = (o) => JSON.parse(JSON.stringify(o));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 그림 이름: 이름 있는 장수는 자기 그림, 병사는 병과 그림
const SPRITE = { rebel: 'rebel', rebelA: 'rebelA', inf: 'inf', cav: 'cav', arc: 'arc', str: 'str', rebelboss: 'rebelboss', chengyz: 'rebelboss', dengmao: 'rebelboss' };
export const spriteKey = (u) => (u.cls === 'inf2' || u.cls === 'cav2' || u.cls === 'arc2' || u.cls === 'lord2') && !OFFICERS[u.key] ? u.cls : (SPRITE[u.key] || u.key);
export const FACE = (key) => `img/f_${key}.png`;
// 장수 얼굴: 이름 있는 장수는 자기 얼굴, 황건적은 황건 두령 얼굴, 그 밖의 병사는 병사 얼굴
export const faceOf = (u) => FACE(OFFICERS[u.key] ? u.key : (u.key === 'rebel' || u.key === 'rebelA') ? 'rebelboss' : 'soldier');

// ---------- 지도 그림(한 번 그려 둠) ----------
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function drawTile(g, ch, x, y, T, r) {
  const X = x * T, Y = y * T;
  const base = { '.': '#d4cba6', r: '#dccfa6', f: '#cdc59e', m: '#c9bea0', v: '#d4cba6', c: '#c4b9a3', g: '#c4b9a3', w: '#8fb0bd', '#': '#7a7064', b: '#8fb0bd' }[ch];
  g.fillStyle = base; g.fillRect(X, Y, T, T);
  // 한지 결
  g.fillStyle = 'rgba(90,70,40,0.06)';
  for (let i = 0; i < 4; i++) g.fillRect(X + r() * T, Y + r() * T, 2 + r() * 4, 1);
  g.lineWidth = Math.max(1, T / 32);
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
  'stone', 'gate', 'water', 'bridge', 'wall'].map((n) => `img/t_${n}.png`);
// 유닛 도트 그림(img/p_*.png) — spriteKey가 돌려주는 이름 전부
export const PIXEL_KEYS = ['liubei', 'lord2', 'guanyu', 'zhangfei', 'jianyong', 'zhaoyun', 'taishici', 'sunqian', 'mizhu', 'gongsun',
  'caocao', 'rebelboss', 'huaxiong', 'lubu', 'guanhai', 'jiling', 'chengong', 'gaoshun', 'liudai', 'wangzhong', 'xiahoudun',
  'rebel', 'rebelA', 'inf', 'inf2', 'cav', 'cav2', 'arc', 'arc2', 'str'];
export const PIXEL_FILES = [...TILE_FILES, ...PIXEL_KEYS.map((k) => `img/p_${k}.png`)];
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
    case 'b': { const rl = (t) => t !== null && ROADLIKE.includes(t); const v = rl(at(x, y - 1)) || rl(at(x, y + 1)); return ['water', v ? 'bridge|v' : 'bridge']; }
    case 'r': {
      const link = (X, Y) => { const t = at(X, Y); return t === null || ROADLIKE.includes(t); };
      return ['grass', `road|${link(x, y - 1) ? 1 : 0}${link(x + 1, y) ? 1 : 0}${link(x, y + 1) ? 1 : 0}${link(x - 1, y) ? 1 : 0}`];
    }
    default: return ['grass'];
  }
}
function drawPixelCell(g, st, x, y, T, get) {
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
    const im = get(`img/t_${name}.png`); if (!im) return false;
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
function mapImage(st0, T, get = () => null) {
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
    if (drawPixelCell(g, st, x, y, T, get)) done++;
    else { const rr = rnd(Math.floor(save * 1e9) + 1); drawTile(g, st.map[y][x], x, y, T, rr); }
  }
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
    this.T = Math.round(Math.max(48, Math.min(72, Math.min(W / Wn, (H - TOP) / Hn))));
    this.mapW = Wn * this.T; this.mapH = Hn * this.T;
    this.cells = Wn * Hn;
    this.remap();
    this.cam = { x: 0, y: 0 }; this.clampCam();
    const lord = st.units.find((u) => u.key === 'liubei');
    if (lord) this.centerOn(lord.x, lord.y);
    this.mode = 'idle'; this.sel = null; this.busy = false; this.fx = []; this.t = 0;
    this.bindInput(); this.bindHud();
    this.updateHud();
    $('hud').hidden = false;
    this.guide();
  }
  destroy() { this.dead = true; $('hud').hidden = true; this.hideMenus(); this.cv.onpointerdown = this.cv.onpointermove = this.cv.onpointerup = null; }

  // 지도 그림은 이 화면이 가진다. 도트 타일이 더 읽힐 때마다 다시 그림(다 그렸으면 멈춤)
  remap() {
    const m = mapImage(this.st, this.T, (src) => this.h.img(src));
    this.img = m.c; this.mapDone = m.done;
  }
  clampCam() {
    const vw = W, vh = H - TOP;
    this.cam.x = this.mapW <= vw ? -(vw - this.mapW) / 2 : Math.max(0, Math.min(this.mapW - vw, this.cam.x));
    this.cam.y = this.mapH <= vh ? -(vh - this.mapH) / 2 : Math.max(0, Math.min(this.mapH - vh, this.cam.y));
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
      const have = TILE_FILES.filter((f) => this.h.img(f)).length;
      if (have !== this.tilesHave) { this.tilesHave = have; this.remap(); }
    }
    g.fillStyle = '#2b2420'; g.fillRect(0, 0, W, H);
    g.drawImage(this.img, -this.cam.x, TOP - this.cam.y);
    const st = this.ds;
    // 탈출 깃발
    if (st.win.type === 'escape') { const [sx, sy] = this.toScreen(st.win.x, st.win.y); this.flag(sx + T / 2, sy + T * 0.9, T, '#d9a520'); }
    // 범위 표시
    if (this.range) for (const k of this.range.keys()) { const [x, y] = k.split(',').map(Number); this.tileFill(x, y, this.rangeColor || 'rgba(60,110,200,0.32)'); }
    if (this.reach) for (const k of this.reach) { const [x, y] = k.split(',').map(Number); this.tileFill(x, y, 'rgba(200,50,40,0.30)'); }
    if (this.targets) for (const u of this.targets) this.tileFill(u.x, u.y, 'rgba(220,40,30,0.45)', true);
    if (this.pend) this.tileFill(this.pend.x, this.pend.y, 'rgba(255,230,120,0.45)', true);
    // 장수(위 줄부터)
    const list = st.units.filter((u) => !u.out || u.fade > 0).sort((a, b) => a.y - b.y);
    for (const u of list) this.drawUnit(u);
    for (const u of list) this.drawBars(u);
    // 떠오르는 숫자
    for (const f of this.fx) {
      f.t += dt; const k = f.t / f.life;
      g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
      g.font = `900 ${f.size || 30}px Pretendard, "Malgun Gothic", sans-serif`; g.textAlign = 'center';
      g.lineWidth = 5; g.strokeStyle = '#2b2420'; g.strokeText(f.text, f.x, f.y - k * 34); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y - k * 34);
      g.restore();
    }
    this.fx = this.fx.filter((f) => f.t < f.life);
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
  drawUnit(u) {
    const g = this.g, T = this.T;
    const px = u.ax ?? u.x, py = u.ay ?? u.y;
    const sx = px * T - this.cam.x, sy = py * T - this.cam.y + TOP;
    const sideCol = { p: '#355f8a', a: '#3f6b4f', e: '#a8322b' }[u.side];
    g.save();
    if (u.out) g.globalAlpha = Math.max(0, u.fade || 0);
    // 바닥 원(편 색)
    g.fillStyle = sideCol; g.globalAlpha *= 0.85;
    g.beginPath(); g.ellipse(sx + T / 2, sy + T * 0.86, T * 0.36, T * 0.12, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha /= 0.85;
    const key = spriteKey(u);
    const pix = this.h.img(`img/p_${key}.png`);
    const im = pix || this.h.img(`img/u_${key}.png`);
    const done = u.done && u.side === 'p' && this.ds.phase === 'p';
    if (done) g.filter = 'grayscale(0.85) brightness(0.9)';
    if (im) {
      // 도트(48×48, 발끝 맨 아래 줄): 배율 T/32, 발을 칸 아래쪽에. 옛 그림: 높이 T*1.18
      const hgt = pix ? 48 * T / 32 : T * 1.18, wid = pix ? hgt : im.width * hgt / im.height;
      const foot = pix ? T * 0.94 : T * 0.9;
      const bob = u.side === this.ds.phase && !u.done ? Math.sin(this.t * 4 + px) * (pix ? 1.5 : 1.2) : 0;
      g.save();
      g.imageSmoothingEnabled = !pix;
      if (u.side === 'e') { g.translate(sx + T / 2, 0); g.scale(-1, 1); g.translate(-(sx + T / 2), 0); }
      g.drawImage(im, Math.round(sx + T / 2 - wid / 2), Math.round(sy + foot - hgt + (pix ? Math.round(bob) : bob)), wid, hgt);
      g.restore();
    } else {
      g.fillStyle = sideCol; g.beginPath(); g.arc(sx + T / 2, sy + T / 2, T * 0.34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = `700 ${Math.round(T * 0.32)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(nameOf(u)[0], sx + T / 2, sy + T / 2);
    }
    g.filter = 'none';
    if (u.hit > 0) { g.globalAlpha = Math.min(1, u.hit); g.fillStyle = 'rgba(255,60,40,0.45)'; g.fillRect(sx + 4, sy + 4, T - 8, T - 8); g.globalAlpha = 1; }
    g.restore();
  }

  drawBars(u) {
    if (u.out) return;
    const g = this.g, T = this.T;
    const px = u.ax ?? u.x, py = u.ay ?? u.y;
    const sx = px * T - this.cam.x, sy = py * T - this.cam.y + TOP;
    // 체력 막대
    {
      const max = statsOf(u).hp, w = T * 0.8;
      g.fillStyle = 'rgba(30,24,20,0.75)'; g.fillRect(sx + T * 0.1, sy + T - 7, w, 6);
      g.fillStyle = u.side === 'e' ? '#d9533f' : u.side === 'a' ? '#6aa67a' : '#5aa0d8';
      g.fillRect(sx + T * 0.1 + 1, sy + T - 6, (w - 2) * Math.max(0, u.hp) / max, 4);
    }
    if (u.boss && !u.out) this.flag(sx + T * 0.86, sy + T * 0.5, T * 0.6, '#a8322b');
  }

  // ---------- 누르기 ----------
  bindInput() {
    let down = null, moved = false;
    const pos = (e) => { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    this.cv.onpointerdown = (e) => { down = { p: pos(e), cam: { ...this.cam } }; moved = false; };
    this.cv.onpointermove = (e) => {
      if (!down) return;
      const [x, y] = pos(e), dx = x - down.p[0], dy = y - down.p[1];
      if (!moved && Math.hypot(dx, dy) > 10) moved = true;
      if (moved) { this.cam.x = down.cam.x - dx; this.cam.y = down.cam.y - dy; this.clampCam(); }
    };
    this.cv.onpointerup = (e) => { if (down && !moved) this.tap(...pos(e)); down = null; };
  }
  bindHud() {
    $('aAttack').onclick = () => this.pickTargets('attack');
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
      const score = -f.back * 2 - dist(x, y, me.x, me.y) * 0.5 - TERRAIN[this.st.map[y][x]].mul * 10;
      if (!best || score > best.score) best = { x, y, score };
    }
    return best ? { x: best.x, y: best.y } : null;
  }
  clearSel(all = true) {
    this.range = this.reach = this.targets = this.pend = null; this.sel = all ? null : this.sel; this.mode = all ? 'idle' : this.mode;
    this.hideMenus();
    if (all) $('unitCard').hidden = true;
  }
  hideMenus() { for (const id of ['actMenu', 'subMenu', 'fcCard']) $(id).hidden = true; }
  cancel() { const u = this.sel; this.hideMenus(); this.targets = null; this.pend = null; if (u) this.select(u); else this.clearSel(); }

  // 이동 뒤 메뉴(못 쓰는 것은 숨김, ⑤ #11)
  openMenu() {
    const u = this.sel, p = this.pend, st = this.st;
    this.mode = 'menu'; this.range = null; this.reach = null;
    const ghost = { ...u, x: p.x, y: p.y };
    const canAtk = targetsFrom(st, ghost, p.x, p.y).length > 0;
    const skills = proto(u).skills.filter((s) => u.sp >= SKILLS[s].sp && this.skillTargets(ghost, s).length);
    const tools = Object.keys(st.bag).filter((k) => st.bag[k] > 0 && ITEMS[k].kind === 'tool') ;
    const toolOk = tools.length && st.units.some((o) => !o.out && friends(o.side, u.side) && dist(p.x, p.y, o.x === u.x && o.y === u.y ? p.x : o.x, o.x === u.x && o.y === u.y ? p.y : o.y) <= 1 && o.hp < statsOf(o).hp);
    $('aAttack').hidden = !canAtk; $('aSkill').hidden = !skills.length; $('aTool').hidden = !toolOk;
    $('actMenu').hidden = false; $('subMenu').hidden = true; $('fcCard').hidden = true;
    this.guide();
  }
  skillTargets(ghost, s) {
    const S = SKILLS[s];
    return this.st.units.filter((o) => !o.out && dist(ghost.x, ghost.y, o.uid === ghost.uid ? ghost.x : o.x, o.uid === ghost.uid ? ghost.y : o.y) <= S.range &&
      (S.kind === 'harm' ? !friends(o.side, ghost.side) && this.st.map[o.y][o.x] !== 'w' : friends(o.side, ghost.side) && o.hp < statsOf(o).hp));
  }
  pickTargets(kind, extra) {
    const u = this.sel, p = this.pend, ghost = { ...u, x: p.x, y: p.y };
    this.action = { type: kind, ...extra };
    if (kind === 'attack') this.targets = targetsFrom(this.st, ghost, p.x, p.y);
    else if (kind === 'skill') this.targets = this.skillTargets(ghost, extra.skill);
    else this.targets = this.st.units.filter((o) => !o.out && friends(o.side, u.side) && dist(p.x, p.y, o.uid === u.uid ? p.x : o.x, o.uid === u.uid ? p.y : o.y) <= 1 && o.hp < statsOf(o).hp);
    this.mode = 'target';
    $('actMenu').hidden = true; $('subMenu').hidden = true;
    if (this.targets.length === 1) this.forecastCard(this.targets[0]);
    this.guide();
  }
  skillMenu() {
    const u = this.sel, m = $('subMenu'); m.innerHTML = '';
    for (const s of proto(u).skills) {
      const S = SKILLS[s], b = document.createElement('button');
      b.innerHTML = `${S.name}<small>책략점 ${S.sp} · ${S.kind === 'harm' ? '적에게 불' : '아군 회복'}</small>`;
      b.disabled = u.sp < S.sp || !this.skillTargets({ ...u, x: this.pend.x, y: this.pend.y }, s).length;
      b.onclick = () => this.pickTargets('skill', { skill: s });
      m.appendChild(b);
    }
    m.hidden = false;
  }
  toolMenu() {
    const m = $('subMenu'); m.innerHTML = '';
    for (const k of Object.keys(this.st.bag)) {
      if (!(this.st.bag[k] > 0) || ITEMS[k].kind !== 'tool') continue;
      const b = document.createElement('button');
      b.innerHTML = `${ITEMS[k].name} ×${this.st.bag[k]}<small>${ITEMS[k].desc}</small>`;
      b.onclick = () => this.pickTargets('tool', { item: k });
      m.appendChild(b);
    }
    m.hidden = false;
  }
  // 예상 카드: 그 난이도의 실제 숫자(⑤ #2)
  forecastCard(t) {
    const u = this.sel, p = this.pend, st = this.st;
    if (!this.action || this.mode !== 'target') this.action = { type: 'attack' };
    this.mode = 'target';
    this.target = t;
    const c = $('fcCard'), a = this.action;
    const face = (o) => `<img src="${faceOf(o)}" onerror="this.style.visibility='hidden'">`;
    let html = '';
    if (a.type === 'attack') {
      const f = forecast(st, u, t, p.x, p.y);
      const aff = { 1.25: '유리 ▲', 0.8: '불리 ▼', 1: '' }[[1.25, 0.8, 1].find((v) => v === statsAff(u, t)) ?? 1] || '';
      html = `<div class="fcRow">${face(u)}<b>${nameOf(u)}</b> → <span class="num">${f.give}</span> ${face(t)}<b>${nameOf(t)}</b> <span>남는 체력 ${Math.max(0, t.hp - f.give)}</span> <b style="color:#3f6b4f">${aff}</b></div>
        <div class="fcRow">${f.kills ? '<b class="lvup">물리칠 수 있어요!</b>' : f.back ? `반격 <span class="num back">${f.back}</span> 받아요 (내 체력 ${Math.max(0, u.hp - f.back)})` : '반격 없음'}</div>`;
    } else if (a.type === 'skill') {
      const S = SKILLS[a.skill];
      const n = S.kind === 'harm' ? fireDamage(st, u, t) : Math.min(statsOf(t).hp - t.hp, healAmount(u));
      html = `<div class="fcRow">${face(u)}<b>${S.name}</b> → ${face(t)}<b>${nameOf(t)}</b> <span class="num ${S.kind === 'harm' ? '' : 'back'}">${S.kind === 'harm' ? n : '+' + n}</span></div><div class="fcRow">책략점 ${S.sp} 써요 · 반격 없음</div>`;
    } else {
      const n = Math.min(statsOf(t).hp - t.hp, ITEMS[a.item].heal);
      html = `<div class="fcRow">${face(t)}<b>${nameOf(t)}</b> ${ITEMS[a.item].name}으로 <span class="num back">+${n}</span></div>`;
    }
    c.innerHTML = html + `<div class="fcBtns"><button id="fcGo" class="big">${a.type === 'attack' ? '공격!' : a.type === 'skill' ? '쓰기!' : '쓰기!'}</button><button id="fcNo" class="mid">취소</button></div>`;
    c.hidden = false; $('actMenu').hidden = true; $('subMenu').hidden = true; $('unitCard').hidden = true;
    $('fcGo').onclick = () => this.commit({ ...a, tid: t.uid });
    $('fcNo').onclick = () => this.cancel();
    this.guide();
  }

  // ---------- 확정: 규칙 적용 → 저장 → 보여 주기 ----------
  async commit(a) {
    if (this.busy) return;
    const u = this.sel, p = this.pend || { x: u.x, y: u.y }, st = this.st;
    this.busy = true; this.hideMenus();
    const ev = [];
    if (p.x !== u.x || p.y !== u.y) { const m = moveUnit(st, u.uid, p.x, p.y); if (!m) { this.busy = false; this.cancel(); return; } ev.push(...m); }
    let r = null;
    if (a.type === 'attack') r = attack(st, u.uid, a.tid);
    else if (a.type === 'skill') r = useSkill(st, u.uid, a.skill, a.tid);
    else if (a.type === 'tool') r = useTool(st, u.uid, a.item, a.tid);
    if (!r) r = wait(st, u.uid);
    ev.push(...r);
    const res = judge(st);
    if (res) st.result = res;
    this.clearSel();
    await this.h.save(st);
    await this.play(ev);
    this.busy = false;
    this.updateHud();
    if (res) { this.h.result(res, st); return; }
    if (allDone(st)) { await sleep(250); this.endTurn(); }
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
    this.busy = false;
    this.updateHud();
    if (result) { this.h.result(result, this.st); return; }
    const lord = this.st.units.find((u) => u.key === 'liubei');
    this.guide();
  }
  // 바로 결과 상태로(다시 열었을 때)
  sync() { this.ds = clone(this.st); this.updateHud(); }

  async play(events) {
    const d = this.ds;
    for (const e of events) {
      if (this.dead) return;
      if (e.k === 'phase') {
        d.phase = e.side; if (e.turn) d.turn = e.turn;
        for (const u of d.units) if (u.side === e.side) { u.done = false; u.moved = false; }
        this.updateHud(d); this.guide();
        await this.banner(e.side === 'e' ? '적의 차례' : e.side === 'a' ? '동맹군의 차례' : `제${e.turn}턴 · 우리 차례`);
        continue;
      }
      const u = e.uid ? byUid(d, e.uid) : null;
      if (e.k === 'move') {
        const m = byUid(d, e.uid);
        this.followIfFar(e.to[0], e.to[1]);
        const steps = 10;
        for (let i = 1; i <= steps; i++) { m.ax = e.from[0] + (e.to[0] - e.from[0]) * i / steps; m.ay = e.from[1] + (e.to[1] - e.from[1]) * i / steps; await sleep(18); }
        m.x = e.to[0]; m.y = e.to[1]; delete m.ax; delete m.ay;
      } else if (e.k === 'hit' || e.k === 'fire') {
        const t = byUid(d, e.to), f = byUid(d, e.from);
        this.followIfFar(t.x, t.y);
        this.h.sfx(e.k === 'fire' ? 'fire' : e.counter ? 'hit2' : 'hit');
        if (f && !e.counter) { f.ax = f.x + Math.sign(t.x - f.x) * 0.2; f.ay = f.y + Math.sign(t.y - f.y) * 0.2; await sleep(110); delete f.ax; delete f.ay; }
        t.hp = Math.max(0, t.hp - e.n); t.hit = 1;
        this.pop(t, `-${e.n}`, e.k === 'fire' ? '#ff9a3c' : '#ff5a4a');
        for (let i = 0; i < 6; i++) { t.hit -= 0.17; await sleep(40); }
        t.hit = 0;
        await sleep(160);
      } else if (e.k === 'heal' || e.k === 'regen') {
        const t = byUid(d, e.to || e.uid);
        t.hp += e.n; this.h.sfx('heal');
        this.pop(t, `+${e.n}`, '#7fd68f');
        await sleep(e.k === 'regen' ? 200 : 450);
      } else if (e.k === 'out') {
        u.out = true; u.fade = 1; this.h.sfx('out');
        this.pop(u, '퇴각', '#fff4e0', 26);
        for (let i = 0; i < 10; i++) { u.fade -= 0.1; await sleep(35); }
      } else if (e.k === 'lvup') {
        u.lv = e.lv; this.h.sfx('lvup');
        this.pop(u, `레벨 업! Lv${e.lv}`, '#ffd54a', 26);
        await sleep(650);
      } else if (e.k === 'exp') {
        if (u) u.exp = (u.exp || 0) + e.n;
      } else if (e.k === 'wait') {
        if (u) u.done = true;
      }
      if (u && ['move', 'wait'].includes(e.k)) {}
    }
    // 끝나면 규칙 상태와 맞춤
    this.ds = clone(this.st);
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
    $('hudGoal').textContent = '목표: ' + this.h.goal;
    $('btnEnd').disabled = d.phase !== 'p';
  }
  showInfo(u, x, y) {
    const c = $('unitCard');
    if (!u) {
      const t = TERRAIN[this.st.map[y][x]];
      c.innerHTML = `<div><b>${t.name}</b><br>받는 피해 ×${t.mul}${t.heal ? ` · 차례마다 체력 ${t.heal * 100}% 회복` : ''}<br>걸어서 ${t.foot || '못 감'} · 말 ${t.horse || '못 감'}</div>`;
      c.hidden = false; return;
    }
    const S = statsOf(u), C = CLASSES[u.cls];
    const tile = TERRAIN[this.st.map[u.y][u.x]];
    c.innerHTML = `<img src="${faceOf(u)}" onerror="this.style.visibility='hidden'">
      <div style="flex:1"><b>${nameOf(u)}</b> ${C.name} Lv${u.lv}${u.side === 'p' ? ` <small>경험 ${u.exp}/100</small>` : ''}
      <div class="bar ${u.side === 'e' ? 'e' : ''}"><i style="width:${100 * u.hp / S.hp}%"></i></div>
      체력 ${u.hp}/${S.hp}${S.sp ? ` · 책략 ${u.sp}/${S.sp}` : ''}<br>공격 ${S.atk} · 방어 ${S.def} · 지력 ${S.int} · 이동 ${S.move}<br><small>${tile.name}에 있음(받는 피해 ×${tile.mul})</small></div>`;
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
function statsAff(u, t) {
  const a = CLASSES[u.cls].type, d = CLASSES[t.cls].type;
  const win = { cav: 'inf', inf: 'arc', arc: 'cav' };
  return win[a] === d ? 1.25 : win[d] === a ? 0.8 : 1;
}
