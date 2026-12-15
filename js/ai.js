// 적·동맹 차례 (⑤ #9: 편으로 적을 정함, 무작위 없음)
import { TERRAIN, SKILLS, statsOf, moveRange, targetsFrom, forecast, fireDamage, healAmount, friends, dist,
  moveUnit, attack, useSkill, wait, judge, tileAt } from './rules.js';
import { OFFICERS, SOLDIERS } from './data/units.js';

const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
const posList = (m) => [...m.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);

// 상대 쪽까지 지형 비용 거리(유닛은 무시) — 여러 출발점
function distField(st, u, sources) {
  const H = st.map.length, W = st.map[0].length, walk = statsOf(u).walk;
  const d = Array.from({ length: H }, () => Array(W).fill(Infinity));
  const q = [];
  for (const s of sources) { d[s.y][s.x] = 0; q.push([s.x, s.y, 0]); }
  while (q.length) {
    q.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = q.shift();
    if (c > d[y][x]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const cost = TERRAIN[st.map[y][x]][walk] || 99;   // 나가는 칸이 아니라 들어온 칸 기준으로 거꾸로 셈
      const nc = c + (TERRAIN[st.map[ny][nx]][walk] ? cost : 99);
      if (nc < d[ny][nx]) { d[ny][nx] = nc; q.push([nx, ny, nc]); }
    }
  }
  return d;
}

// 한 장수의 계획: {x, y, act:{type, tid?, skill?}}
export function plan(st, u) {
  const range = moveRange(st, u);
  let spots = posList(range);
  if (u.ai === 'hold') spots = [[u.x, u.y]];
  else if (u.guard) spots = spots.filter(([x, y]) => dist(x, y, u.guard.x, u.guard.y) <= u.guard.r);
  if (!spots.length) spots = [[u.x, u.y]];
  const mulAt = (x, y) => TERRAIN[tileAt(st, x, y)].mul;
  const skills = proto(u).skills;

  // 1) 물리칠 수 있는 상대(유비 먼저), 3) 그 밖의 공격 — 점수로 함께 고름
  let best = null;
  const consider = (score, x, y, act) => {
    if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && mulAt(x, y) < mulAt(best.x, best.y))) best = { score, x, y, act };
  };
  for (const [x, y] of spots) {
    for (const t of targetsFrom(st, u, x, y)) {
      const f = forecast(st, u, t, x, y);
      if (f.dies) continue;                                  // 반격으로 자기가 쓰러지는 수는 안 둠
      const lordBonus = t.key === 'liubei' ? 30 : 0;
      const score = (f.kills ? 1000 + lordBonus : 0) + f.give - f.back + lordBonus * 0.2;
      consider(score, x, y, { type: 'attack', tid: t.uid });
    }
    if (skills.includes('fire') && u.sp >= SKILLS.fire.sp) {
      for (const t of st.units) {
        if (t.out || friends(t.side, u.side) || dist(x, y, t.x, t.y) > SKILLS.fire.range || tileAt(st, t.x, t.y) === 'w') continue;
        const d = fireDamage(st, u, t);
        const score = (d >= t.hp ? 1000 : 0) + d + 2;           // 반격 없음
        consider(score, x, y, { type: 'skill', skill: 'fire', tid: t.uid });
      }
    }
  }
  // 2) 회복: 체력 절반 이하 동료가 닿으면(물리칠 수 있는 수가 없을 때)
  if ((!best || best.score < 1000) && skills.includes('heal') && u.sp >= SKILLS.heal.sp) {
    let h = null;
    for (const [x, y] of spots) for (const t of st.units) {
      if (t.out || !friends(t.side, u.side) || dist(x, y, t.x, t.y) > SKILLS.heal.range) continue;
      const max = statsOf(t).hp;
      if (t.hp * 2 > max) continue;
      const n = Math.min(max - t.hp, healAmount(u));
      if (!h || n > h.n) h = { n, x, y, act: { type: 'skill', skill: 'heal', tid: t.uid } };
    }
    if (h) return { x: h.x, y: h.y, act: h.act };
  }
  const S = statsOf(u);
  // 4) 체력 30% 아래면 마을·성으로(물리칠 수 있는 수가 없을 때)
  if (u.hp * 10 < S.hp * 3 && (!best || best.score < 1000)) {
    const heal = spots.filter(([x, y]) => TERRAIN[tileAt(st, x, y)].heal > 0);
    if (heal.length) {
      heal.sort((a, b) => TERRAIN[tileAt(st, b[0], b[1])].heal - TERRAIN[tileAt(st, a[0], a[1])].heal);
      const [x, y] = heal[0];
      return { x, y, act: best && best.x === x && best.y === y ? best.act : { type: 'wait' } };
    }
  }
  if (best) return { x: best.x, y: best.y, act: best.act };
  // 5) 칠 상대가 없으면 가까운 상대 쪽으로
  const foes = st.units.filter((t) => !t.out && !friends(t.side, u.side));
  if (!foes.length || u.ai === 'hold') return { x: u.x, y: u.y, act: { type: 'wait' } };
  const d = distField(st, u, foes);
  let pick = null;
  for (const [x, y] of spots) {
    const v = d[y][x];
    if (!pick || v < pick.v || (v === pick.v && mulAt(x, y) < mulAt(pick.x, pick.y))) pick = { v, x, y };
  }
  return { x: pick.x, y: pick.y, act: { type: 'wait' } };
}

// 한 편 차례 전부(적 'e' 또는 동맹 'a'): 행동을 모두 적용하고 일어난 일 목록과 승패를 돌려줌
export function runSide(st, side) {
  const events = [];
  for (const u of st.units) {
    if (u.out || u.side !== side || u.done) continue;
    const p = plan(st, u);
    if (p.x !== u.x || p.y !== u.y) { const ev = moveUnit(st, u.uid, p.x, p.y); if (ev) events.push(...ev); }
    let ev = null;
    if (p.act.type === 'attack') ev = attack(st, u.uid, p.act.tid);
    else if (p.act.type === 'skill') ev = useSkill(st, u.uid, p.act.skill, p.act.tid);
    if (!ev) ev = wait(st, u.uid);
    events.push(...ev);
    const r = judge(st);
    if (r) return { events, result: r };
  }
  return { events, result: null };
}
