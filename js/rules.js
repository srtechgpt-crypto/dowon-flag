// 전투 규칙 — 순수 계산(화면·저장 없음). node로 시험한다.
import { CLASSES, OFFICERS, SOLDIERS, PROMO_BONUS, MAX_LV } from './data/units.js';
import { ITEMS } from './data/items.js';

// 지형: cost = 이동 비용(걷는 무리 foot / 말 horse, 0 = 못 들어감), mul = 받는 피해 배율, heal = 자기 차례 시작 회복(최대 HP 비율)
export const TERRAIN = {
  '.': { name: '평지', foot: 1, horse: 1, mul: 1.0, heal: 0 },
  f:   { name: '숲',   foot: 2, horse: 3, mul: 0.8, heal: 0 },
  m:   { name: '산',   foot: 3, horse: 0, mul: 0.7, heal: 0 },
  v:   { name: '마을', foot: 1, horse: 1, mul: 0.9, heal: 0.10 },
  c:   { name: '성',   foot: 1, horse: 1, mul: 0.7, heal: 0.15 },
  g:   { name: '성문', foot: 1, horse: 1, mul: 0.7, heal: 0.15 },
  w:   { name: '강',   foot: 0, horse: 0, mul: 1.0, heal: 0 },
  '#': { name: '성벽', foot: 0, horse: 0, mul: 1.0, heal: 0 },
  b:   { name: '다리', foot: 1, horse: 1, mul: 1.0, heal: 0 },
  r:   { name: '길',   foot: 1, horse: 1, mul: 1.0, heal: 0 },
};
export const SKILLS = {
  fire: { name: '화계', sp: 6, range: 3, kind: 'harm' },
  heal: { name: '회복', sp: 5, range: 2, kind: 'help' },
};
export const EASY_TAKEN = 0.7;   // 쉬움: 플레이어 편이 받는 피해
export const COUNTER = 0.7;
export const EXP_LV = 100;

const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
export const friends = (a, b) => (a === 'e') === (b === 'e');      // p·a는 한편, e는 적
export const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const tileAt = (st, x, y) => (y >= 0 && y < st.map.length && x >= 0 && x < st.map[0].length) ? st.map[y][x] : null;
export const unitAt = (st, x, y) => st.units.find((u) => !u.out && u.x === x && u.y === y) || null;
export const byUid = (st, uid) => st.units.find((u) => u.uid === uid) || null;

// 능력치(레벨·병과·전직·장비)
export function statsOf(u) {
  const p = proto(u);
  const c = CLASSES[u.cls];
  const k = Math.max(0, u.lv - 1);
  const promo = !CLASSES[p.cls].promo || u.cls === p.cls ? 0 : 1;   // 처음 병과와 다르면 전직한 것
  const eq = u.eq || {};
  const w = eq.weapon && ITEMS[eq.weapon], a = eq.armor && ITEMS[eq.armor];
  return {
    hp: p.base.hp + p.grow.hp * k + PROMO_BONUS.hp * promo,
    atk: p.base.atk + p.grow.atk * k + PROMO_BONUS.atk * promo + (w ? w.atk || 0 : 0),
    def: p.base.def + p.grow.def * k + PROMO_BONUS.def * promo + (a ? a.def || 0 : 0),
    int: p.base.int + p.grow.int * k + PROMO_BONUS.int * promo,
    sp: p.sp,
    move: c.move, range: c.range, type: c.type, walk: c.walk,
  };
}
export function affinity(at, dt) {
  const win = { cav: 'inf', inf: 'arc', arc: 'cav' };
  if (win[at] === dt) return 1.25;
  if (win[dt] === at) return 0.8;
  return 1.0;
}
// 피해(⑤ #2): max(1, 버림(max(1, 공 − 방×0.6) × 상성 × 지형 × 반격 × 쉬움))
export function damage(st, att, def, { counter = false, atX = def.x, atY = def.y } = {}) {
  const A = statsOf(att), D = statsOf(def);
  const t = TERRAIN[tileAt(st, atX, atY)] || TERRAIN['.'];
  let v = Math.max(1, A.atk - D.def * 0.6) * affinity(A.type, D.type) * t.mul;
  if (counter) v *= COUNTER;
  if (st.diff === 'easy' && def.side !== 'e') v *= EASY_TAKEN;
  return Math.max(1, Math.floor(v + 1e-9));
}
export function fireDamage(st, att, def) {
  const A = statsOf(att), D = statsOf(def);
  const t = TERRAIN[tileAt(st, def.x, def.y)] || TERRAIN['.'];
  let v = Math.max(1, A.int * 1.0 - D.int * 0.4) * t.mul;
  if (st.diff === 'easy' && def.side !== 'e') v *= EASY_TAKEN;
  return Math.max(1, Math.floor(v + 1e-9));
}
export const healAmount = (u) => Math.floor(statsOf(u).int * 0.8) + 10;

