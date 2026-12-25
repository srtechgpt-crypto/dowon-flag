// 마을 걷기(v1.3) — 장소(마을·건물 안) 만들기, 길 찾기, 문·출입문·대화 판정. 화면과 떨어진 순수 계산(node 시험 tests/v12·v13)
// 판 20×11칸, 한 칸 48px. 마을 땅 글자는 전투 지형 글자(그리기 view.js mapImage), 방은 ' ' 바깥 · '#' 벽 · '.' 나무 바닥 · 's' 돌 바닥 · 'E' 출입문
export const TW = 20, TH = 11, TS = 48;
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const k = (x, y) => `${x},${y}`;
const opp = (d) => ({ up: 'down', down: 'up', left: 'right', right: 'left' })[d];
const near4 = (p) => Object.entries(DIRS).map(([d, [dx, dy]]) => ({ x: p.x + dx, y: p.y + dy, dir: opp(d) }));

// ---------- 마을 ----------
const BUILDINGS = [
  { id: 'shop', label: '무기·도구점', img: 'b_shop', x: 2, y: 2, w: 3, h: 3 },
  { id: 'inn', label: '주막', img: 'b_inn', x: 7, y: 2, w: 3, h: 3 },
  { id: 'board', label: '관청', img: 'b_board', x: 12, y: 2, w: 3, h: 3 },
];
const ROAD_Y = 6;
// 사람 자리(마을 종류 모두 같은 칸). 돌아다니는 사람의 범위는 자리에서 2칸 안(문·문 앞·입구·성문 제외)
const PEOPLE_AT = [{ x: 10, y: 3 }, { x: 5, y: 3 }, { x: 7, y: 9 }];
const OFFICER_AT = [{ x: 15, y: 4 }, { x: 16, y: 4 }, { x: 12, y: 7 }];   // 셋째는 성문 이름판과 겹치지 않게 아래로

