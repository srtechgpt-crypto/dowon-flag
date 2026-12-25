// v2.8 싸움터 규칙: 날씨·바람·불·화약통·경계·밀치기·협공·진형 (화면·저장 없음, 무작위 없음)
// 거리는 모두 맨해튼(상하좌우 걸음 수). p와 a는 한편(friends).
import { TERRAIN, SKILLS, statsOf, byUid, unitAt, tileAt, friends, dist, damage, canReach, retreat, fleeCheck, gainExp, moveUnit, attack, useSkill } from './rules.js';
import { CLASSES } from './data/units.js';
import { SKY } from './data/weather.js';

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];            // 바람이 불어 가는 쪽: 동·남·서·북
export const DIR_NAME = ['동쪽', '남쪽', '서쪽', '북쪽'], DIR_ARROW = ['→', '↓', '←', '↑'];
export const FIRE_LIFE = 3, FIRE_HURT = 0.12, KEG_HURT = 0.25, BUMP_HURT = 0.08, RAIN_TURNS = 3;
export const WATCH_MUL = 0.7, WATCH_N = 2, PINCER_MUL = 0.5, CHAIN_MUL = 0.5, SQUARE_MUL = 0.85, ARROW_MUL = 1.15;
export const POISON_FIRE = 1.5, SLOW = 2;
const K = (x, y) => `${x},${y}`;
const XY = (k) => k.split(',').map(Number);
const part = (u, r) => Math.max(1, Math.floor(statsOf(u).hp * r));   // 최대 체력 비율 피해: 버림, 최소 1

// ---------- 싸움터 상태 ----------
export const skyInfo = (id) => SKY[id] || {};
export const baseSky = (id) => skyInfo(id).sky || 'clear';
export const raining = (st) => st.sky === 'rain';
export function initField(st) {
  const w = skyInfo(st.id);
  st.sky = baseSky(st.id); st.skyT = 0; st.wind = w.wind || 0;
  st.fires = {}; st.burnt = []; st.kegs = (w.kegs || []).map(([x, y]) => K(x, y));
  return st;
}
export const snapshot = (st) => ({ k: 'field', sky: st.sky, skyT: st.skyT, wind: st.wind, fires: { ...st.fires }, burnt: [...(st.burnt || [])], kegs: [...(st.kegs || [])] });
export const hasKeg = (st, x, y) => !!st.kegs && st.kegs.includes(K(x, y));
export const onFire = (st, x, y) => !!(st.fires && st.fires[K(x, y)]);
// 비 웅덩이: 평지·길의 2×2 덩어리 다섯에 하나쯤(전투 번호와 좌표로 정해져 늘 같음)
export function isPool(st, x, y) {
  if (!raining(st) || !['.', 'r'].includes(tileAt(st, x, y))) return false;
  let h = 7; for (const c of String(st.id)) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return ((x >> 1) * 73 + (y >> 1) * 151 + h) % 5 === 0;
}
export function poolOf(st, x, y) {
  const out = new Set(); if (!isPool(st, x, y)) return out;
  const q = [[x, y]]; out.add(K(x, y));
  while (q.length) { const [a, b] = q.pop(); for (const [dx, dy] of DIRS) { const k = K(a + dx, b + dy); if (!out.has(k) && isPool(st, a + dx, b + dy)) { out.add(k); q.push([a + dx, b + dy]); } } }
  return out;
}
// 저장 검사: 자료·지도와 앞뒤가 맞는지(map = 사건까지 적용한 지도)
export function fieldOk(b, map) {
  const w = skyInfo(b.id), int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!b.units.every((u) => u && typeof u === 'object')) return false;   // ⑦ v2.8 #1
  if (!['clear', 'rain'].includes(b.sky) || !int(b.skyT, 0, RAIN_TURNS) || !int(b.wind, 0, 3)) return false;
  if (b.skyT > 0 ? (b.sky !== 'rain' || !!w.noRain) : b.sky !== baseSky(b.id)) return false;
  const cell = (k) => { const m = /^(0|[1-9]\d*),(0|[1-9]\d*)$/.exec(k); return (m && map[+m[2]] && map[+m[2]][+m[1]]) || null; };
  const was = (k) => cell(k) === 'f' || (cell(k) && b.fired && b.fired.length > 0);   // 탄 자리: 숲, 또는 사건으로 지형이 바뀐 칸
  if (!b.fires || typeof b.fires !== 'object' || Array.isArray(b.fires)) return false;
  if (!Object.entries(b.fires).every(([k, n]) => cell(k) === 'f' && int(n, 1, FIRE_LIFE)) || (b.sky === 'rain' && Object.keys(b.fires).length)) return false;
  if (!Array.isArray(b.burnt) || new Set(b.burnt).size !== b.burnt.length || !b.burnt.every((k) => typeof k === 'string' && was(k) && !b.fires[k])) return false;
  const kegs = new Set((w.kegs || []).map(([x, y]) => K(x, y)));
  if (!Array.isArray(b.kegs) || new Set(b.kegs).size !== b.kegs.length || !b.kegs.every((k) => kegs.has(k))) return false;
  return !b.units.some((u) => !u.out && b.kegs.includes(K(u.x, u.y)));
}

