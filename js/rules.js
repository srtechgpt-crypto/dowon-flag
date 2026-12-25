// 전투 규칙 — 순수 계산(화면·저장 없음). node로 시험한다.
import { CLASSES, OFFICERS, SOLDIERS, PROMO_BONUS, MAX_LV, classSkills } from './data/units.js';
import { ITEMS, POUCH_MAX, GROUP } from './data/items.js';
import { BATTLES } from './data/battles.js';
import { raining, initField, hasKeg, onFire, turnField, burnCells, callRain, dirTo, trigger, doPush, inSquare, arrowUnits, poolOf, skyInfo, snapshot, FIRE_HURT, CHAIN_MUL, SQUARE_MUL, ARROW_MUL, POISON_FIRE, SLOW, WATCH_N, payLater } from './field.js';

// 지형: cost = 이동 비용(걷는 무리 foot / 말 horse, 0 = 못 들어감), mul = 받는 피해 배율, heal = 자기 차례 시작 회복(최대 HP 비율)
export const TERRAIN = {
  '.': { name: '평지', foot: 1, horse: 1, cart: 1, mul: 1.0, heal: 0 },
  f:   { name: '숲',   foot: 2, horse: 3, cart: 0, mul: 0.8, heal: 0 },
  m:   { name: '산',   foot: 3, horse: 0, cart: 0, mul: 0.7, heal: 0 },
  v:   { name: '마을', foot: 1, horse: 1, cart: 1, mul: 0.9, heal: 0.10 },
  c:   { name: '성',   foot: 1, horse: 1, cart: 1, mul: 0.7, heal: 0.15 },
  g:   { name: '성문', foot: 1, horse: 1, cart: 1, mul: 0.7, heal: 0.15 },
  w:   { name: '강',   foot: 0, horse: 0, cart: 0, mul: 1.0, heal: 0 },
  '#': { name: '성벽', foot: 0, horse: 0, cart: 0, mul: 1.0, heal: 0 },
  b:   { name: '다리', foot: 1, horse: 1, cart: 1, mul: 1.0, heal: 0 },
  r:   { name: '길',   foot: 1, horse: 1, cart: 1, mul: 1.0, heal: 0 },
  S:   { name: '배',   foot: 1, horse: 2, cart: 0, mul: 1.0, heal: 0 },   // v1.5 적벽: 전차는 못 탐
  F:   { name: '불길', foot: 0, horse: 0, cart: 0, mul: 1.0, heal: 0 },   // v1.7 이릉: 사건으로 숲이 불길이 됨(못 들어감)
  P:   { name: '독 늪', foot: 2, horse: 3, cart: 0, mul: 1.0, heal: 0, hurt: 0.15 },   // v1.7 독룡동: 차례 시작에 체력 15% 잃음(쓰러지지 않음)
};
// 기술(v1.4). range: [최소, 최대] 거리, null = 병과 사거리. kind:
//  magic 지력 피해 · strike 공격력 피해(반격 없음) · heal 회복 · guard 받는 피해 ×0.5 · rally 공격 ×1.2 · confuse 다음 차례 쉼
//  area 1 = 대상과 그 곁 1칸(맨해튼, 같은 쪽만) · self = 자기 칸 중심 · noWater = 강 칸 대상 안 됨(불)
//  burn = 불(v1.5): 숲 칸 대상 ×1.3, 배 칸 대상이면 곁 배 칸 같은 편에게 ×0.5 번짐(한 번만)
export const SKILLS = {
  fire:    { name: '화계',   sp: 6,  range: [1, 3], kind: 'magic', mul: 1.0, noWater: true, burn: true, desc: '지력으로 불 공격(숲 ×1.3, 배는 번짐)' },
  heal:    { name: '회복',   sp: 5,  range: [0, 2], kind: 'heal', desc: '아군 체력 회복' },
  rally:   { name: '고무',   sp: 4,  range: [0, 0], kind: 'rally', self: true, area: 1, desc: '자기와 곁 아군 공격 ×1.2' },
  smite:   { name: '맹공',   sp: 5,  range: [1, 1], kind: 'strike', mul: 1.5, desc: '반격 없는 강한 공격 ×1.5' },
  guard:   { name: '철벽',   sp: 3,  range: [0, 0], kind: 'guard', self: true, area: 0, desc: '받는 피해 절반(다음 차례까지)' },
  thrust:  { name: '찌르기', sp: 4,  range: [1, 1], kind: 'strike', mul: 1.4, desc: '반격 없는 공격 ×1.4' },
  ward:    { name: '수호진', sp: 6,  range: [0, 0], kind: 'guard', self: true, area: 1, desc: '자기와 곁 아군 받는 피해 절반' },
  charge:  { name: '돌격',   sp: 3,  range: [1, 1], kind: 'strike', mul: 1.4, desc: '반격 없는 공격 ×1.4' },
  raid:    { name: '맹돌격', sp: 6,  range: [1, 1], kind: 'strike', mul: 1.8, desc: '반격 없는 공격 ×1.8' },
  break:   { name: '돌파',   sp: 3,  range: [1, 1], kind: 'strike', mul: 1.5, desc: '반격 없는 공격 ×1.5' },
  trample: { name: '짓밟기', sp: 5,  range: [1, 1], kind: 'strike', mul: 0.8, area: 1, desc: '대상과 곁 적 모두 ×0.8' },
  volley:  { name: '화살비', sp: 3,  range: null,   kind: 'strike', mul: 0.7, area: 1, desc: '대상과 곁 적 모두 ×0.7' },
  aim:     { name: '정조준', sp: 4,  range: null,   kind: 'strike', mul: 1.5, desc: '반격 없는 화살 ×1.5' },
  mend:    { name: '대회복', sp: 8,  range: [0, 2], kind: 'heal', area: 1, desc: '대상과 곁 아군 모두 회복' },
  blaze:   { name: '화공',   sp: 10, range: [1, 3], kind: 'magic', mul: 0.9, area: 1, noWater: true, burn: true, desc: '대상과 곁 적 모두 불 공격(숲 ×1.3, 배는 번짐)' },
  bolt:    { name: '낙뢰',   sp: 5,  range: [1, 3], kind: 'magic', mul: 1.2, shock: true, wet: true, desc: '비 올 때만. 벼락 ×1.2, 반격·걸음을 막고 웅덩이로 이어짐' },
  confuse: { name: '혼란',   sp: 7,  range: [1, 3], kind: 'confuse', desc: '적이 다음 차례 쉼(보스는 안 걸림)' },
  // v2.2 장수 고유 기술
  azure:   { name: '청룡참',   sp: 5, range: [1, 1], kind: 'strike', mul: 1.7, desc: '관우: 반격 없는 공격 ×1.7' },
  roar:    { name: '호통',     sp: 5, range: [0, 0], kind: 'confuse', self: true, area: 1, desc: '장비: 곁의 적이 모두 다음 차례 쉼' },
  lone:    { name: '단기돌파', sp: 4, range: [1, 1], kind: 'strike', mul: 1.6, desc: '조운: 반격 없는 공격 ×1.6' },
  hundred: { name: '백보천양', sp: 5, range: [2, 4], kind: 'strike', mul: 1.4, desc: '황충: 네 칸까지 닿는 화살 ×1.4' },
  western: { name: '서량돌격', sp: 5, range: [1, 1], kind: 'strike', mul: 1.7, desc: '마초: 반격 없는 공격 ×1.7' },
  storm:   { name: '천둥',   sp: 12, range: [1, 3], kind: 'magic', mul: 1.0, area: 1, shock: true, wet: true, desc: '비 올 때만. 대상과 곁 적 모두 벼락, 웅덩이로 이어짐' },
  // v2.8 자리·날씨 기술. quick = 쓴 뒤에도 그 자리에서 한 번 더 행동(차례마다 한 번), line = 같은 줄만, high = 산에서만, wet = 비 올 때만
  shove:   { name: '밀치기',   sp: 3, range: [1, 1], kind: 'strike', mul: 0.6, push: 1, desc: '×0.6으로 치고 한 칸 밀어냄' },
  pull:    { name: '당기기',   sp: 3, range: [2, 2], kind: 'strike', mul: 0.6, push: -1, line: true, desc: '두 칸 앞 적을 ×0.6으로 치고 끌어옴' },
  watch:   { name: '경계',     sp: 2, range: [0, 0], kind: 'watch', self: true, area: 0, desc: '사거리에 들어온 적을 먼저 침(두 번까지)' },
  rush:    { name: '속공',     sp: 3, range: [1, 1], kind: 'strike', mul: 0.6, quick: true, desc: '×0.6으로 치고 한 번 더 행동' },
  snap:    { name: '속사',     sp: 3, range: null,   kind: 'strike', mul: 0.6, quick: true, desc: '화살 ×0.6, 한 번 더 행동' },
  rock:    { name: '낙석',     sp: 2, range: [1, 2], kind: 'strike', mul: 1.3, high: true, desc: '산 위에서만. 돌을 굴려 ×1.3' },
  rain:    { name: '비 부르기', sp: 4, range: [0, 0], kind: 'rain', self: true, area: 0, quick: true, desc: '세 턴 동안 비, 한 번 더 행동' },
  wind:    { name: '바람 부르기', sp: 3, range: [1, 6], kind: 'wind', quick: true, desc: '고른 적 쪽으로 바람을 돌림, 한 번 더 행동' },
};
export const RULE_VER = 9;   // v2.8 날씨·불·경계·밀치기·진형
// 옛 8:   // v2.2 일기토(맞닿으면 이김)·설득·대기하는 적·난이도
// 옛 설명:     // 전투 규칙 버전(v1.7 불길·독 늪·등갑, v1.6 지도 바뀌는 사건·left 승리). 다르면 진행 중 전투는 출전 전으로(⑤ v1.4 #3)
export const BURN_FOREST = 1.3, BURN_SPREAD = 0.5;
export const RATTAN_PHYS = 0.5, RATTAN_FIRE = 2;   // v1.7 등갑(trait 'rattan'): 물리 피해 절반, 불 2배
export const EASY_TAKEN = 0.7;   // 쉬움: 플레이어 편이 받는 피해
export const COUNTER = 0.7;
export const EXP_LV = 100;