// v2.5 마을 모양 네 가지(장마다 돌아가며): 건물 순서, 바닥 꾸밈, 큰 장식 자리(2×2칸). 0번은 예전 모양
const ORDER = [['shop', 'inn', 'board'], ['inn', 'shop', 'board'], ['board', 'inn', 'shop'], ['shop', 'board', 'inn']];
const SHAPE = {
  village: [null, [['v', 12, 9], ['v', 13, 9], ['r', 9, 7], ['r', 11, 7]], [['w', 9, 9], ['w', 10, 9], ['w', 11, 9], ['w', 12, 9], ['w', 13, 9], ['f', 9, 8]], [['f', 12, 9], ['f', 13, 9], ['v', 11, 9]]],
  camp: [null, [['f', 12, 9], ['f', 13, 9], ['r', 11, 7]], [['m', 9, 9], ['m', 10, 9], ['f', 11, 9], ['f', 12, 9], ['f', 13, 9]], [['m', 12, 9], ['m', 13, 9], ['f', 11, 9]]],
  castle: [null, [['f', 12, 9], ['f', 13, 9]], [['w', 9, 9], ['w', 10, 9], ['w', 11, 9], ['w', 12, 9], ['w', 13, 9]], [['#', 12, 9], ['#', 13, 9], ['f', 11, 9]]],
};
const TREE = { '': 'peach', autumn: 'maple', snow: 'pine', dry: 'hay', jungle: 'palm' };
const PROP = { village: ['well', 'hay'], camp: ['fire', 'dummy'], castle: ['lion', 'well'] };
// opts: { shape(0~3), season(themes.js), hasPeddler, folk: {key, name, lines}, people: [{key,name,face,lines,wander}], officers: [{key,name,lines}] }
export function buildTown(theme, opts = {}) {
  const { hasPeddler = false, folk = null, people = [], officers = [], season = '' } = opts, shape = (opts.shape || 0) % 4;
  const g = Array.from({ length: TH }, () => Array(TW).fill(theme === 'castle' ? 'c' : '.'));
  const edge = theme === 'castle' ? '#' : 'f';
  for (let x = 0; x < TW; x++) { g[0][x] = edge; g[TH - 1][x] = edge; }
  for (let y = 0; y < TH; y++) { g[y][0] = edge; g[y][TW - 1] = edge; }
  const road = theme === 'castle' ? 'c' : 'r';                    // 성 안은 돌바닥이 곧 길
  for (let x = 0; x < TW - 1; x++) g[ROAD_Y][x] = road;           // 큰길: 왼쪽 입구 → 오른쪽 성문
  const objs = [];
  for (const [i, bid] of ORDER[shape].entries()) {
    const b = { ...BUILDINGS.find((o) => o.id === bid), x: BUILDINGS[i].x };
    if (theme !== 'castle') b.img += '_' + theme;               // 진영은 천막, 마을은 초가집, 성안은 기와집
    const door = { x: b.x + 1, y: b.y + b.h };
    g[door.y][door.x] = road;
    objs.push({ ...b, kind: 'building', door, front: { x: door.x, y: door.y + 1 } });
  }
  // 꾸밈(왼쪽 아래는 방향 패드 자리라 비움)
  const deco = SHAPE[theme][shape] || (theme === 'village' ? [['w', 9, 8], ['w', 10, 8], ['w', 9, 9], ['w', 10, 9], ['v', 12, 9], ['v', 13, 9], ['f', 17, 2], ['f', 17, 3]]
    : theme === 'camp' ? [['m', 9, 8], ['m', 10, 9], ['f', 11, 8], ['f', 12, 9], ['f', 13, 9], ['v', 17, 2], ['v', 17, 3]]
    : [['#', 9, 8], ['#', 10, 8], ['#', 11, 8], ['w', 12, 9], ['w', 13, 9], ['f', 17, 2], ['f', 17, 3]]);
  for (const [ch, x, y] of deco) g[y][x] = ch;
  const prop = (img, x, y) => objs.push({ id: `d${x}`, kind: 'deco', img: 'b_' + img, x, y, w: 2, h: 2 });
  if (shape) prop(TREE[season], 17, 2);
  if (shape === 1 || shape === 3) prop(PROP[theme][shape === 1 ? 0 : 1], 9, 8);
  const gate = { id: 'gate', kind: 'gate', label: '성문 (출전)', x: TW - 2, y: ROAD_Y };
  g[ROAD_Y][TW - 1] = edge;
  objs.push(gate);
  const npcs = [];
  if (folk) npcs.push(npc({ id: 'folk', role: 'folk', label: '마을 사람', ...folk, x: 6, y: 8, dir: 'right' }));
  people.slice(0, PEOPLE_AT.length).forEach((p, i) => npcs.push(npc({ id: `p${i}`, role: 'person', label: p.name, ...p, ...PEOPLE_AT[i], dir: i % 2 ? 'right' : 'left' })));
  officers.slice(0, OFFICER_AT.length).forEach((o, i) => npcs.push(npc({ id: `o_${o.key}`, role: 'officer', label: o.name, ...o, ...OFFICER_AT[i], dir: 'down' })));
  if (hasPeddler) {
    objs.push({ id: 'cart', kind: 'cart', img: 'b_cart', x: 15, y: 8, w: 2, h: 2 });
    npcs.push(npc({ id: 'peddler', role: 'peddler', label: '행상인', name: '행상인', key: 'peddler', opens: 'peddler', x: 14, y: 8, dir: 'right' }));
  }
  const map = g.map((r) => r.join(''));
  const solid = new Set();
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (!'.rcbg'.includes(map[y][x])) solid.add(k(x, y));
  for (const o of objs) if (o.w) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) solid.add(k(x, y));
  const t = { kind: 'town', id: 'town', theme, season, map, solid, objs, npcs, start: { x: 1, y: ROAD_Y, dir: 'right' }, gate, exit: null };
  t.keep = keepTiles(t);
  for (const n of npcs) if (n.wander) n.zone = zoneOf(t, n);
  return t;
}
function npc(o) { return { ...o, home: { x: o.x, y: o.y }, from: null, prog: 0 }; }