// 경험치: 기술이 이어지는 중(ev.later)이면 모아 두었다가 다 끝난 뒤 payLater에서 줌(⑦ v2.8 #6)
function earn(st, u, killed, kills, ev) { if (ev.later) ev.later.push([u, killed, kills]); else gainExp(st, u, 0, null, killed, ev, kills); }
export function payLater(st, ev) { const l = ev.later || []; delete ev.later; for (const [u, killed, kills] of l) if (!u.out) gainExp(st, u, 0, null, killed, ev, kills); }

// ---------- 불 ----------
function ignite(st, x, y) {
  const k = K(x, y);
  if (!st.fires || raining(st) || tileAt(st, x, y) !== 'f' || st.fires[k] || st.burnt.includes(k)) return false;
  st.fires[k] = FIRE_LIFE; return true;
}
// 다음 턴에 옮겨붙을 칸(지금 불 목록만 봄 — 새 불은 다음 턴부터)
export function nextFires(st) {
  if (raining(st)) return [];
  const [dx, dy] = DIRS[st.wind || 0], out = new Set();
  for (const k of Object.keys(st.fires || {})) { const [x, y] = XY(k), n = K(x + dx, y + dy); if (tileAt(st, x + dx, y + dy) === 'f' && !st.fires[n] && !(st.burnt || []).includes(n)) out.add(n); }
  return [...out].sort();
}
// 턴이 바뀔 때 한 번(우리 차례 시작 앞): 부른 비 줄이기 → 번지기 → 타 없어지기 → 저절로 터지는 화약통
export function turnField(st) {
  const ev = []; if (!st.fires) return ev;
  const before = JSON.stringify(snapshot(st));
  if (st.skyT > 0 && --st.skyT === 0) st.sky = baseSky(st.id);
  if (raining(st)) st.fires = {};
  else {
    const fresh = nextFires(st);
    for (const k of Object.keys(st.fires)) if (--st.fires[k] <= 0) { delete st.fires[k]; st.burnt.push(k); }
    for (const k of fresh) st.fires[k] = FIRE_LIFE;
    if (JSON.stringify(snapshot(st)) !== before) ev.push(snapshot(st));
    for (const k of fresh) { const [x, y] = XY(k); blastNear(st, x, y, null, ev); }
    return ev;
  }
  if (JSON.stringify(snapshot(st)) !== before) ev.push(snapshot(st));
  return ev;
}
// 불 기술에 맞은 칸들: 숲에 불이 붙고, 1칸 안 화약통이 터짐
export function burnCells(st, cells, by, ev) {
  if (!st.fires || raining(st)) return;
  let lit = false; for (const [x, y] of cells) lit = ignite(st, x, y) || lit;
  if (lit) ev.push(snapshot(st));
  for (const [x, y] of cells) blastNear(st, x, y, by, ev);
}
function blastNear(st, x, y, by, ev) {
  for (const k of [...(st.kegs || [])].sort()) { const [a, b] = XY(k); if (st.kegs.includes(k) && dist(a, b, x, y) <= 1) explode(st, k, by, ev); }
}
// 폭발: 통마다 한 번, 이어 터져도 한 사람은 한 번만 다침. by(터뜨린 장수)가 있을 때만 쓰러질 수 있음
export function explode(st, key, by, ev) {
  const q = [key], hurt = new Set(), dead = []; let lit = false;
  st.kegs = st.kegs.filter((k) => k !== key);
  while (q.length) {
    const [x, y] = XY(q.shift());
    ev.push({ k: 'boom', at: [x, y] });
    for (const o of st.units) {
      if (o.out || hurt.has(o.uid) || dist(o.x, o.y, x, y) > 1) continue;
      hurt.add(o.uid);
      const n = by ? part(o, KEG_HURT) : Math.min(o.hp - 1, part(o, KEG_HURT)); if (n <= 0) continue;
      const h0 = o.hp; o.hp = Math.max(0, o.hp - n);
      ev.push({ k: 'fire', from: by ? by.uid : null, to: o.uid, n, hp0: h0, hp1: o.hp, area: true, boom: true });
      dead.push(o);
    }
    for (const [dx, dy] of DIRS) lit = ignite(st, x + dx, y + dy) || lit;
    for (const k of [...st.kegs].sort()) { const [a, b] = XY(k); if (dist(a, b, x, y) <= 1) { st.kegs = st.kegs.filter((z) => z !== k); q.push(k); } }
  }
  ev.push(snapshot(st));
  let kills = 0;
  for (const o of dead) if (!fleeCheck(st, o, ev) && o.hp === 0 && !o.out) { const foe = by && !friends(by.side, o.side); retreat(st, o, ev, foe ? by : null); if (foe) kills++; }
  if (by && !by.out && kills) earn(st, by, false, kills, ev);
}

