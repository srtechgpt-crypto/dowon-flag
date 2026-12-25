// 마을 걷기 화면(v1.3): 마을·건물 안 그리기 + 방향 패드 + 누르면 걷기 + 키보드 + 돌아다니는 사람
// 규칙 계산은 townwalk.js. 가게·대화·출전·장소 바꾸기는 hooks.act로 ui.js에 넘긴다.
import { TW, TH, TS, DIRS, passable, tapPlan, facePlan, stepEvent, canTalk, talkDir, wanderStep, seeded } from './townwalk.js';
import { mapImage } from './view.js';

const STEP = 0.17;            // 유비 한 칸(초)
const NPC_STEP = 0.32;        // 돌아다니는 사람 한 칸(초)
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

export class TownView {
  // hooks: { img(src) → Image|null, act(ev, here) — ev {type:'enter'|'exit'|'talk'|'gate', id},
  //          toast(msg), badges(placeId) → { [id]: '글' }, seed: '슬롯:장' }
  constructor(canvas, place, pos, hooks) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.h = hooks;
    this.held = []; this.busy = false; this.time = 0; this.raf = 0;
    this.setPlace(place, pos);
    this.bind();
    this.start();
  }
  setPlace(place, pos) {
    this.t = place;
    this.p = { x: pos.x, y: pos.y, dir: pos.dir || 'down' };
    this.from = null; this.prog = 0; this.path = []; this.then = null; this.goal = null; this.target = null; this.pendingTap = null; this.retry = 0;
    this.ground = null; this.groundDone = -1; this.mark = null;
    this.rnd = seeded(`${this.h.seed || ''}:${place.id}`);
    for (const n of place.npcs) { n.wait = 1 + this.rnd() * 3; }
  }
  start() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.frame(n)); } }
  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
  px() {
    if (!this.from) return { x: this.p.x * TS, y: this.p.y * TS };
    return { x: (this.from.x + (this.p.x - this.from.x) * this.prog) * TS, y: (this.from.y + (this.p.y - this.from.y) * this.prog) * TS };
  }
  // ----- 입력 -----
  bind() {
    const toCell = (e) => {
      const r = this.cv.getBoundingClientRect();               // 늘린 화면 → 내부 960×540
      const x = (e.clientX - r.left) * this.cv.width / r.width, y = (e.clientY - r.top) * this.cv.height / r.height;
      if (x < 0 || y < 0 || x >= TW * TS || y >= TH * TS) return null;
      return { x: Math.floor(x / TS), y: Math.floor(y / TS) };
    };
    this.onDown = (e) => {
      if (this.busy) return;
      const c = toCell(e); if (!c) return;
      this.held = [];
      // 한 칸 걷는 중이면 그 칸에 다 간 뒤에 새 목적지를 처리(⑦ #2)
      if (this.from) { this.pendingTap = c; this.path = []; this.then = null; this.target = null; this.goal = null; this.mark = { x: c.x, y: c.y, t: 0.6 }; return; }
      this.goTo(c, true);
    };
    this.cv.addEventListener('pointerdown', this.onDown);
    this.onKey = (e) => {
      if (this.busy) return;
      const d = KEYS[e.key];
      if (d) { e.preventDefault(); if (!e.repeat) this.press(d); return; }
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        if (this.from) return;
        const pl = facePlan(this.t, this.p, this.p.dir);
        if (!pl) return;
        this.path = pl.path; this.then = pl.then || null; this.target = pl.target || null; this.goal = null;
        if (!this.path.length && this.then) this.fire(this.then);
      }
    };
    this.onKeyUp = (e) => { const d = KEYS[e.key]; if (d) this.release(d); };
    this.onBlur = () => this.releaseAll();
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.pad = [...document.querySelectorAll('#townPad [data-dir]')];
    this.padOff = [];
    for (const b of this.pad) {
      const d = b.dataset.dir;
      const down = (e) => { e.preventDefault(); if (this.busy) return; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('on'); this.press(d); };
      const up = () => { b.classList.remove('on'); this.release(d); };
      const evs = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['lostpointercapture', up], ['pointerleave', up]];
      for (const [n, f] of evs) b.addEventListener(n, f);
      this.padOff.push(() => { for (const [n, f] of evs) b.removeEventListener(n, f); b.classList.remove('on'); });
    }
  }
  // 칸을 누름(또는 막혀서 다시 찾기): 길·할 일·대상을 새로 정함
  goTo(c, fromTap) {
    if (fromTap) this.retry = 0;
    const pl = tapPlan(this.t, this.here(), c.x, c.y);
    if (pl.fail) {
      this.path = []; this.then = null; this.target = null; this.goal = null;
      if (fromTap && this.h.toast) this.h.toast('갈 수 없어요');
      return false;
    }
    this.path = pl.path; this.then = pl.then || null; this.target = pl.target || null; this.goal = { x: c.x, y: c.y };
    if (fromTap) this.mark = { x: c.x, y: c.y, t: 0.6 };
    if (!this.from && !this.path.length && this.then) this.fire(this.then);
    return true;
  }
  press(d) { this.held = this.held.filter((x) => x !== d); this.held.push(d); this.path = []; this.then = null; this.goal = null; this.target = null; this.pendingTap = null; }
  release(d) { this.held = this.held.filter((x) => x !== d); }
  releaseAll() { this.held = []; for (const b of this.pad || []) b.classList.remove('on'); }
  here() { return { x: this.p.x, y: this.p.y }; }
  // ----- 가게·대화·장소·출전: 시작하는 순간 잠그고 그리기 반복도 멈춤 -----
  fire(ev) {
    if (ev.type === 'talk') {                                  // 대상이 그 자리에 있고 말할 수 있는 칸인지 다시 확인(⑤ #7)
      const n = this.t.npcs.find((m) => m.id === ev.id);
      if (!n) { this.path = []; this.then = null; this.target = null; return; }
      if (n.from) { this.target = n.id; return; }                // 상대가 한 칸 걷는 중: 멈출 때까지 기다렸다 다시(⑦ #3)
      if (!canTalk(n, this.p)) {
        if ((this.retry = (this.retry || 0) + 1) <= 2) { this.goTo({ x: n.x, y: n.y }, false); return; }
        this.path = []; this.then = null; this.target = null; return;
      }
      this.p.dir = talkDir(n, this.p);
      n.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' })[this.p.dir];
    }
    this.busy = true; this.path = []; this.then = null; this.target = null; this.goal = null; this.releaseAll();
    this.draw();
    this.stop();
    this.h.act(ev, { x: this.p.x, y: this.p.y, dir: this.p.dir, place: this.t.id });
  }
  // 다시 움직이게(대화 닫힘·가게에서 돌아옴). 장소를 바꾸려면 place와 pos를 같이
  resume(place, pos) {
    if (this.dead) return;
    if (place) this.setPlace(place, pos || place.start);
    else if (pos) { this.p = { ...this.p, ...pos }; this.from = null; }
    this.busy = false; this.releaseAll();
    this.start();
  }
  // ----- 움직임 -----
  frame(now) {
    if (this.dead || !this.raf) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.time += dt;
    if (!this.busy) this.update(dt);
    if (!this.raf) return;                                     // update 안에서 fire로 멈췄음
    this.draw();
    this.raf = requestAnimationFrame((n) => this.frame(n));
  }
  update(dt) {
    if (this.mark) { this.mark.t -= dt; if (this.mark.t <= 0) this.mark = null; }
    this.updateNpcs(dt);
    if (this.from) {
      this.prog += dt / STEP;
      if (this.prog < 1) return;
      this.from = null; this.prog = 0;
      const ev = stepEvent(this.t, this.p.x, this.p.y);         // 새로 들어선 칸에서만
      if (ev) { this.pendingTap = null; return this.fire(ev); }
      if (this.pendingTap) { const c = this.pendingTap; this.pendingTap = null; this.goTo(c, true); return; }
      if (!this.path.length && this.then) return this.fire(this.then);
    }
    let next = null;
    if (this.path.length) {
      next = this.path[0];
      if (!passable(this.t, next.x, next.y)) {                   // 사람이 끼어들었으면 다시 길 찾기(⑤ #5)
        if (!this.goal || !this.goTo(this.goal, false) || this.busy) { if (!this.busy) { this.path = []; this.then = null; this.target = null; } return; }
        if (!this.path.length) return;
        next = this.path[0];
        if (!passable(this.t, next.x, next.y)) { this.path = []; this.then = null; this.target = null; return; }
      }
      this.path.shift();
    } else if (this.held.length) {
      const d = this.held[this.held.length - 1], [dx, dy] = DIRS[d];
      this.p.dir = d;
      if (passable(this.t, this.p.x + dx, this.p.y + dy)) next = { x: this.p.x + dx, y: this.p.y + dy };
    }
    if (!next) { if (!this.path.length && this.then) this.fire(this.then); return; }
    const dx = next.x - this.p.x, dy = next.y - this.p.y;
    this.p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    this.from = { x: this.p.x, y: this.p.y }; this.p.x = next.x; this.p.y = next.y; this.prog = 0;
  }
  updateNpcs(dt) {
    for (const n of this.t.npcs) {
      if (n.from) { n.prog += dt / NPC_STEP; if (n.prog >= 1) { n.from = null; n.prog = 0; } continue; }
      if (!n.zone || n.id === this.target) continue;           // 다가가는 중인 상대는 멈춤
      n.wait -= dt; if (n.wait > 0) continue;
      n.wait = 2 + this.rnd() * 2;
      const avoid = [this.p, this.from, this.path[0], this.goal];
      const s = wanderStep(this.t, n, avoid, this.rnd);
      if (!s) continue;
      n.from = { x: n.x, y: n.y }; n.x = s.x; n.y = s.y; n.dir = s.dir; n.prog = 0;
    }
  }
  // ----- 그리기 -----
  draw() {
    const g = this.g, img = this.h.img;
    g.imageSmoothingEnabled = false;
    if (!this.ground || this.groundDone < TW * TH) {
      if (this.t.kind === 'town') { const m = mapImage({ map: this.t.map }, TS, img, false, this.t.season); this.ground = m.c; this.groundDone = m.done; }
      else { this.ground = roomImage(this.t, img); this.groundDone = img('img/t_stone.png') && img('img/t_wall.png') ? TW * TH : 0; }
    }
    g.fillStyle = '#1d1815'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.drawImage(this.ground, 0, 0);
    if (this.mark) { g.strokeStyle = `rgba(255,240,170,${this.mark.t / 0.6})`; g.lineWidth = 3; g.strokeRect(this.mark.x * TS + 4, this.mark.y * TS + 4, TS - 8, TS - 8); }
    const list = [];
    for (const o of this.t.objs) {
      if (o.kind === 'gate') list.push({ y: (o.y + 1) * TS - 1, f: () => this.drawGate(o) });
      else list.push({ y: (o.y + o.h) * TS - 2, f: () => this.drawObj(o) });
    }
    for (const n of this.t.npcs) {
      const nx = n.from ? n.from.x + (n.x - n.from.x) * n.prog : n.x, ny = n.from ? n.from.y + (n.y - n.from.y) * n.prog : n.y;
      list.push({ y: (ny + 1) * TS, f: () => this.drawMan(n.key, nx * TS, ny * TS, n.dir, !!n.from) });
    }
    const me = this.px();
    list.push({ y: me.y + TS + 0.5, f: () => this.drawMan('liubei', me.x, me.y, this.p.dir, !!this.from) });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.f();
    const badges = (this.h.badges && this.h.badges(this.t.id)) || {};
    for (const o of this.t.objs) if (o.label) this.drawLabel(o, badges[o.id]);
    for (const n of this.t.npcs) this.drawLabel(n, badges[n.id]);
  }
  drawObj(o) {
    const g = this.g, im = this.h.img(`img/${o.img}.png`);
    const X = o.x * TS, Y = o.y * TS, w = o.w * TS, h = o.h * TS;
    if (im) {
      const room = o.kind === 'furn';
      const s = room ? Math.min(w / im.width, (h + TS) / im.height) : Math.min(w / im.width, (h + TS * 0.4) / im.height);
      const dw = im.width * s, dh = im.height * s;
      g.drawImage(im, Math.round(X + (w - dw) / 2), Math.round(Y + h - dh + (room ? TS * 0.15 : TS * 0.25)), Math.round(dw), Math.round(dh));
    } else {
      g.fillStyle = '#7a5a3a'; g.fillRect(X + 4, Y + 4, w - 8, h - 8);
    }
  }
  drawGate(o) {
    const g = this.g, im = this.h.img('img/b_gate.png');
    const cx = o.x * TS + TS / 2, by = (o.y + 1) * TS;
    if (im) { const h = TS * 2.6, w = im.width * h / im.height; g.drawImage(im, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h)); }
  }
  drawMan(key, X, Y, dir, walking) {
    const g = this.g, im = this.h.img(`img/p_${key}.png`) || this.h.img('img/p_villager.png');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(X + TS / 2, Y + TS * 0.88, TS * 0.3, TS * 0.1, 0, 0, Math.PI * 2); g.fill();
    if (!im) return;
    const hgt = 48 * TS / 32, foot = TS * 0.94;
    const bob = walking ? Math.round(Math.abs(Math.sin(this.time * 14)) * -3) : Math.round(Math.sin(this.time * 3 + X) * 1);
    g.save();
    if (dir === 'left') { g.translate(X + TS / 2, 0); g.scale(-1, 1); g.translate(-(X + TS / 2), 0); }
    g.drawImage(im, Math.round(X + TS / 2 - hgt / 2), Math.round(Y + foot - hgt + bob), hgt, hgt);
    g.restore();
  }
  drawLabel(o, badge) {
    const g = this.g;
    let cx, top;
    if (o.kind === 'building') { cx = (o.x + o.w / 2) * TS; top = o.y * TS - 2; }
    else if (o.kind === 'gate') { cx = o.x * TS + TS / 2; top = (o.y - 1.8) * TS; }
    else {
      const ny = o.from ? o.from.y + (o.y - o.from.y) * o.prog : o.y, nx = o.from ? o.from.x + (o.x - o.from.x) * o.prog : o.x;
      cx = nx * TS + TS / 2; top = ny * TS - TS * 0.62;
    }
    g.font = '700 14px "Gowun Dodum", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(o.label).width + 14;
    g.fillStyle = o.role === 'officer' ? 'rgba(122,40,30,0.9)' : 'rgba(43,36,32,0.85)'; roundRect(g, cx - w / 2, top - 10, w, 20, 6); g.fill();
    g.fillStyle = '#fff6e4'; g.fillText(o.label, cx, top);
    if (badge) {
      g.font = '700 13px sans-serif';
      const bw = g.measureText(badge).width + 14, by = top - 22 + Math.round(Math.sin(this.time * 5) * 2);
      g.fillStyle = '#b8322a'; roundRect(g, cx - bw / 2, by - 10, bw, 20, 10); g.fill();
      g.fillStyle = '#fff'; g.fillText(badge, cx, by);
    }
  }
  destroy() {
    this.dead = true; this.stop();
    this.cv.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('keyup', this.onKeyUp); window.removeEventListener('blur', this.onBlur);
    for (const f of this.padOff) f();
  }
}