// ---------- 건물 안 ----------
const ROOM = [
  '                    ',
  '    ############    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #..........#    ',
  '    #####E######    ',
  '                    ',
];
export const ROOM_NAME = { shop: '무기·도구점', inn: '주막', board: '관청' };
// keeper: { key, name, line }, guests: [{key,name,lines}] (주막 손님·관청 병사)
export function buildRoom(id, { keeper = null, guests = [] } = {}) {
  const floor = id === 'board' ? 's' : '.';
  const map = ROOM.map((r) => r.replace(/\./g, floor));
  const objs = [], npcs = [];
  const K = (x, y, talkFrom) => npcs.push(npc({ id: 'keeper', role: 'keeper', label: keeper ? keeper.name : '주인', ...(keeper || {}), opens: id, x, y, dir: 'down', talkFrom }));
  if (id === 'shop') {
    objs.push({ id: 'counter', kind: 'furn', img: 'o_counter', x: 7, y: 4, w: 4, h: 1 });
    objs.push({ id: 'rack', kind: 'furn', img: 'o_rack', x: 12, y: 2, w: 2, h: 2 });
    K(9, 3, [{ x: 9, y: 5, dir: 'up' }, { x: 8, y: 5, dir: 'up' }]);
  } else if (id === 'inn') {
    objs.push({ id: 'counter', kind: 'furn', img: 'o_counter', x: 9, y: 3, w: 4, h: 1 });
    objs.push({ id: 'jars', kind: 'furn', img: 'o_jars', x: 13, y: 2, w: 2, h: 2 });
    objs.push({ id: 'tableA', kind: 'furn', img: 'o_table', x: 6, y: 5, w: 2, h: 2 });
    objs.push({ id: 'tableB', kind: 'furn', img: 'o_table', x: 11, y: 6, w: 2, h: 2 });
    K(11, 2, [{ x: 11, y: 4, dir: 'up' }, { x: 10, y: 4, dir: 'up' }]);
    const at = [{ x: 8, y: 6, dir: 'left' }, { x: 13, y: 7, dir: 'left' }, { x: 5, y: 5, dir: 'right' }];
    guests.slice(0, at.length).forEach((g, i) => npcs.push(npc({ id: `g${i}`, role: 'person', label: g.name, ...g, ...at[i] })));
  } else {
    objs.push({ id: 'desk', kind: 'furn', img: 'o_desk', x: 7, y: 3, w: 4, h: 1 });
    objs.push({ id: 'noticeboard', kind: 'furn', img: 'o_board', x: 12, y: 2, w: 2, h: 2 });
    K(9, 2, [{ x: 9, y: 4, dir: 'up' }, { x: 8, y: 4, dir: 'up' }]);
    if (guests[0]) npcs.push(npc({ id: 'g0', role: 'person', label: guests[0].name, ...guests[0], x: 13, y: 6, dir: 'left' }));
  }
  const solid = new Set();
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (!'.sE'.includes(map[y][x])) solid.add(k(x, y));
  for (const o of objs) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) solid.add(k(x, y));
  const t = { kind: 'room', id, map, solid, objs, npcs, start: { x: 9, y: 8, dir: 'up' }, exit: { x: 9, y: 9 }, gate: null };
  t.keep = keepTiles(t);
  return t;
}

// 사람이 서거나 지나가면 안 되는 칸: 문·문 앞·입구·성문·출입문·대화 자리(⑤ #8·#9)
function keepTiles(t) {
  const s = new Set([k(t.start.x, t.start.y)]);
  for (const o of t.objs) { if (o.door) s.add(k(o.door.x, o.door.y)); if (o.front) s.add(k(o.front.x, o.front.y)); }
  if (t.gate) { s.add(k(t.gate.x, t.gate.y)); s.add(k(t.gate.x - 1, t.gate.y)); }
  if (t.exit) s.add(k(t.exit.x, t.exit.y));
  for (const n of t.npcs) if (n.talkFrom) for (const p of n.talkFrom) s.add(k(p.x, p.y));
  return s;
}
function zoneOf(t, n) {
  const z = [];
  for (let y = n.home.y - 2; y <= n.home.y + 2; y++) for (let x = n.home.x - 2; x <= n.home.x + 2; x++) {
    if (Math.abs(x - n.home.x) + Math.abs(y - n.home.y) > 2) continue;
    if (solidAt(t, x, y) || t.keep.has(k(x, y)) || stepEvent(t, x, y)) continue;
    z.push({ x, y });
  }
  return z;
}

// ---------- 판정 ----------
// 사람이 있는 칸(걷는 중이면 출발·도착 둘 다, ⑤ #6)
export function npcAt(t, x, y) {
  return t.npcs.find((n) => (n.x === x && n.y === y) || (n.from && n.from.x === x && n.from.y === y)) || null;
}
export const solidAt = (t, x, y) => x < 0 || y < 0 || x >= TW || y >= TH || t.solid.has(k(x, y));
export const passable = (t, x, y) => !solidAt(t, x, y) && !npcAt(t, x, y);
export const talkSpots = (n) => n.talkFrom || near4(n);

// 넓이 우선 길 찾기: from → targets 중 가장 가까운 곳. 목적지가 아닌 문·성문·출입문은 피함(⑦ #2)
export function pathTo(t, from, targets) {
  const k0 = k(from.x, from.y);
  const goal = new Set(targets.filter((p) => passable(t, p.x, p.y) || k(p.x, p.y) === k0).map((p) => k(p.x, p.y)));
  if (!goal.size) return null;
  if (goal.has(k0)) return [];
  const prev = new Map([[k0, null]]);
  const q = [[from.x, from.y]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy, kk = k(nx, ny);
      if (prev.has(kk) || !passable(t, nx, ny) || (!goal.has(kk) && stepEvent(t, nx, ny))) continue;
      prev.set(kk, k(x, y));
      if (goal.has(kk)) {
        const path = []; let c = kk;
        while (c && c !== k0) { const [cx, cy] = c.split(',').map(Number); path.unshift({ x: cx, y: cy }); c = prev.get(c); }
        return path;
      }
      q.push([nx, ny]);
    }
  }
  return null;
}