// 갈 수 있는 칸: Map("x,y" → 남은 이동력). 편이 같은 칸은 지나가기만, 적 칸은 못 지나감
export function moveRange(st, u) {
  const S = statsOf(u), out = new Map();
  const H = st.map.length, W = st.map[0].length;
  const best = new Map([[`${u.x},${u.y}`, S.move]]);
  const q = [[u.x, u.y, S.move]];
  while (q.length) {
    q.sort((a, b) => b[2] - a[2]);
    const [x, y, m] = q.shift();
    if (best.get(`${x},${y}`) > m) continue;
    const o = unitAt(st, x, y);
    if (!o || o === u) out.set(`${x},${y}`, m);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const cost = TERRAIN[st.map[ny][nx]][S.walk];
      if (!cost || cost > m) continue;
      const blk = unitAt(st, nx, ny);
      if (blk && !friends(blk.side, u.side)) continue;
      const nm = m - cost, key = `${nx},${ny}`;
      if ((best.get(key) ?? -1) >= nm) continue;
      best.set(key, nm); q.push([nx, ny, nm]);
    }
  }
  return out;
}
// (fx,fy)에서 칠 수 있는 상대
export function targetsFrom(st, u, fx, fy) {
  const [lo, hi] = statsOf(u).range;
  return st.units.filter((o) => !o.out && !friends(o.side, u.side) && (() => { const d = dist(fx, fy, o.x, o.y); return d >= lo && d <= hi; })());
}
export function canReach(u, fx, fy, tx, ty) {
  const [lo, hi] = statsOf(u).range; const d = dist(fx, fy, tx, ty); return d >= lo && d <= hi;
}
// 예상: 줄 피해, 받을 반격(맞은 쪽이 살아 있고 그 거리에서 칠 수 있을 때만)
export function forecast(st, att, def, fx = att.x, fy = att.y) {
  const moved = { ...att, x: fx, y: fy };
  const give = damage(st, moved, def);
  const left = Math.max(0, def.hp - give);
  let back = 0;
  if (left > 0 && canReach(def, def.x, def.y, fx, fy)) back = damage(st, def, moved, { counter: true, atX: fx, atY: fy });
  return { give, back, kills: left === 0, dies: left > 0 && back >= att.hp };
}

// ---------- 경험치(⑤ #10): 플레이어 편(p)만 ----------
function gainExp(st, u, base, target, killed, ev) {
  if (u.side !== 'p' || u.lv >= MAX_LV) return;
  let e = base > 0 ? Math.max(2, base + (target ? (target.lv - u.lv) * 3 : 0)) : 0;
  e += killed ? 30 : 0;
  if (e <= 0) return;
  u.exp += e;
  ev.push({ k: 'exp', uid: u.uid, n: e });
  while (u.exp >= EXP_LV && u.lv < MAX_LV) {
    const before = statsOf(u);
    u.exp -= EXP_LV; u.lv += 1;
    const after = statsOf(u);
    if (!u.out) u.hp = Math.min(after.hp, u.hp + (after.hp - before.hp));
    ev.push({ k: 'lvup', uid: u.uid, lv: u.lv });
  }
  if (u.lv >= MAX_LV) u.exp = 0;
}
function retreat(st, u, ev) {
  u.hp = 0; u.out = true;
  ev.push({ k: 'out', uid: u.uid });
}

