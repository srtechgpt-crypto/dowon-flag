// 적·동맹 차례 (⑤ #9: 편으로 적을 정함, 무작위 없음)
import { TERRAIN, SKILLS, statsOf, moveRange, targetsFrom, forecast, healAmount, friends, dist,
  moveUnit, attack, useSkill, wait, judge, tileAt, runEvents, skillsOf, skillTargets, skillPreview, skillHits, isLead } from './rules.js';
import { OFFICERS, SOLDIERS, CLASSES } from './data/units.js';
import { hasKeg, onFire, watchHurt, simGain, raining } from './field.js';

const proto = (u) => OFFICERS[u.key] || SOLDIERS[u.key];
const RANK = 100000;   // 적 공격 단계 간격(어떤 피해 점수보다 큼)
const posList = (m) => [...m.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);

// 상대 쪽까지 지형 비용 거리(유닛은 무시) — 여러 출발점
function distField(st, u, foes) {
  const H = st.map.length, W = st.map[0].length, walk = statsOf(u).walk;
  // 출발점 = 상대를 칠 수 있는 칸 중 이 유닛이 설 수 있는 칸(⑤ v1.4 #14). 없으면 상대 칸
  const [lo, hi] = statsOf(u).range, sources = [];
  for (const f of foes) for (let y = Math.max(0, f.y - hi); y <= Math.min(H - 1, f.y + hi); y++) for (let x = Math.max(0, f.x - hi); x <= Math.min(W - 1, f.x + hi); x++) {
    const dd = dist(x, y, f.x, f.y);
    if (dd >= lo && dd <= hi && TERRAIN[st.map[y][x]][walk]) sources.push({ x, y });
  }
  if (!sources.length) sources.push(...foes);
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
      const cost = hasKeg(st, x, y) ? 99 : TERRAIN[st.map[y][x]][walk] || 99;   // 나가는 칸이 아니라 들어온 칸 기준으로 거꾸로 셈
      const nc = c + (TERRAIN[st.map[ny][nx]][walk] ? cost : 99);
      if (nc < d[ny][nx]) { d[ny][nx] = nc; q.push([nx, ny, nc]); }
    }
  }
  return d;
}