const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
export const isRattan = (u) => !!u && proto(u).trait === 'rattan';
// 쓸 수 있는 기술 = 장수 고유 기술 ∪ 갈래의 지금 단계까지 병과 기술
export const skillsOf = (u) => [...new Set([...(proto(u).skills || []), ...classSkills(u.cls)])];
// 전직 횟수 = 지금 단계 − 처음 병과 단계(⑤ v1.4 #1)
export const promoCount = (u) => Math.max(0, (CLASSES[u.cls] ? CLASSES[u.cls].tier : 1) - CLASSES[proto(u).cls].tier);
export const friends = (a, b) => (a === 'e') === (b === 'e');      // p·a는 한편, e는 적
export const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const tileAt = (st, x, y) => (y >= 0 && y < st.map.length && x >= 0 && x < st.map[0].length) ? st.map[y][x] : null;
export const unitAt = (st, x, y) => st.units.find((u) => !u.out && u.x === x && u.y === y) || null;
export const byUid = (st, uid) => st.units.find((u) => u.uid === uid) || null;
// 주인공(v1.5, ⑤ #2): 전투마다 정한 우리 편 장수 key(없으면 유비). 우리 편(p) 중에서만 찾는다
export const leadOf = (B) => (B && B.lead) || 'liubei';
export const leadKey = (st) => st.lead || 'liubei';
export const leadUnit = (st) => st.units.find((u) => u.side === 'p' && u.key === leadKey(st)) || null;
export const isLead = (st, u) => !!u && u.side === 'p' && u.key === leadKey(st);

// 능력치(레벨·병과·전직·장비)
// v2.2 적의 기세: 전투마다 정한 배수(쉬움은 낮춤). 적 유닛에만 u.pow로 적어 둠
export const EASY_POW = 0.8;
// 같은 전투에서 질 때마다 적의 기세가 8%씩 꺾임(5번까지) — 막혀서 못 나아가는 일이 없게
export const EASE_MAX = 5;
export const powOf = (B, diff, ease = 0) => Math.round(((B && B.pow) || 1) * (diff === 'easy' ? EASY_POW : 1) * (1 - 0.08 * (ease || 0)) * 100) / 100;
export function statsOf(u) {
  const p = proto(u);
  const c = CLASSES[u.cls];
  const k = Math.max(0, u.lv - 1);
  const promo = promoCount(u);
  // 병과 책략점: 장수(이름 있는 장수·의용병)는 모두, 이름 없는 병사는 도사만(균형 — 병사마다 반격 없는 기술을 쓰면 너무 셈, v1.4 봇 비교)
  const csp = SOLDIERS[u.key] && c.root !== 'sor' ? 0 : c.sp;
  const eq = u.eq || {}, m = u.pow || 1;
  const w = eq.weapon && ITEMS[eq.weapon], a = eq.armor && ITEMS[eq.armor], x = (eq.acc && ITEMS[eq.acc]) || {};
  return {
    hp: Math.floor((p.base.hp + Math.floor(p.grow.hp * k) + PROMO_BONUS.hp * promo + (x.hp || 0)) * m),
    atk: Math.floor((p.base.atk + Math.floor(p.grow.atk * k) + PROMO_BONUS.atk * promo + (w ? w.atk || 0 : 0)) * m),
    def: p.base.def + p.grow.def * k + PROMO_BONUS.def * promo + (a ? a.def || 0 : 0) + (x.def || 0),
    int: Math.floor((p.base.int + p.grow.int * k + PROMO_BONUS.int * promo + (x.int || 0)) * m),
    sp: p.sp + csp + (p.sp + csp ? x.sp || 0 : 0),   // 장수 + 병과 책략점(v1.4). 합이 0이면 병법서 책략점도 안 더함
    move: c.move + (x.move || 0), range: c.range, type: c.type, walk: c.walk,
  };
}
// 상성: 이기는 쌍(⑤ v1.4 #16). 기병>보병, 보병>궁병, 궁병>기병, 전차>보병, 궁병>전차
const WINS = new Set(['cav>inf', 'inf>arc', 'arc>cav', 'car>inf', 'arc>car']);
export function affinity(at, dt) {
  if (WINS.has(`${at}>${dt}`)) return 1.25;
  if (WINS.has(`${dt}>${at}`)) return 0.8;
  return 1.0;
}
// 상태 배율(⑤ v1.4 #7): 철벽(guard)은 모든 피해, 고무(atk)는 물리·기술·반격(마법 제외)
const fxOf = (u) => u.fx || {};
const finish = (v) => Math.max(1, Math.floor(v + 1e-9));     // 모든 배율 뒤 한 번만 버림, 최소 1(⑤ v1.4 #6)
// 피해(⑤ #2): max(1, 버림(max(1, 공 − 방×0.6) × 상성 × 지형 × 반격 × 쉬움))
export function damage(st, att, def, { counter = false, atX = def.x, atY = def.y, mul = 1 } = {}) {
  const A = statsOf(att), D = statsOf(def);
  const t = TERRAIN[tileAt(st, atX, atY)] || TERRAIN['.'];
  let v = Math.max(1, A.atk - D.def * 0.6) * affinity(A.type, D.type) * t.mul * mul;
  if (counter) v *= COUNTER;
  if (inSquare(st, def, atX, atY)) v *= SQUARE_MUL;                                            // v2.8 방진
  if (!counter && fxOf(att).arrow && st.phase === att.side) v *= ARROW_MUL;                    // v2.8 봉시진(자기 차례 공격만)
  if (isRattan(def)) v *= RATTAN_PHYS;        // v1.7: 공격·반격·타격 기술 모두(마지막 버림 전)
  if (st.diff === 'easy' && def.side !== 'e') v *= EASY_TAKEN;
  v *= (fxOf(att).atk || 1) * (fxOf(def).guard || 1);
  return finish(v);
}
// 마법(화계·낙뢰 등): 지력 − 상대 지력×0.4, 지형·쉬움·철벽 적용
export function fireDamage(st, att, def, mul = 1) {
  const A = statsOf(att), D = statsOf(def);
  const t = TERRAIN[tileAt(st, def.x, def.y)] || TERRAIN['.'];
  let v = Math.max(1, A.int * 1.0 - D.int * 0.4) * t.mul * mul;
  if (st.diff === 'easy' && def.side !== 'e') v *= EASY_TAKEN;
  v *= fxOf(def).guard || 1;
  return finish(v);
}
export const healAmount = (u) => Math.floor(statsOf(u).int * 0.8) + 10;