// ---------- 행동 적용 (모두 st를 바꾸고 일어난 일 목록을 돌려줌) ----------
export function moveUnit(st, uid, x, y) {
  const u = byUid(st, uid);
  if (!u || u.out || u.done || u.moved) return null;
  const r = moveRange(st, u);
  if (!r.has(`${x},${y}`)) return null;
  const ev = [{ k: 'move', uid, from: [u.x, u.y], to: [x, y] }];
  u.x = x; u.y = y; u.moved = true;
  return ev;
}
export function attack(st, uid, tid) {
  const u = byUid(st, uid), t = byUid(st, tid);
  if (!u || !t || u.out || t.out || u.done || friends(u.side, t.side) || !canReach(u, u.x, u.y, t.x, t.y)) return null;
  const ev = [];
  const d = damage(st, u, t);
  t.hp = Math.max(0, t.hp - d);
  ev.push({ k: 'hit', from: uid, to: tid, n: d });
  if (t.hp === 0) retreat(st, t, ev);
  // 반격은 공격 전 능력치로(예상 카드와 같게, ⑦ #6) — 경험치·레벨업은 반격 뒤에
  if (!t.out && canReach(t, t.x, t.y, u.x, u.y)) {
    const c = damage(st, t, u, { counter: true, atX: u.x, atY: u.y });
    u.hp = Math.max(0, u.hp - c);
    ev.push({ k: 'hit', from: tid, to: uid, n: c, counter: true });
    if (u.hp === 0) retreat(st, u, ev);
    if (u.out) gainExp(st, t, 0, null, true, ev);   // 반격으로 물리치면 +30만(⑤ #10: 반격 자체는 행동 아님)
  }
  gainExp(st, u, 20, t, t.out, ev);
  u.done = true;
  return ev;
}
export function useSkill(st, uid, skill, tid) {
  const u = byUid(st, uid), t = byUid(st, tid), S = SKILLS[skill];
  if (!u || !t || !S || u.out || t.out || u.done) return null;
  if (!proto(u).skills.includes(skill) || u.sp < S.sp || dist(u.x, u.y, t.x, t.y) > S.range) return null;
  const ev = [];
  if (S.kind === 'harm') {
    if (friends(u.side, t.side) || tileAt(st, t.x, t.y) === 'w') return null;
    const d = fireDamage(st, u, t);
    u.sp -= S.sp;
    t.hp = Math.max(0, t.hp - d);
    ev.push({ k: 'fire', from: uid, to: tid, n: d });
    if (t.hp === 0) retreat(st, t, ev);
    gainExp(st, u, 24, t, t.out, ev);
  } else {
    if (!friends(u.side, t.side)) return null;
    const max = statsOf(t).hp, n = Math.min(max - t.hp, healAmount(u));
    u.sp -= S.sp;
    t.hp += n;
    ev.push({ k: 'heal', from: uid, to: tid, n });
    if (n > 0) gainExp(st, u, 24, null, false, ev);
  }
  u.done = true;
  return ev;
}
export function useTool(st, uid, item, tid) {
  const u = byUid(st, uid), t = byUid(st, tid), I = ITEMS[item];
  if (!u || !t || !I || I.kind !== 'tool' || u.out || t.out || u.done || u.side !== 'p') return null;
  if (!friends(u.side, t.side) || dist(u.x, u.y, t.x, t.y) > 1 || !(st.bag[item] > 0)) return null;
  const max = statsOf(t).hp, n = Math.min(max - t.hp, I.heal);
  st.bag[item] -= 1;
  t.hp += n;
  u.done = true;
  return [{ k: 'heal', from: uid, to: tid, n, item }];
}
export function wait(st, uid) {
  const u = byUid(st, uid);
  if (!u || u.out || u.done) return null;
  u.done = true;
  return [{ k: 'wait', uid }];
}