export const objAt = (t, x, y) => t.objs.find((o) => o.w ? x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h : false)
  || t.objs.find((o) => o.door && o.door.x === x && o.door.y === y) || (t.gate && t.gate.x === x && t.gate.y === y ? t.gate : null);

// 칸에 새로 들어선 순간 할 일: 마을 문 → 방, 성문 → 출전, 방 출입문 → 마을
export function stepEvent(t, x, y) {
  if (t.gate && t.gate.x === x && t.gate.y === y) return { type: 'gate' };
  if (t.exit && t.exit.x === x && t.exit.y === y) return { type: 'exit', id: t.id };
  const b = t.objs.find((o) => o.door && o.door.x === x && o.door.y === y);
  return b ? { type: 'enter', id: b.id } : null;
}

// 지금 자리에서 그 사람과 말할 수 있나(⑤ #4·#7): 계산대 너머 주인은 talkFrom 칸에서, 그 밖은 옆 칸에서
export const canTalk = (n, pos) => !!n && talkSpots(n).some((p) => p.x === pos.x && p.y === pos.y);
export function talkDir(n, pos) {
  const s = n.talkFrom && n.talkFrom.find((p) => p.x === pos.x && p.y === pos.y);
  return s ? s.dir : faceTo(pos, n);
}

// 화면의 칸을 눌렀을 때: { path, then?, target? } 또는 { fail: true }
export function tapPlan(t, from, x, y) {
  let n = npcAt(t, x, y);
  const o = objAt(t, x, y);
  if (!n && o && (o.id === 'counter' || o.id === 'desk')) n = t.npcs.find((m) => m.role === 'keeper') || null;   // 계산대·책상만 주인에게(⑦ #5)
  if (!n && o && o.id === 'cart') n = t.npcs.find((m) => m.id === 'peddler') || null;
  if (n) {
    if (canTalk(n, from)) return { path: [], then: { type: 'talk', id: n.id }, target: n.id };
    const path = pathTo(t, from, talkSpots(n));
    return path ? { path, then: { type: 'talk', id: n.id }, target: n.id } : { fail: true };
  }
  if (o && (o.door || o.kind === 'gate')) {
    const target = o.door || { x: o.x, y: o.y };
    const path = pathTo(t, from, [target]);
    return path ? { path } : { fail: true };       // 문 위에 서 있으면 [] = 아무 일 없음(⑦ #9)
  }
  if (t.exit && x === t.exit.x && y >= t.exit.y) {   // 출입문(아래 바깥 포함)
    const path = pathTo(t, from, [t.exit]);
    return path ? { path } : { fail: true };
  }
  const path = pathTo(t, from, [{ x, y }]);
  return path ? { path } : { fail: true };
}

// Enter·스페이스: 바라보는 쪽의 사람(계산대 너머 주인 포함), 없으면 바라보는 문·출입문으로 한 칸
export function facePlan(t, pos, dir) {
  const [dx, dy] = DIRS[dir]; const x = pos.x + dx, y = pos.y + dy;
  const over = t.npcs.find((n) => n.talkFrom && n.talkFrom.some((p) => p.x === pos.x && p.y === pos.y && p.dir === dir));
  if (over) return { path: [], then: { type: 'talk', id: over.id }, target: over.id };
  const n = npcAt(t, x, y);
  if (n && !n.talkFrom) return { path: [], then: { type: 'talk', id: n.id }, target: n.id };
  if (stepEvent(t, x, y) && passable(t, x, y)) return { path: [{ x, y }] };
  return null;
}

// 문으로 들어갔다 돌아올 때 설 자리(문 바로 아래, 아래를 봄)
export function frontOf(t, id) {
  const b = t.objs.find((o) => o.id === id);
  return b && b.front ? { x: b.front.x, y: b.front.y, dir: 'down' } : { ...t.start };
}
export function faceTo(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

// 돌아다니는 사람 한 걸음 고르기(⑤ #5·#6·#8): 범위 안 빈 칸, 피할 칸(유비 자리·출발 칸·다음 칸) 제외. rnd() → 0~1
export function wanderStep(t, n, avoid, rnd) {
  if (!n.zone || !n.zone.length || n.from) return null;
  const opts = near4(n).filter((p) => n.zone.some((z) => z.x === p.x && z.y === p.y) && passable(t, p.x, p.y)
    && !avoid.some((a) => a && a.x === p.x && a.y === p.y));
  if (!opts.length) return null;
  const p = opts[Math.min(opts.length - 1, Math.floor(rnd() * opts.length))];
  return { x: p.x, y: p.y, dir: faceTo(n, p) };
}

// 씨앗 고정 난수(⑤ #17)
export function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