// 갈 수 있는 칸: Map("x,y" → 남은 이동력). 편이 같은 칸은 지나가기만, 적 칸은 못 지나감
export function moveRange(st, u) {
  const S = statsOf(u), out = new Map();
  const H = st.map.length, W = st.map[0].length;
  if (u.quick && st.phase === u.side) return new Map([[`${u.x},${u.y}`, 0]]);   // v2.8 빠른 기술 뒤에는 제자리
  const mv = u.fx && u.fx.slow ? Math.max(1, S.move - SLOW) : S.move;            // v2.8 감전
  const best = new Map([[`${u.x},${u.y}`, mv]]);
  const q = [[u.x, u.y, mv]];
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
      if (!cost || cost > m || hasKeg(st, nx, ny)) continue;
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
// 피해 뒤 체력이 flee% 이하면 떠남(처치 아님, 반격 없음) — 예상·AI·실제가 같은 기준(⑦ v1.5 #4)
export const fleesAt = (u, hpLeft) => !!u.flee && hpLeft * 100 <= statsOf(u).hp * u.flee;
export function forecast(st, att, def, fx = att.x, fy = att.y) {
  const moved = { ...att, x: fx, y: fy };
  const give = damage(st, moved, def);
  const left = Math.max(0, def.hp - give), flees = fleesAt(def, left);
  let back = 0;
  if (left > 0 && !flees && !fxOf(def).shock && canReach(def, def.x, def.y, fx, fy)) back = damage(st, def, moved, { counter: true, atX: fx, atY: fy });
  return { give, back, kills: left === 0 && !flees, flees, dies: left > 0 && back >= att.hp };
}

// ---------- 경험치(⑤ #10): 플레이어 편(p)만 ----------
// kills: 기술로 물리친 수(처치마다 +30), flat: 레벨 차 없이 base 그대로(강화·혼란)
export function gainExp(st, u, base, target, killed, ev, kills = 0, flat = false) {
  if (u.side !== 'p' || u.lv >= MAX_LV) return;
  let e = base > 0 ? (flat ? base : Math.max(2, base + (target ? (target.lv - u.lv) * 3 : 0))) : 0;
  e += (killed ? 30 : 0) + kills * 30;
  const acc = u.eq && u.eq.acc && ITEMS[u.eq.acc];
  if (acc && acc.exp) e = Math.floor(e * acc.exp);   // 옥 장식 ×1.2 버림(⑤ #13)
  if (e <= 0) return;
  u.exp += e;
  ev.push({ k: 'exp', uid: u.uid, n: e });
  while (u.exp >= EXP_LV && u.lv < MAX_LV) {
    const before = statsOf(u);
    u.exp -= EXP_LV; u.lv += 1;
    const after = statsOf(u);
    if (!u.out) u.hp = Math.min(after.hp, u.hp + (after.hp - before.hp));
    // v1.9: 오른 능력치를 화면에 보여 줌
    ev.push({ k: 'lvup', uid: u.uid, lv: u.lv, d: { hp: after.hp - before.hp, atk: after.atk - before.atk, def: after.def - before.def, int: after.int - before.int } });
  }
  if (u.lv >= MAX_LV) u.exp = 0;
}
// 퇴각 + 의뢰 집계(⑤ #12): 처치 = 우리 편(p)이 물리친 적(반격·불 포함, 동맹 제외), 퇴각 = 우리 편만
// 떠나기(v1.5, ⑤ #8·#9): 싸움터를 떠남 — 처치·퇴각 집계 없음, left로 퇴각과 구별
export function leaveUnit(st, u, ev) {
  if (u.out) return;
  u.hp = 0; u.out = true; u.left = true;
  ev.push({ k: 'leave', uid: u.uid });
}
// 체력이 flee% 이하가 되면(한 방에 0이 될 피해여도) 떠남. 떠났으면 true
export function fleeCheck(st, u, ev) {
  if (u.out || !fleesAt(u, u.hp)) return false;
  leaveUnit(st, u, ev);
  return true;
}
export function retreat(st, u, ev, by) {
  u.hp = 0; u.out = true;
  ev.push({ k: 'out', uid: u.uid });
  const t = tallyOf(st);
  if (u.side === 'e' && by && by.side === 'p') {
    // v1.9(⑤ v1.9 #16): 이름 있는 적 장수를 우리 편이 물리치면 돈(레벨×20) — 이기면 받음. 공격·반격·기술·일기토 모두 여기 한 곳
    if (OFFICERS[u.key]) { if (!st.loot) st.loot = { gold: 0, items: {} }; st.loot.gold += u.lv * 20; ev.push({ k: 'gold', uid: u.uid, n: u.lv * 20 }); }
    t.kills[u.key] = (t.kills[u.key] || 0) + 1;
    const g = '@' + GROUP[u.cls]; t.kills[g] = (t.kills[g] || 0) + 1;   // 병과 무리별(기병 의뢰 등)
  }
  if (u.side === 'p') t.downs += 1;
}
export function tallyOf(st) {
  if (!st.tally) st.tally = { kills: {}, downs: 0, villages: [] };
  return st.tally;
}

// ---------- 행동 적용 (모두 st를 바꾸고 일어난 일 목록을 돌려줌) ----------
export function moveUnit(st, uid, x, y) {
  const u = byUid(st, uid);
  if (!u || u.out || u.done || u.moved) return null;
  const r = moveRange(st, u);
  if (!r.has(`${x},${y}`)) return null;
  const ev = [{ k: 'move', uid, from: [u.x, u.y], to: [x, y] }];
  u.x = x; u.y = y; u.moved = true;
  trigger(st, u, ev[0].from[0], ev[0].from[1], ev);   // v2.8 경계 중인 상대의 사거리에 들어섬
  return ev;
}
export function attack(st, uid, tid) {
  const u = byUid(st, uid), t = byUid(st, tid);
  if (!u || !t || u.out || t.out || u.done || friends(u.side, t.side) || !canReach(u, u.x, u.y, t.x, t.y)) return null;
  const ev = [];
  const d = damage(st, u, t), t0 = t.hp;
  t.hp = Math.max(0, t.hp - d);
  ev.push({ k: 'hit', from: uid, to: tid, n: d, hp0: t0, hp1: t.hp });
  if (!fleeCheck(st, t, ev) && t.hp === 0) retreat(st, t, ev, u);
  // 반격은 공격 전 능력치로(예상 카드와 같게, ⑦ #6) — 경험치·레벨업은 반격 뒤에
  if (!t.out && !fxOf(t).shock && canReach(t, t.x, t.y, u.x, u.y)) {
    const c = damage(st, t, u, { counter: true, atX: u.x, atY: u.y }), u0 = u.hp;
    u.hp = Math.max(0, u.hp - c);
    ev.push({ k: 'hit', from: tid, to: uid, n: c, counter: true, hp0: u0, hp1: u.hp });
    if (!fleeCheck(st, u, ev) && u.hp === 0) retreat(st, u, ev, t);
    if (u.out && !u.left) gainExp(st, t, 0, null, true, ev);   // 반격으로 물리치면 +30만(⑤ #10: 반격 자체는 행동 아님)
  }
  gainExp(st, u, 20, t, t.out && !t.left, ev);   // 떠난 적은 처치 아님(⑤ #9)
  u.done = true;
  return ev;
}
// ---------- 일기토·설득(v2.2, 영걸전 방식) ----------
// 정해진 두 사람이 상하좌우로 맞닿으면 할 수 있다. 일기토는 늘 이기고(적장 퇴각), 설득하면 적장이 싸움터를 떠나 이긴 뒤 동료가 된다.
// 둘 다 우리 장수 레벨 +1(bonusLv로 셈 — 쉬움에서 지면 되돌림, ⑤ v2.2 #3). 훈련장: 일기토는 보통 공격만큼의 경험치, 설득 없음(#4)
const battleOf = (st) => BATTLES.find((b) => b.id === st.id) || {};
export const duelPairs = (st) => battleOf(st).duels || [];
export const persuadePairs = (st) => battleOf(st).persuade || [];
export const duelKey = (a, b) => `${a}>${b}`;
const ready = (st, d) => st.turn >= (d.from || 1);     // 정한 턴부터
const canMeet = (st, u) => !!u && !u.out && !u.done && u.side === 'p' && st.phase === 'p';
const touch = (st, uid, x, y) => { const t = byUid(st, uid); return t && !t.out && t.side === 'e' && dist(x, y, t.x, t.y) === 1 ? t : null; };
// (x,y)에 선 u가 일기토를 벌일 수 있는 적
export function duelTargets(st, u, x, y) {
  if (!canMeet(st, u)) return [];
  if (x === undefined) x = u.x; if (y === undefined) y = u.y;
  const done = st.duelsDone || [];
  return duelPairs(st).filter((d) => d.a === u.key && ready(st, d) && !done.includes(duelKey(d.a, d.b))).map((d) => touch(st, d.b, x, y)).filter(Boolean);
}
// (x,y)에 선 u가 설득할 수 있는 적
export function persuadeTargets(st, u, x, y) {
  if (!canMeet(st, u) || st.train !== undefined) return [];
  if (x === undefined) x = u.x; if (y === undefined) y = u.y;
  return persuadePairs(st).filter((d) => (d.a === 'any' || d.a === u.key) && ready(st, d)).map((d) => touch(st, d.b, x, y)).filter(Boolean);
}
function bonusLevel(st, u, ev) {
  if (u.lv >= MAX_LV) return;
  const before = statsOf(u); u.lv += 1; const after = statsOf(u);
  u.bonusLv = (u.bonusLv || 0) + 1;
  if (u.lv >= MAX_LV) u.exp = 0;
  u.hp = Math.min(after.hp, u.hp + (after.hp - before.hp));
  ev.push({ k: 'lvup', uid: u.uid, lv: u.lv, d: { hp: after.hp - before.hp, atk: after.atk - before.atk, def: after.def - before.def, int: after.int - before.int } });
}
export function duel(st, uid, tid) {
  const u = byUid(st, uid), t = byUid(st, tid);
  if (!u || !t || !duelTargets(st, u).some((o) => o.uid === tid)) return null;
  const ev = [{ k: 'duel', from: uid, to: tid }];
  st.duelsDone = [...(st.duelsDone || []), duelKey(u.key, tid)];
  if (t.flee) leaveUnit(st, t, ev); else retreat(st, t, ev, u);
  if (st.train !== undefined) gainExp(st, u, 20, t, !t.left, ev); else bonusLevel(st, u, ev);
  u.done = true;
  return ev;
}
export function persuade(st, uid, tid) {
  const u = byUid(st, uid), t = byUid(st, tid);
  if (!u || !t || !persuadeTargets(st, u).some((o) => o.uid === tid)) return null;
  t.hp = 0; t.out = true; t.left = true; t.joined = true;
  const ev = [{ k: 'persuade', from: uid, to: tid }];
  bonusLevel(st, u, ev);
  u.done = true;
  return ev;
}
// ---------- 기술(v1.4, ⑤ v1.4 #8·#9·#12) — 화면·AI·useSkill이 같은 규칙을 씀 ----------
export const skillRange = (u, s) => SKILLS[s].range || statsOf(u).range;
const hurt = (o) => o.hp < statsOf(o).hp;
const water = (st, o) => tileAt(st, o.x, o.y) === 'w';
// (x,y)에 선 u가 그 기술로 고를 수 있는 중심 대상
export function skillTargets(st, u, x, y, s) {
  const S = SKILLS[s];
  if (!S || !skillsOf(u).includes(s) || u.sp < S.sp) return [];
  const me = { ...u, x, y };
  if ((S.quick && u.quick) || (S.burn && raining(st)) || (S.wet && !raining(st)) || (S.high && tileAt(st, x, y) !== 'm')) return [];   // v2.8
  if (S.kind === 'watch') return u.fx && u.fx.watch ? [] : [me];
  if (S.kind === 'rain') return raining(st) || skyInfo(st.id).noRain ? [] : [me];
  if (S.self) return S.kind === 'confuse' && !skillHits(st, u, s, me, x, y).length ? [] : [me];
  const [lo, hi] = skillRange(u, s);
  const pos = (o) => o.uid === u.uid ? me : o;
  return st.units.filter((o0) => {
    const o = pos(o0);
    if (o.out) return false;
    const d = dist(x, y, o.x, o.y);
    if (d < lo || d > hi) return false;
    if (S.line && o.x !== x && o.y !== y) return false;
    if (S.kind === 'wind') return !friends(o.side, u.side) && dirTo(x, y, o) !== (st.wind || 0);
    if (S.kind === 'heal') return friends(o.side, u.side) && (S.area ? skillHits(st, u, s, o, x, y).some(hurt) : hurt(o));
    if (friends(o.side, u.side)) return false;
    if (S.kind === 'confuse') return !o.boss && !(o.fx && o.fx.confuse);
    return !(S.noWater && water(st, o));
  }).map(pos);
}
// 중심 대상 t에 쓰면 영향 받는 유닛들(중심 포함, 같은 쪽만, 맨해튼 area)
export function skillHits(st, u, s, t, x = u.x, y = u.y) {
  const S = SKILLS[s], r = S.area || 0;
  if (S.kind === 'rain' || S.kind === 'wind') return [];
  if (S.kind === 'watch') return [{ ...u, x, y }];
  const help = S.kind === 'heal' || S.kind === 'guard' || S.kind === 'rally';
  const pos = (o) => o.uid === u.uid ? { ...o, x, y } : o;
  return st.units.map(pos).filter((o) => !o.out && dist(o.x, o.y, t.x, t.y) <= r
    && (help ? friends(o.side, u.side) : !friends(o.side, u.side))
    && !(S.noWater && water(st, o)) && !(S.kind === 'confuse' && (o.boss || (o.fx && o.fx.confuse))));
}
// 행동 전 능력치로 대상마다 숫자 계산(⑤ v1.4 #8): [{uid, n, kill}]
// 불 번짐(v1.5, ⑤ #5·#6): 직접 대상이 배 칸이면, 그 곁 1칸 배 칸에 선 같은 쪽(직접 대상 제외) 유닛마다 한 번
// 번짐 피해 = fireDamage(시전자, 번짐 대상, 기술 배율 × 0.5) — 번짐 대상 자신의 지력·지형·쉬움·철벽, 마지막에 한 번 버림
export function burnSpread(st, u, s, hits, x = u.x, y = u.y) {
  const S = SKILLS[s];
  if (!S || !S.burn) return [];
  const ship = (o) => tileAt(st, o.x, o.y) === 'S';
  const lit = hits.filter(ship), done = new Set(hits.map((o) => o.uid));
  const pos = (o) => o.uid === u.uid ? { ...o, x, y } : o;
  return st.units.map(pos).filter((o) => !o.out && !done.has(o.uid) && !friends(o.side, u.side) && ship(o)
    && lit.some((h) => dist(h.x, h.y, o.x, o.y) === 1));
}
// 불 배율(⑤ v1.7 #18): 숲 ×1.3 × 등갑 ×2 — 직접·번짐 모두
export const burnMul = (st, S, o) => !S.burn ? 1 : (tileAt(st, o.x, o.y) === 'f' ? BURN_FOREST : 1) * (isRattan(o) ? RATTAN_FIRE : 1) * (tileAt(st, o.x, o.y) === 'P' ? POISON_FIRE : 1);
// v2.8 이어지는 피해: 배 번짐 + 독 늪 폭발(곁 1칸) + 웅덩이 감전(같은 웅덩이의 다른 적) — 직접 맞은 유닛은 빼고 한 사람 한 번
export function chainHits(st, u, s, hits, x = u.x, y = u.y) {
  const S = SKILLS[s], out = burnSpread(st, u, s, hits, x, y), seen = new Set([...hits, ...out].map((o) => o.uid));
  const foes = st.units.filter((o) => !o.out && !friends(o.side, u.side));
  const add = (ok) => { for (const o of foes) if (!seen.has(o.uid) && ok(o)) { seen.add(o.uid); out.push(o); } };
  if (S.burn) { const p = hits.filter((h) => tileAt(st, h.x, h.y) === 'P'); if (p.length) add((o) => p.some((h) => dist(h.x, h.y, o.x, o.y) === 1)); }
  if (S.shock) for (const h of hits) { const pool = poolOf(st, h.x, h.y); if (pool.size) add((o) => pool.has(`${o.x},${o.y}`)); }
  return out;
}
// 행동 전 능력치로 대상마다 숫자 계산(⑤ v1.4 #8): [{uid, n, kill, spread?}] — 화면·AI·useSkill이 같은 결과를 씀
export function skillPreview(st, u, s, t, x = u.x, y = u.y) {
  const S = SKILLS[s], me = { ...u, x, y };
  const hits = skillHits(st, u, s, t, x, y);
  const out = hits.map((o) => {
    let n = 0;
    if (S.kind === 'magic') n = fireDamage(st, me, o, S.mul * burnMul(st, S, o));
    else if (S.kind === 'strike') n = damage(st, me, o, { mul: S.mul, atX: o.x, atY: o.y });
    else if (S.kind === 'heal') n = Math.min(statsOf(o).hp - o.hp, healAmount(me));
    const harm = S.kind === 'magic' || S.kind === 'strike', fl = harm && fleesAt(o, Math.max(0, o.hp - n));
    return { uid: o.uid, n, kill: harm && n >= o.hp && !fl, ...(fl ? { flee: true } : {}) };
  });
  for (const o of S.burn || S.shock ? chainHits(st, u, s, hits, x, y) : []) {
    const n = fireDamage(st, me, o, S.mul * (S.shock ? CHAIN_MUL : BURN_SPREAD) * burnMul(st, S, o)), fl = fleesAt(o, Math.max(0, o.hp - n));
    out.push({ uid: o.uid, n, kill: n >= o.hp && !fl, spread: true, ...(fl ? { flee: true } : {}) });
  }
  return out;
}
export function useSkill(st, uid, skill, tid) {
  const u = byUid(st, uid), t = byUid(st, tid), S = SKILLS[skill];
  if (!u || !t || !S || u.out || t.out || u.done) return null;
  const cand = skillTargets(st, u, u.x, u.y, skill);
  if (!cand.some((o) => o.uid === tid)) return null;
  const res = skillPreview(st, u, skill, t);
  u.sp -= S.sp;
  const ev = [{ k: 'skill', from: uid, to: tid, skill }];
  if (S.quick) { u.quick = true; u.moved = true; }             // v2.8 쓴 뒤 이동은 못 하고 행동은 한 번 더
  if (S.kind === 'rain' || S.kind === 'wind') {
    if (S.kind === 'rain') callRain(st, ev); else { st.wind = dirTo(u.x, u.y, t); ev.push(snapshot(st)); }
    gainExp(st, u, 8, null, false, ev, 0, true);
    return ev;
  }
  const cells = res.filter((r) => !r.spread).map((r) => { const o = byUid(st, r.uid); return [o.x, o.y]; });
  const harm = S.kind === 'magic' || S.kind === 'strike';
  if (harm) {
    for (const r of res) {                      // 모두 맞힌 뒤 퇴각(같은 계산 기준)
      const o = byUid(st, r.uid), h0 = o.hp;
      o.hp = Math.max(0, o.hp - r.n);
      ev.push({ k: S.kind === 'magic' ? 'fire' : 'hit', from: uid, to: o.uid, n: r.n, hp0: h0, hp1: o.hp, sk: true, area: !!S.area || !!r.spread, spread: !!r.spread });
    }
    let kills = 0;
    for (const r of res) { const o = byUid(st, r.uid); if (!fleeCheck(st, o, ev) && o.hp === 0 && !o.out) { retreat(st, o, ev, u); kills++; } }
    // v2.8 순서: 맞히기 → 퇴각 → 감전 표시 → 불붙기·폭발 → 밀치기(경계 → 협공) → 경험치
    if (S.shock) for (const r of res) { const o = byUid(st, r.uid); if (!o.out) { o.fx = { ...(o.fx || {}), shock: true }; delete o.fx.watch; ev.push({ k: 'fx', uid: o.uid, fx: 'shock' }); } }
    ev.later = [];
    if (S.burn) burnCells(st, cells, u, ev);
    if (S.push && !t.out) doPush(st, u, t, S.push < 0, ev);
    payLater(st, ev);
    if (!u.out) gainExp(st, u, 24, t, false, ev, kills);
  } else if (S.kind === 'heal') {
    let total = 0;
    for (const r of res) { if (r.n <= 0) continue; const o = byUid(st, r.uid); o.hp += r.n; total += r.n; ev.push({ k: 'heal', from: uid, to: o.uid, n: r.n }); }
    if (total > 0) gainExp(st, u, 24, null, false, ev);
  } else {
    const key = S.kind === 'guard' ? 'guard' : S.kind === 'rally' ? 'atk' : S.kind === 'watch' ? 'watch' : 'confuse';
    const val = key === 'guard' ? 0.5 : key === 'atk' ? 1.2 : key === 'watch' ? WATCH_N : true;
    for (const o0 of skillHits(st, u, skill, t)) {
      const o = byUid(st, o0.uid);
      o.fx = { ...(o.fx || {}), [key]: val };
      if (key === 'confuse') delete o.fx.watch;
      ev.push({ k: 'fx', uid: o.uid, fx: key });
    }
    gainExp(st, u, 16, null, false, ev, 0, true);
  }
  if (!S.quick) u.done = true;
  return ev;
}
// 도구: 그 장수의 소지품(u.items)에서만 꺼냄(v1.1). 체력 약 = heal, 콩떡 = spHeal(책략점)
export const toolNeed = (I, t) => I.heal ? statsOf(t).hp - t.hp : I.spHeal ? statsOf(t).sp - t.sp : 0;
export function useTool(st, uid, item, tid) {
  const u = byUid(st, uid), t = byUid(st, tid), I = ITEMS[item];
  if (!u || !t || !I || I.kind !== 'tool' || u.out || t.out || u.done || u.side !== 'p') return null;
  const i = (u.items || []).indexOf(item);
  if (!friends(u.side, t.side) || dist(u.x, u.y, t.x, t.y) > 1 || i < 0 || toolNeed(I, t) <= 0) return null;
  const n = Math.min(toolNeed(I, t), I.heal || I.spHeal);
  u.items.splice(i, 1);
  if (I.heal) t.hp += n; else t.sp += n;
  u.done = true;
  return [{ k: I.heal ? 'heal' : 'sp', from: uid, to: tid, n, item }];
}
export function wait(st, uid) {
  const u = byUid(st, uid);
  if (!u || u.done) return null;
  if (u.out) return [];                       // v2.8 움직이다 경계에 쓰러짐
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
    u.moved = false; u.done = false; delete u.quick;
    // 상태는 그 유닛 자신의 편 차례 시작에 지움(⑤ v1.4 #4). 혼란이면 이번 차례 쉼(#5)
    if (u.fx && Object.keys(u.fx).length) {
      if (u.fx.confuse) { u.moved = true; u.done = true; ev.push({ k: 'confused', uid: u.uid }); }
      u.fx = u.fx.shock ? { slow: true } : {};                // v2.8 감전: 반격 못 함은 여기까지, 이번 차례는 걸음 −2
    }
    const t = TERRAIN[st.map[u.y][u.x]];
    if (t.heal) {
      const max = statsOf(u).hp, n = Math.min(max - u.hp, Math.floor(max * t.heal));
      if (n > 0) { u.hp += n; ev.push({ k: 'regen', uid: u.uid, n }); }
    }
    // v1.7 독 늪(⑤ v1.7 #16): n = min(hp−1, max(1, 버림(최대×0.15))) — 쓰러지지 않음, 0이면 사건 없음
    if (t.hurt) {
      const n = Math.min(u.hp - 1, Math.max(1, Math.floor(statsOf(u).hp * t.hurt)));
      if (n > 0) { u.hp -= n; ev.push({ k: 'poison', uid: u.uid, n }); }
    }
    if (onFire(st, u.x, u.y)) {                 // v2.8 불붙은 숲
      const n = Math.min(u.hp - 1, Math.max(1, Math.floor(statsOf(u).hp * FIRE_HURT)));
      if (n > 0) { u.hp -= n; ev.push({ k: 'poison', uid: u.uid, n, fire: true }); }
    }
  }
  const V = arrowUnits(st, side);
  for (const u of V) u.fx = { ...(u.fx || {}), arrow: true };
  if (V.length) ev.push({ k: 'arrow', uids: V.map((u) => u.uid) });
  return ev;
}
// 승패: 유비 퇴각을 먼저 본다(⑤ #8). 'win' | 'lose' | null
// 승리 조건 하나: rout · boss(등장 전 보스는 아직 못 이김, ⑤ #8) · escape · hold · any(여럿 중 하나, ⑤ #9)
function winBy(st, w, when, lord) {   // lord = 그 전투의 주인공(leadUnit)
  if (w.type === 'rout') return !st.units.some((u) => u.side === 'e' && !u.out);
  if (w.type === 'boss') return w.bosses.every((b) => { const u = byUid(st, b); return !!u && u.out; });
  if (w.type === 'escape') return lord.x === w.x && lord.y === w.y;
  if (w.type === 'hold') return when === 'endTurn' && st.turn >= w.turns;
  if (w.type === 'any') return w.list.some((x) => winBy(st, x, when, lord));
  if (w.type === 'left') return w.uids.every((id) => { const u = byUid(st, id); return !!u && !!u.left; });   // v1.6: 그 유닛들이 떠나면(처치는 아님)
  return false;
}
const holdTurns = (w) => w.type === 'hold' ? w.turns : w.type === 'any' ? Math.max(0, ...w.list.map(holdTurns)) : 0;
export function judge(st, when = 'action') {
  const lord = leadUnit(st);
  if (!lord || lord.out) return 'lose';
  if (winBy(st, st.win, when, lord)) return 'win';
  if (when === 'endTurn' && !holdTurns(st.win) && st.limit && st.turn >= st.limit + (st.diff === 'easy' ? 5 : 0)) return 'lose';
  return null;
}
export const turnLimit = (st) => holdTurns(st.win) || (st.limit ? st.limit + (st.diff === 'easy' ? 5 : 0) : 0);