// ---------- 차례 ----------
// 편 차례 시작: 그 편의 행동 표시 지우고 마을·성 회복
export function startPhase(st, side) {
  st.phase = side;
  const ev = [];
  for (const u of st.units) {
    if (u.out || u.side !== side) continue;
    u.moved = false; u.done = false;
    const t = TERRAIN[st.map[u.y][u.x]];
    if (t.heal) {
      const max = statsOf(u).hp, n = Math.min(max - u.hp, Math.floor(max * t.heal));
      if (n > 0) { u.hp += n; ev.push({ k: 'regen', uid: u.uid, n }); }
    }
  }
  return ev;
}
// 승패: 유비 퇴각을 먼저 본다(⑤ #8). 'win' | 'lose' | null
export function judge(st, when = 'action') {
  const lord = st.units.find((u) => u.key === 'liubei');
  if (!lord || lord.out) return 'lose';
  const w = st.win;
  const foes = st.units.filter((u) => u.side === 'e' && !u.out);
  if (w.type === 'rout' && foes.length === 0) return 'win';
  if (w.type === 'boss' && w.bosses.every((b) => { const u = byUid(st, b); return !u || u.out; })) return 'win';
  if (w.type === 'escape' && lord.x === w.x && lord.y === w.y) return 'win';
  if (w.type === 'hold' && when === 'endTurn' && st.turn >= w.turns) return 'win';
  if (when === 'endTurn' && w.type !== 'hold' && st.limit && st.turn >= st.limit + (st.diff === 'easy' ? 5 : 0)) return 'lose';
  return null;
}
export const turnLimit = (st) => st.win.type === 'hold' ? st.win.turns : (st.limit ? st.limit + (st.diff === 'easy' ? 5 : 0) : 0);

// ---------- 전투 시작 상태 만들기 ----------
// battle: data/battles.js 한 개, roster: 저장의 장수들 {key:{lv,exp,cls,eq}}, picks: 출전 장수 key 목록
export function makeBattle(battle, roster, picks, diff, bag) {
  const st = {
    id: battle.id, ver: battle.ver, diff, turn: 1, phase: 'p', limit: battle.limit || 0,
    map: battle.map.slice(), win: JSON.parse(JSON.stringify(battle.win)),
    units: [], bag: { ...bag }, next: 1,
  };
  const add = (o) => {
    const p = proto(o);
    const u = { uid: o.uid || `u${st.next++}`, key: o.key, side: o.side, x: o.x, y: o.y, lv: o.lv || 1, exp: o.exp || 0,
      cls: o.cls || p.cls, eq: o.eq ? { ...o.eq } : {}, hp: 0, sp: 0, moved: false, done: false, out: false,
      ai: o.ai || 'charge', guard: o.guard || null, boss: !!o.boss };
    const S = statsOf(u); u.hp = S.hp; u.sp = S.sp;
    st.units.push(u);
    return u;
  };
  const spots = battle.start.slice();
  const want = picks.filter((k) => roster[k]);
  // 유비는 늘 첫 자리
  want.sort((a, b) => (a === 'liubei' ? -1 : b === 'liubei' ? 1 : 0));
  want.slice(0, spots.length).forEach((k, i) => {
    const r = roster[k];
    add({ uid: k, key: k, side: 'p', x: spots[i][0], y: spots[i][1], lv: r.lv, exp: r.exp, cls: r.cls, eq: r.eq });
  });
  for (const o of battle.units) add(o);
  startPhase(st, 'p');
  return st;
}
// 승리 뒤 저장할 장수 상태(레벨·경험치·병과·장비)
export function rosterAfter(st, roster) {
  const out = JSON.parse(JSON.stringify(roster));
  for (const u of st.units) {
    if (u.side !== 'p' || !out[u.key]) continue;
    out[u.key].lv = u.lv; out[u.key].exp = u.exp;
  }
  return out;
}