// ---------- 날씨 부르기 ----------
export function callRain(st, ev) { st.sky = 'rain'; st.skyT = RAIN_TURNS; st.fires = {}; ev.push(snapshot(st)); }
// (x,y)에서 대상 쪽을 네 방향 중 하나로(가로·세로 가운데 먼 쪽, 같으면 가로)
export function dirTo(x, y, t) { const dx = t.x - x, dy = t.y - y; return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 0 : 2) : (dy >= 0 ? 1 : 3); }

// ---------- 경계 ----------
// u가 (fx,fy)에서 (x,y)로 들어올 때 먼저 치는 경계 유닛들(유닛 목록 순서)
export function watchersOn(st, u, fx, fy, x, y) {
  return st.units.filter((o) => !o.out && o !== u && o.uid !== u.uid && !friends(o.side, u.side) && o.fx && o.fx.watch > 0
    && canReach(o, o.x, o.y, x, y) && !canReach(o, o.x, o.y, fx, fy));
}
export const watchHurt = (st, u, x, y) => watchersOn(st, u, u.x, u.y, x, y).reduce((a, o) => a + damage(st, o, { ...u, x, y }, { mul: WATCH_MUL }), 0);
function strike(st, o, t, mul, tag, ev) {
  const n = damage(st, o, t, { mul }), h0 = t.hp;
  t.hp = Math.max(0, t.hp - n);
  ev.push({ k: 'hit', from: o.uid, to: t.uid, n, hp0: h0, hp1: t.hp, area: true, tag });
  if (!fleeCheck(st, t, ev) && t.hp === 0) { retreat(st, t, ev, o); earn(st, o, true, 0, ev); }
}
export function trigger(st, u, fx, fy, ev) {
  const used = new Set();
  for (const o of watchersOn(st, u, fx, fy, u.x, u.y)) {
    if (u.out) break;
    if (o.fx.watch > 1) o.fx.watch -= 1; else delete o.fx.watch;
    ev.push({ k: 'watch', uid: o.uid, n: o.fx.watch || 0 });
    used.add(o.uid); strike(st, o, u, WATCH_MUL, 'watch', ev);
  }
  return used;
}