// ---------- 전투 시작 상태 만들기 ----------
// battle: data/battles.js 한 개, roster: 저장의 장수들 {key:{lv,exp,cls,eq}}, picks: 출전 장수 key 목록
// 주인공은 늘 첫 자리, party가 있으면 party만(⑤ #2·#3). noWalk 병과는 못 나감(#4). 자리를 못 찾으면 null(출전 거절)
// ⑦ v1.5 #6: 정해진 출전(party)은 전원이 있고 나갈 수 있어야 함(하나라도 빠지면 []), 주인공도 noWalk 검사
const banWalk = (battle, r) => !!(battle.noWalk && CLASSES[r.cls] && battle.noWalk.includes(CLASSES[r.cls].walk));
export function deployList(battle, roster, picks) {
  const lead = leadOf(battle);
  if (!roster[lead] || banWalk(battle, roster[lead])) return [];
  if (battle.party) {
    const need = [...new Set([lead, ...battle.party])];
    if (need.some((k) => !roster[k] || !OFFICERS[k] || banWalk(battle, roster[k])) || need.length > battle.start.length) return [];
    return [lead, ...need.filter((k) => k !== lead)];
  }
  const must = (battle.must || []).filter((k) => roster[k]);      // v2.4 있으면 꼭 나가는 장수(낙봉파 방통)
  const want = [...new Set([...must, ...picks])].filter((k) => roster[k] && OFFICERS[k] && k !== lead && !banWalk(battle, roster[k]));
  return [lead, ...want].slice(0, battle.start.length);
}
// v2.1 opt: { train: 전투 번호(훈련장), lvMin: 훈련 적 레벨 하한, lvAdd: 2회차 적 레벨 + }
export function makeBattle(battle, roster, picks, diff, bag, opt = {}) {
  const lead = leadOf(battle);
  const st = {
    id: battle.id, ver: battle.ver, rv: RULE_VER, lead, diff, turn: 1, phase: 'p', limit: battle.limit || 0,
    map: battle.map.slice(), win: JSON.parse(JSON.stringify(battle.win)),
    units: [], bag: { ...bag }, next: 1,
    fired: [], tally: { kills: {}, downs: 0, villages: [] }, loot: { gold: 0, items: {} },
  };
  if (opt.train !== undefined) st.train = opt.train;
  if (opt.lvMin) st.lvMin = opt.lvMin;
  if (opt.lvAdd) st.lvAdd = opt.lvAdd;
  if (opt.ease) st.ease = opt.ease;
  initField(st);                              // v2.8 날씨·바람·화약통
  const add = (o) => addUnit(st, o);
  const spots = battle.start.slice();
  const want = deployList(battle, roster, picks);
  if (!want.length) return null;
  let fail = false;
  want.forEach((k, i) => {
    const r = roster[k];
    const o = { uid: k, key: k, side: 'p', x: spots[i][0], y: spots[i][1], lv: r.lv, exp: r.exp, cls: r.cls, eq: r.eq, items: r.items || [] };
    // 그 자리에 설 수 없으면(전차가 숲 등) 적 시작 칸을 피해 가장 가까운 빈 칸(⑤ v1.4 #13)
    if (!TERRAIN[st.map[o.y][o.x]][CLASSES[o.cls].walk] || unitAt(st, o.x, o.y)) {
      const at = spawnSpot(st, { ...o, avoid: battle.units });
      if (at) { o.x = at.x; o.y = at.y; } else fail = true;
    }
    add(o);
  });
  if (fail) return null;
  // v2.2: 이미 우리 편이 된 사람은 적으로 나오지 않음(승리 조건에 걸린 keep은 그대로)
  const mine = new Set((battle.persuade || []).filter((d) => !d.keep).map((d) => d.b));
  for (const o of battle.units) if (!(mine.has(o.uid) && roster[o.key])) add(o);
  startPhase(st, 'p');
  return st;
}
export function addUnit(st, o) {
  const p = proto(o);
  const u = { uid: o.uid || `u${st.next++}`, key: o.key, side: o.side, x: o.x, y: o.y, lv: o.lv || 1, exp: o.exp || 0,
    cls: o.cls || p.cls, eq: o.eq ? { ...o.eq } : {}, fx: {}, hp: 0, sp: 0, moved: false, done: false, out: false,
    ai: o.ai || 'charge', guard: o.guard || null, boss: !!o.boss };
  if (o.wake) u.wake = o.wake;          // v2.2 대기하는 적(ai 'wait')이 스스로 깨어나는 턴
  if (o.flee) u.flee = o.flee;          // v1.5: 체력 flee% 이하면 떠남(황충)
  if (o.side === 'p') u.items = (o.items || []).slice(0, POUCH_MAX);
  else if (st.lvAdd || st.lvMin) u.lv = Math.min(MAX_LV, Math.max(u.lv + (st.lvAdd || 0), st.lvMin || 0));   // v2.1: 적·동맹만(처음 유닛·증원 모두)
  if (o.side === 'e' && battleOf(st).id) { const pow = powOf(battleOf(st), st.diff, st.ease); if (pow !== 1) u.pow = pow; }
  const S = statsOf(u); u.hp = S.hp; u.sp = S.sp;
  st.units.push(u);
  return u;
}
// 승리 뒤 저장할 장수 상태(레벨·경험치, items면 남은 소지품도 — ⑤ #3)
export function rosterAfter(st, roster, { items = false, lost = false } = {}) {
  const out = JSON.parse(JSON.stringify(roster));
  for (const u of st.units) {
    if (u.side !== 'p' || !out[u.key]) continue;
    out[u.key].lv = lost ? Math.max(1, u.lv - (u.bonusLv || 0)) : u.lv;
    // 보너스로 최고 레벨이 되며 0이 된 경험치는 출전 때 값으로(⑦ v2.2 #2)
    if (!(lost && u.bonusLv && u.lv >= MAX_LV && out[u.key].lv === roster[u.key].lv)) out[u.key].exp = u.exp;   // 지면 일기토·설득으로 얻은 레벨은 돌려놓음(⑤ v2.2 #3)
    if (items) out[u.key].items = (u.items || []).slice();
  }
  return out;
}