// 방 바닥·벽(캔버스): 나무 바닥은 손그림, 관청은 돌 타일, 벽은 성벽 타일
function roomImage(t, img) {
  const c = document.createElement('canvas'); c.width = TW * TS; c.height = TH * TS;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const stone = img('img/t_stone.png'), wall = img('img/t_wall.png');
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const ch = t.map[y][x], X = x * TS, Y = y * TS;
    if (ch === ' ') continue;
    if (ch === '#') {
      g.fillStyle = y === 1 ? '#6e5038' : '#4a3626'; g.fillRect(X, Y, TS, TS);
      if (wall && y === 1) g.drawImage(wall, X, Y, TS, TS);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X, Y + TS - 6, TS, 6);
      continue;
    }
    if (ch === 's' && stone) g.drawImage(stone, X, Y, TS, TS);
    else {
      g.fillStyle = (x + y) % 2 ? '#a77b4f' : '#9d7248'; g.fillRect(X, Y, TS, TS);
      g.fillStyle = 'rgba(70,45,25,0.35)'; for (let i = 1; i < 4; i++) g.fillRect(X, Y + i * TS / 4, TS, 2);
      g.fillStyle = 'rgba(70,45,25,0.25)'; g.fillRect(X + ((y * 17 + x * 7) % TS), Y, 2, TS / 4);
    }
    if (ch === 'E') {
      g.fillStyle = '#2b2018'; g.fillRect(X + 6, Y + TS / 2, TS - 12, TS / 2);
      g.fillStyle = '#e8c98a'; g.font = '700 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('▼ 나가기', X + TS / 2, Y + TS + 16);
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < TW; x++) if (t.map[2][x] !== ' ' && t.map[2][x] !== '#') g.fillRect(x * TS, 2 * TS, TS, 10);
  return c;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