// ---------- 밀치기·당기기 ----------
// 결과 미리 보기: { to, why: null(옮겨짐) | 'keg' | 'block' | 'hold' }. by는 (x,y)에 서 있다고 봄
export function pushInfo(st, by, t, x, y, pull) {
  const s = pull ? -1 : 1, dx = Math.sign(t.x - x) * s, dy = Math.sign(t.y - y) * s, to = [t.x + dx, t.y + dy];
  if (t.ai === 'hold') return { to, why: 'hold' };
  if (hasKeg(st, ...to)) return { to, why: raining(st) ? 'block' : 'keg' };
  const T = TERRAIN[tileAt(st, ...to)], o = st.units.find((v) => !v.out && v.uid !== by.uid && v.x === to[0] && v.y === to[1]);
  if (!T || !T[CLASSES[t.cls].walk] || o || (to[0] === x && to[1] === y)) return { to, why: 'block' };
  return { to, why: null };
}
export function doPush(st, by, t, pull, ev) {
  const r = pushInfo(st, by, t, by.x, by.y, pull);
  if (r.why === 'hold') { ev.push({ k: 'bump', uid: t.uid, n: 0, hold: true }); return; }
  if (r.why === 'keg') { explode(st, K(...r.to), by, ev); return; }
  if (r.why === 'block') { const n = Math.min(t.hp - 1, part(t, BUMP_HURT)); t.hp -= n; ev.push({ k: 'bump', uid: t.uid, n }); return; }
  const from = [t.x, t.y]; [t.x, t.y] = r.to;
  if (t.fx) delete t.fx.arrow;
  ev.push({ k: 'move', uid: t.uid, from, to: r.to, forced: true });
  const used = trigger(st, t, from[0], from[1], ev);              // 경계 → 살아 있으면 협공
  if (t.out) return;
  const at = (dx, dy) => { const o = unitAt(st, t.x + dx, t.y + dy); return o && !friends(o.side, t.side) ? o : null; };
  for (const [a, b] of [[at(-1, 0), at(1, 0)], [at(0, -1), at(0, 1)]]) {
    if (!a || !b) continue;
    const o = [a, b].filter((v) => !used.has(v.uid) && canReach(v, v.x, v.y, t.x, t.y)).sort((p, q) => statsOf(q).atk - statsOf(p).atk)[0];
    if (o) { strike(st, o, t, PINCER_MUL, 'pincer', ev); return; }
  }
}

// ---------- 진형 ----------
// 방진: (x,y)를 품은 2×2 네 칸이 모두 한편. 그때그때 판정이라 한 명만 밀려도 사라짐
export function inSquare(st, u, x = u.x, y = u.y) {
  const near = new Set();
  for (const o of st.units) if (!o.out && o.uid !== u.uid && friends(o.side, u.side) && Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1) near.add(K(o.x, o.y));
  if (near.size < 3) return false;
  return [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => near.has(K(x + a, y)) && near.has(K(x, y + b)) && near.has(K(x + a, y + b)));
}
// 봉시진: 앞 1명 + 뒤 양 대각선 2명(한편이면 됨). 차례를 시작하는 편(side)의 유닛만 받음, 겹쳐도 한 번
export function arrowUnits(st, side) {
  const live = new Map(st.units.filter((u) => !u.out).map((u) => [K(u.x, u.y), u])), out = new Set();
  for (const u of live.values()) for (const [fx, fy] of DIRS) {
    if (!friends(u.side, side)) continue;
    const a = live.get(K(u.x - fx + fy, u.y - fy + fx)), b = live.get(K(u.x - fx - fy, u.y - fy - fx));
    if (a && b && friends(a.side, side) && friends(b.side, side)) for (const o of [u, a, b]) if (o.side === side) out.add(o);
  }
  return [...out];
}

// ---------- 예상: 복사본에 실제 함수를 그대로 돌려 봄(화면·AI) ----------
export function simulate(st, uid, x, y, act) {
  const c = JSON.parse(JSON.stringify({ ...st, events: undefined })), u = byUid(c, uid), ev = [];
  if (!u) return null;
  if (st.events) c.events = st.events;
  if (x !== u.x || y !== u.y) { const m = moveUnit(c, uid, x, y); if (!m) return null; ev.push(...m); }
  const r = u.out || !act ? [] : act.type === 'attack' ? attack(c, uid, act.tid) : act.type === 'skill' ? useSkill(c, uid, act.skill, act.tid) : [];
  return { ev: ev.concat(r || []), st: c, dead: u.out };
}
// 옮기기·폭발·불까지 셈한 이득(상대가 잃은 체력 − 우리가 잃은 체력, 물리치면 ±1000)
export function simGain(st, u, x, y, act) {
  const r = simulate(st, u.uid, x, y, act); if (!r) return null;
  let v = 0;
  for (const o of st.units) {
    if (o.out) continue; const n = byUid(r.st, o.uid), s = friends(o.side, u.side) ? -1 : 1;
    v += s * (o.hp - n.hp); if (n.out && !n.left) v += s * 1000;
  }
  return v;
}
export { SKILLS };