// 한 장수의 계획: {x, y, act:{type, tid?, skill?}}
export function plan(st, u) {
  const base = plan0(st, u);
  // v2.8 도사: 맑은 날이면 비를 불렀을 때의 수를 따로 세어 보고, 벼락을 칠 수 있으면 그 자리로 가서 비부터(물리칠 수가 이미 있으면 그대로)
  const R = SKILLS.rain;
  if (u.sp >= R.sp && !raining(st) && !u.quick && !(base.act.kill) && skillTargets(st, u, u.x, u.y, 'rain').length) {
    const p = plan0({ ...st, sky: 'rain', fires: {} }, { ...u, sp: u.sp - R.sp });
    if (p.act.type === 'skill' && SKILLS[p.act.skill].wet) return { x: p.x, y: p.y, act: { type: 'skill', skill: 'rain', tid: u.uid } };
  }
  return base;
}
function plan0(st, u) {
  const range = moveRange(st, u);
  let spots = posList(range);
  if (u.ai === 'hold' || u.ai === 'wait') spots = [[u.x, u.y]];
  else if (u.guard) spots = spots.filter(([x, y]) => dist(x, y, u.guard.x, u.guard.y) <= u.guard.r);
  if (!spots.length) spots = [[u.x, u.y]];
  // v2.8 경계에 먼저 맞을 피해: 쓰러질 칸은 빼고(제자리는 늘 남음), 나머지는 점수에서 뺌
  const danger = new Map();
  if (st.units.some((o) => !o.out && o.fx && o.fx.watch && !friends(o.side, u.side))) for (const [x, y] of spots) { const n = watchHurt(st, u, x, y); if (n) danger.set(`${x},${y}`, n); }
  const hurtBy = (x, y) => danger.get(`${x},${y}`) || 0;
  if (danger.size) { const safe = spots.filter(([x, y]) => hurtBy(x, y) < u.hp); spots = safe.length ? safe : [[u.x, u.y]]; }
  const mulAt = (x, y) => TERRAIN[tileAt(st, x, y)].mul;
  const hurtAt = (x, y) => TERRAIN[tileAt(st, x, y)].hurt || onFire(st, x, y) ? 1 : 0;   // v1.7 독 늪(⑤ v1.7 #17)
  const skills = skillsOf(u);

  // 1) 물리칠 수 있는 상대(유비 먼저), 3) 그 밖의 공격 — 점수로 함께 고름
  let best = null;
  const consider = (score, x, y, act) => {
    score -= hurtBy(x, y);
    // 같은 점수면 독 늪이 아닌 칸 → 낮은 mul(⑤ v1.7 #17)
    const tie = Math.abs(score - (best ? best.score : 0)) < 1e-9;
    if (!best || score > best.score + 1e-9 || (tie && (hurtAt(x, y) < hurtAt(best.x, best.y) || (hurtAt(x, y) === hurtAt(best.x, best.y) && mulAt(x, y) < mulAt(best.x, best.y))))) best = { score, x, y, act };
  };
  for (const [x, y] of spots) {
    for (const t of targetsFrom(st, u, x, y)) {
      const f = forecast(st, u, t, x, y);
      // v1.2: 동맹(a)은 예전처럼 반격에 쓰러질 수는 안 둠. 적(e)은 끝까지 덤빔 — 단 안전한 공격이 있으면 그쪽(⑤ #1·#6)
      if (f.dies && u.side !== 'e') continue;
      const lordBonus = isLead(st, t) ? 30 : 0;   // v1.5: 그 전투의 주인공(⑤ #2)
      const old = (f.kills ? 1000 + lordBonus : 0) + f.give - f.back + lordBonus * 0.2;   // 동맹·플레이어 봇: 예전 식 그대로(⑦ #4)
      // 적: 물리치기 > 안전한 공격 > 쓰러지는 공격을 단계(RANK)로 먼저 가르고, 단계 안에서만 점수 비교(⑦ #3)
      const score = u.side !== 'e' ? old
        : f.kills ? 2 * RANK + old
        : f.dies ? -100 + f.give
        : RANK + f.give - f.back + lordBonus * 0.2 + 20 * f.give / Math.max(1, t.hp) + (['str', 'sor'].includes(CLASSES[t.cls].root) ? 8 : 0);   // v2.2 약해진 상대·책사부터 함께 노림
      consider(score, x, y, { type: 'attack', tid: t.uid, kill: f.kills });
    }
    // 기술(v1.4, ⑤ v1.4 #10): 피해 기술은 공격처럼(반격 없음, 광역은 피해 합), 혼란은 대상 공격×1.5
    for (const s of skills) {
      const S = SKILLS[s];
      if (u.sp < S.sp || !['magic', 'strike', 'confuse'].includes(S.kind)) continue;
      for (const t of skillTargets(st, u, x, y, s)) {
        if (S.kind === 'confuse') {
          const v = S.self ? skillHits(st, u, s, t, x, y).reduce((a, o) => a + statsOf(o).atk * 1.2, 0) : statsOf(t).atk * 1.5;
          consider(u.side !== 'e' ? v : RANK + v, x, y, { type: 'skill', skill: s, tid: t.uid, kill: false });
          continue;
        }
        const res = skillPreview(st, u, s, t, x, y);
        const kills = res.filter((r) => r.kill).length, sum = res.reduce((a, r) => a + r.n, 0);
        // 주인공 보너스는 주인공을 맞힐 때만, 처치 보너스는 주인공을 물리칠 때만(⑤ #2)
        const lr = res.find((r) => isLead(st, st.units.find((o) => o.uid === r.uid)));
        const lord = lr ? 30 : 0;
        let base = kills * 1000 + (lr && lr.kill ? 30 : 0) + sum + 2 + lord * 0.2 - S.sp * 0.5;   // 책략점은 조금 아낌
        // v2.8 밀치기·화약통은 실제로 돌려 본 이득으로(자기편 피해는 뺌). 빠른 기술은 뒤이어 칠 피해를 더함
        const real = S.push || (S.burn && (st.kegs || []).length && res.some((r) => { const o = st.units.find((v) => v.uid === r.uid); return st.kegs.some((k) => { const [a, b] = k.split(',').map(Number); return dist(a, b, o.x, o.y) <= 1; }); }));
        if (real) { const g = simGain(st, u, x, y, { type: 'skill', skill: s, tid: t.uid }); if (g === null) continue; base += g + hurtBy(x, y) - sum - kills * 1000; }
        if (S.quick && !kills) base += forecast(st, u, t, x, y).give * 0.9;
        const score = u.side !== 'e' ? base : (kills ? 2 : 1) * RANK + base;
        consider(score, x, y, { type: 'skill', skill: s, tid: t.uid, kill: kills > 0 });
      }
    }
  }
  // 2) 회복: 체력 절반 이하 동료가 닿으면(물리칠 수 있는 수가 없을 때)
  if (!(best && best.act.kill)) {
    let h = null;
    for (const s of skills) {
      if (SKILLS[s].kind !== 'heal' || u.sp < SKILLS[s].sp) continue;
      for (const [x, y] of spots) for (const t of skillTargets(st, u, x, y, s)) {
        const low = skillHits(st, u, s, t, x, y).filter((o) => o.hp * 2 <= statsOf(o).hp);
        if (!low.length) continue;                       // 체력 절반 이하 동료가 있을 때만
        const n = skillPreview(st, u, s, t, x, y).reduce((a, r) => a + r.n, 0) - SKILLS[s].sp * 0.5;
        if (!h || n > h.n) h = { n, x, y, act: { type: 'skill', skill: s, tid: t.uid } };
      }
    }
    if (h) return { x: h.x, y: h.y, act: h.act };
  }
  // 보조(⑤ v1.4 #11): 물리칠 수 없을 때 — 철벽·수호진은 체력 50% 아래, 고무는 곁에 아직 안 움직인 아군 2명 이상
  if (!(best && best.act.kill) && u.ai !== 'hold') {
    for (const s of skills) {
      const S = SKILLS[s];
      if (u.sp < S.sp || !S.self) continue;
      // 철벽: 체력 절반 아래이고, 남은 공격이 반격에 쓰러지는 것뿐(적)이거나 칠 상대가 없는데 상대가 가까울 때(균형: 적이 너무 버티지 않게)
      const risky = best ? (u.side === 'e' && best.score < RANK) : st.units.some((o) => !o.out && !friends(o.side, u.side) && dist(o.x, o.y, u.x, u.y) <= statsOf(o).move + 1);
      if (S.kind === 'guard' && u.hp * 2 < statsOf(u).hp && !(u.fx && u.fx.guard) && risky) return { x: u.x, y: u.y, act: { type: 'skill', skill: s, tid: u.uid } };
      if (S.kind === 'rally' && st.units.filter((o) => !o.out && o !== u && o.side === u.side && !o.done && dist(o.x, o.y, u.x, u.y) <= 1).length >= 2)
        return { x: u.x, y: u.y, act: { type: 'skill', skill: s, tid: u.uid } };
    }
  }
  const S = statsOf(u);
  // 4) 체력 30% 아래면 마을·성으로 — 적(e)은 칠 상대가 하나도 없을 때만(v1.2 ⑤ #4), 동맹은 예전처럼 물리칠 수가 없을 때
  if (u.hp * 10 < S.hp * 3 && (u.side === 'e' ? !best : !(best && best.act.kill))) {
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
  if (u.side === 'e' && u.ai === 'hold' && u.sp >= SKILLS.watch.sp && skillTargets(st, u, u.x, u.y, 'watch').length && foes.some((o) => dist(o.x, o.y, u.x, u.y) <= 7))
    return { x: u.x, y: u.y, act: { type: 'skill', skill: 'watch', tid: u.uid } };
  if (!foes.length || u.ai === 'hold' || u.ai === 'wait') return { x: u.x, y: u.y, act: { type: 'wait' } };
  const d = distField(st, u, foes);
  let pick = null;
  for (const [x, y] of spots) {
    const v = d[y][x] + hurtAt(x, y) * 3 + (hurtBy(x, y) ? 2 : 0);     // 독 늪 칸은 거리 +3
    if (!pick || v < pick.v || (v === pick.v && mulAt(x, y) < mulAt(pick.x, pick.y))) pick = { v, x, y };
  }
  // v2.8 지키는 장수: 칠 상대가 없고 상대가 다가오는 중이면, 예전처럼 다가간 자리에서 경계
  if (u.side === 'e' && u.guard && u.sp >= SKILLS.watch.sp && skillTargets(st, u, pick.x, pick.y, 'watch').length && foes.some((o) => dist(o.x, o.y, pick.x, pick.y) <= 7))
    return { x: pick.x, y: pick.y, act: { type: 'skill', skill: 'watch', tid: u.uid } };
  return { x: pick.x, y: pick.y, act: { type: 'wait' } };
}

// v2.2 대기하는 적(ai 'wait'): 적 차례 시작에 한꺼번에 정함(⑤ v2.2 #16) — 상대가 (이동+사거리+1)칸 안에 오거나, 다쳤거나, 정한 턴이면 깨어나고
// 깨어난 부대에서 3칸 안의 대기 부대도 차례로 함께 깨어남. 깨어난 차례부터 바로 움직임
export function wakeUp(st) {
  const zz = st.units.filter((u) => !u.out && u.side === 'e' && u.ai === 'wait');
  if (!zz.length) return 0;
  const foes = st.units.filter((u) => !u.out && u.side !== 'e'), up = [];
  for (const u of zz) {
    const S = statsOf(u);
    if (u.hp < S.hp || (u.wake && st.turn >= u.wake) || foes.some((f) => dist(f.x, f.y, u.x, u.y) <= S.move + S.range[1] + 1)) up.push(u);
  }
  for (let i = 0; i < up.length; i++) for (const o of zz) if (!up.includes(o) && dist(o.x, o.y, up[i].x, up[i].y) <= 3) up.push(o);
  for (const u of up) u.ai = 'charge';
  return up.length;
}
// 한 유닛의 차례: 계획 → 이동(경계에 쓰러질 수 있음) → 행동. 빠른 기술을 쓰면 제자리에서 한 번만 더 계획(최대 2번이라 되풀이 없음)
export function takeTurn(st, u, first = null) {
  const events = [];
  for (let i = 0; i < 2 && !u.out && !u.done; i++) {
    const p = i === 0 && first ? first : plan(st, u);
    if (!u.moved && (p.x !== u.x || p.y !== u.y)) { const ev = moveUnit(st, u.uid, p.x, p.y); if (ev) events.push(...ev); }
    let ev = null;
    if (p.act.type === 'attack') ev = attack(st, u.uid, p.act.tid);
    else if (p.act.type === 'skill') ev = useSkill(st, u.uid, p.act.skill, p.act.tid);
    if (!ev) break;
    events.push(...ev);
    if (!u.done) events.push(...runEvents(st));      // 빠른 기술 뒤: 사람 차례처럼 사건을 먼저(⑦ v2.8 #2)
    if (judge(st)) return events;
  }
  events.push(...(wait(st, u.uid) || []));
  return events;
}
// 한 편 차례 전부(적 'e' 또는 동맹 'a'): 행동을 모두 적용하고 일어난 일 목록과 승패를 돌려줌
export function runSide(st, side) {
  const events = [];
  if (side === 'e') wakeUp(st);
  for (const u of st.units) {
    if (u.out || u.side !== side || u.done) continue;
    events.push(...takeTurn(st, u));
    events.push(...runEvents(st));                // 행동 끝 이벤트(⑤ #8) → 그다음 승패
    const r = judge(st);
    if (r) return { events, result: r };
  }
  return { events, result: null };
}