// ---------- 전투 이벤트(⑤ #8~#10) ----------
// 순서: 행동 적용 → (이 함수) 마을 집계·이벤트(연쇄 3단까지)·증원·목표 → 그다음 judge
export const eventsOf = (st) => st.events || (BATTLES.find((b) => b.id === st.id) || {}).events || [];
const firedSet = (st) => { if (!st.fired) st.fired = []; return st.fired; };
// 증원 자리: 지정 칸이 막혔으면 그 유닛이 설 수 있는 빈 칸 중 가장 가까운 곳(같으면 위→왼쪽), 없으면 null
export function spawnSpot(st, o) {
  const walk = CLASSES[o.cls || proto(o).cls].walk;
  const H = st.map.length, W = st.map[0].length;
  let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!TERRAIN[st.map[y][x]][walk] || unitAt(st, x, y) || hasKeg(st, x, y)) continue;
    if (o.avoid && o.avoid.some((a) => a.x === x && a.y === y)) continue;
    const d = dist(x, y, o.x, o.y);
    if (o.far && d < o.far) continue;
    if (!best || d < best.d) best = { x, y, d };   // y·x 순으로 도니 같은 거리면 위→왼쪽이 먼저
  }
  return best;
}
// 지도 칸 바꾸기(v1.6, ⑤ v1.6 #1·#7): 순수 함수 — 실행과 저장 검사가 같이 씀. cells = [[x, y, 글자], ...], 뒤가 이김
export function applyTerrain(map, cells) {
  const m = map.map((r) => r.split(''));
  for (const [x, y, c] of cells) if (m[y] && m[y][x] !== undefined && TERRAIN[c]) m[y][x] = c;
  return m.map((r) => r.join(''));
}
// 저장 검사용: 자료 지도 + 일어난 사건(fired 순서)의 terrain을 차례로. 알 수 없는 id·중복이면 null(⑤ v1.6 #2)
// ⑦ v1.6 #1: 마을 사건은 정확히 「id@x,y」(정수, 앞자리 0 없음, 지도 안, 그 칸이 마을)
const VIL_KEY = /^([^@]+)@(0|[1-9]\d*),(0|[1-9]\d*)$/;
export function replayMap(B, fired) {
  let map = B.map.slice();
  const seen = new Set();
  for (const f of fired) {
    if (seen.has(f)) return null;
    seen.add(f);
    const m = VIL_KEY.exec(f), id = m ? m[1] : f;
    if (!m && f.includes('@')) return null;
    const e = (B.events || []).find((x) => x.id === id);
    if (!e || (!!m !== !!e.when.village)) return null;
    if (m) { const x = +m[2], y = +m[3]; if (!B.map[y] || B.map[y][x] !== 'v') return null; continue; }
    for (const a of e.do) if (a.terrain) map = applyTerrain(map, a.terrain);
  }
  return map;
}
// ⑦ v1.6 #2: 지금 승리 조건 = 자료 조건에 일어난 사건(fired 순서)의 setWin을 차례로 덮어쓴 마지막 것
export function replayWin(B, fired) {
  let w = B.win;
  for (const f of fired) { const e = (B.events || []).find((x) => x.id === f); if (e) for (const a of e.do) if (a.setWin) w = a.setWin; }
  return w;
}
// 칸을 바꾼 뒤(⑤ v1.6 #4·#5): 잠긴 적(보스 아님)은 먼저 떠나고, 남은 유닛은 유닛 목록 순서대로 가장 가까운 빈 칸. 빈 칸이 없으면 퇴각
function terrainShift(st, cells, ev) {
  st.map = applyTerrain(st.map, cells);
  ev.push({ k: 'terrain', cells: cells.map((c) => c.slice()) });
  if (st.fires) { for (const [x, y] of cells) { delete st.fires[`${x},${y}`]; st.kegs = st.kegs.filter((k) => k !== `${x},${y}`); } ev.push(snapshot(st)); }
  const sunk = (u) => !u.out && !TERRAIN[st.map[u.y][u.x]][CLASSES[u.cls].walk];
  for (const u of st.units) if (sunk(u) && u.side === 'e' && !u.boss) leaveUnit(st, u, ev);
  for (const u of st.units) {
    if (!sunk(u)) continue;
    const from = [u.x, u.y];
    u.x = -99; u.y = -99;                                   // 자기 자리를 비워 두고 찾음
    const at = spawnSpot(st, { ...u, x: from[0], y: from[1] });
    if (at) { u.x = at.x; u.y = at.y; ev.push({ k: 'move', uid: u.uid, from, to: [at.x, at.y], forced: true }); continue; }
    // ⑦ v1.6 #3: 보스는 빈 칸이 없으면 같은 편의 보스 아닌 가장 가까운 유닛 자리로(그 유닛은 떠남·퇴각). 그래도 없으면 퇴각
    if (u.boss) {
      const walk = CLASSES[u.cls].walk;
      const sub = st.units.filter((o) => !o.out && !o.boss && o.side === u.side && TERRAIN[st.map[o.y][o.x]][walk])
        .sort((a, b) => dist(a.x, a.y, from[0], from[1]) - dist(b.x, b.y, from[0], from[1]))[0];
      if (sub) {
        const to = [sub.x, sub.y];
        if (sub.side === 'e') leaveUnit(st, sub, ev); else retreat(st, sub, ev, null);
        u.x = to[0]; u.y = to[1]; ev.push({ k: 'move', uid: u.uid, from, to, forced: true });
        continue;
      }
    }
    u.x = from[0]; u.y = from[1]; retreat(st, u, ev, null);
  }
}
function doActions(st, list, ev) {
  for (const a of list) {
    const train = st.train !== undefined;   // v2.1 훈련장: 대화·선물은 건너뜀(사건은 일어난 것으로 침)
    if (a.talk && !train) ev.push({ k: 'talk', lines: a.talk.map((l) => l.slice()) });
    if (a.terrain) terrainShift(st, a.terrain, ev);         // ⑤ v1.6 #6: 칸 바꾸기 → 떠나기·옮기기 → 그다음 증원
    if (a.spawn) {
      let us = a.spawn;
      if (st.diff === 'easy' && us.length > 1 && us[0].side === 'e') us = us.slice(0, -1);
      for (const o of us) {
        if (o.uid && byUid(st, o.uid)) continue;
        const c = o.near && ((o.near !== 'lead' && st.units.find((u) => u.side === 'p' && u.key === o.near && !u.out)) || leadUnit(st));   // v2.2 매복: 우리 장수에게서 2칸 떨어진 곳
        const at = c && !c.out ? spawnSpot(st, { ...o, x: c.x, y: c.y, far: 2 }) || spawnSpot(st, o) : spawnSpot(st, o);
        if (!at) continue;
        const u = addUnit(st, { ...o, x: at.x, y: at.y });
        u.done = st.phase === u.side;               // 자기 편 차례 중간에 나오면 다음 차례부터 움직임
        ev.push({ k: 'spawn', uid: u.uid, unit: JSON.parse(JSON.stringify(u)) });
      }
    }
    if (a.give && !train) {
      if (!st.loot) st.loot = { gold: 0, items: {} };
      const items = {};
      for (const [k, n] of Object.entries(a.give)) {
        if (k === 'gold') st.loot.gold += n;
        else if (ITEMS[k]) { st.loot.items[k] = (st.loot.items[k] || 0) + n; items[k] = n; }
      }
      ev.push({ k: 'give', gold: a.give.gold || 0, items });
    }
    if (a.leave) { const u = byUid(st, a.leave); if (u && !u.out && !u.boss) leaveUnit(st, u, ev); }
    if (a.setWin) st.win = JSON.parse(JSON.stringify(a.setWin));
    if (a.goal) { st.goal = a.goal; ev.push({ k: 'goal', text: a.goal }); }
  }
}
function condOk(st, w, phase) {
  if (w.turn) return !!phase && phase === (w.side || 'p') && st.turn >= w.turn;
  if (w.reach) {
    const r = w.reach;
    return st.units.some((u) => !u.out && u.side === 'p' && (r.who === 'any' || u.uid === r.who) && u.x === r.x && u.y === r.y);
  }
  if (w.near) {
    const a = byUid(st, w.near.a), b = byUid(st, w.near.b);
    return !!a && !!b && !a.out && !b.out && dist(a.x, a.y, b.x, b.y) <= w.near.r;
  }
  if (w.down) { const u = byUid(st, w.down); return !!u && u.out && !u.left; }   // 떠난 유닛은 퇴각이 아님(⑤ #8)
  if (w.left) { const u = byUid(st, w.left); return !!u && !!u.left; }
  if (w.hpBelow) { const u = byUid(st, w.hpBelow.uid); return !!u && !u.out && u.hp * 100 < statsOf(u).hp * w.hpBelow.pct; }
  return false;
}
// phase: 편 차례 시작이면 'p'|'a'|'e', 행동 끝이면 null
export function runEvents(st, phase = null) {
  const ev = [], fired = firedSet(st), list = eventsOf(st);
  // 마을 칸: 우리 편이 행동을 마친 마을 칸(좌표마다 한 번) — 의뢰 집계와 선물
  const t = tallyOf(st);
  for (const u of st.units) {
    if (u.out || u.side !== 'p' || st.map[u.y][u.x] !== 'v') continue;
    const key = `${u.x},${u.y}`;
    if (t.villages.includes(key)) continue;
    t.villages.push(key);
    for (const e of list) if (e.when.village && !fired.includes(`${e.id}@${key}`)) { fired.push(`${e.id}@${key}`); doActions(st, e.do, ev); }
  }
  for (let depth = 0; depth < 3; depth++) {
    let any = false;
    for (const e of list) {
      if (e.when.village || fired.includes(e.id) || !condOk(st, e.when, depth === 0 ? phase : null)) continue;
      fired.push(e.id); any = true;
      doActions(st, e.do, ev);
    }
    if (!any) break;
  }
  return ev;
}
