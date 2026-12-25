// 저장 읽기·고치기·진행(화면 없음). 보석광산·하늘길과 같은 「다시 읽고 적용 + 깨지면 백업」 방식
import { OFFICERS, ROSTER_START, CLASSES, SOLDIERS, PROMO_NEED, reaches } from './data/units.js';
import { ITEMS, BAG_MAX, POUCH_MAX, EQ_SLOTS, sellPrice, fitsCls, forgeNext } from './data/items.js';
import { BATTLES, JOINS, JOINS_WEI, PART_ENDS, LEAVES, INHERIT, MAIN_END, FORK_CH } from './data/battles.js';
import { TOWNS, questById } from './data/towns.js';
import { statsOf, rosterAfter, RULE_VER, TERRAIN, makeBattle, leadOf, replayMap, replayWin, deployList, powOf, EASE_MAX, judge } from './rules.js';
import { fieldOk } from './field.js';

export const SAVE_KEY = 'srsg.v1';
export const SAVE_VER = 12; // v2.4: 길(route)·관우 생존(guan)·갈림길 단계(fork)·ch 51~58 — 옛 앱(11)은 v12를 읽기 전용으로. // v2.2: 전투 중 설득(joined)·일기토 레벨(bonusLv)·새 장수 — 옛 앱(10)은 v11을 읽기 전용으로.          // v2.1: 훈련장(step 'train')·2회차(cycle) — 옛 앱(9)은 v10을 읽기 전용으로. v2.0: 강화 물건 key(sword2+1)·명품 — 옛 앱(8)은 v9를 읽기 전용으로. v1.9: 주막 명장·관평·주창 — 옛 앱(7)은 v8을 읽기 전용으로. v1.8: 5부 강유·왕평·마대 — 옛 앱(6)은 v7을 읽기 전용으로. v1.7: 4부 장수 떠남·관흥·장포(⑤ v1.7 #21) — 옛 앱(5)은 v6을 읽기 전용으로. v1.6: 3부 새 장수·물건(⑤ v1.6 #12) — 옛 앱(4)은 v5를 읽기 전용으로. v1.5: 2부 새 장수·부 끝(⑤ v1.5 #13) — 옛 앱(3)은 v4를 읽기 전용으로 연다. v1.4: 3단계 병과·새 장수(⑤ v1.4 #2) — 옛 앱(2)은 v3을 읽기 전용으로 연다. v1.1: 소지품·보물칸·마을 기록
export const SLOTS = 3;
export const NAME_MAX = 6;
const GOLD_MAX = 1e7;
export const STEPS = ['pre', 'town', 'prep', 'battle', 'post', 'end', 'train', 'fork'];
export const TRAIN_DIV = 3, CYCLE_MAX = 9, CYCLE_LV = 5;   // v2.1: 훈련 돈 1/3, 회차 최대 9, 회차마다 적 레벨 +5
export const cycleAdd = (sl) => Math.min(30, CYCLE_LV * (((sl && sl.cycle) || 1) - 1));
const STARTERS = ['liubei', 'guanyu', 'zhangfei'];

export function defaultSave() { return { v: SAVE_VER, sound: true, music: true, duel: true, last: -1, slots: Array(SLOTS).fill(null) }; }
export function newId() { return Math.random().toString(36).slice(2, 10).padEnd(8, '0'); }
const newOfficer = (k, lv = 1) => ({ lv, exp: 0, cls: OFFICERS[k].cls, eq: {}, items: [] });
export function newSlot(name, diff, id = newId()) {
  const roster = {};
  for (const k of ROSTER_START) { roster[k] = newOfficer(k); roster[k].items = ['herb']; }   // 첫 전투용 상처약 한 개씩
  return { id, name, diff, ch: 0, step: 'pre', gold: 200, bag: {}, roster, picks: ROSTER_START.slice(), battle: null, start: null,
    quest: null, questDone: {}, sold: {}, recruited: {}, talked: {}, report: null, train: null, cycle: 1, ease: 0, route: null, guan: false };
}

// raw → {save, readonly, backup, status}
export function loadSave(raw) {
  try { return loadSave0(raw); } catch { return { save: defaultSave(), readonly: false, backup: true, status: 'broken' }; }   // ⑦ v1.4 #1: 정리 중 뜻밖의 오류도 백업·새로 시작
}
function loadSave0(raw) {
  if (raw == null) return { save: defaultSave(), readonly: false, backup: false, status: 'new' };
  let obj;
  try { obj = JSON.parse(raw); } catch { return { save: defaultSave(), readonly: false, backup: true, status: 'broken' }; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { save: defaultSave(), readonly: false, backup: true, status: 'broken' };
  if (typeof obj.v === 'number' && obj.v > SAVE_VER) return { save: sanitize(obj).save, readonly: true, backup: false, status: 'newer' };
  // v1(v1.0.x) → v2: 정리한 뒤 한 번 옮김. 원문은 백업(⑤ #1·#2)
  if (obj.v === 1) { const r = sanitize(obj); for (const sl of r.save.slots) if (sl) migrateV1(sl); return { save: r.save, readonly: false, backup: true, status: 'migrated' }; }
  // v2(v1.1~v1.3)·v3(v1.4)·v4(v1.5)·v5(v1.6)·v6(v1.7)·v7(v1.8)·v8(v1.9)·v9(v2.0) → v10(cycle 1, train 없음): 모양이 같아 그대로 정리해 읽고 원문은 백업(진행 중 전투는 규칙 버전이 달라 출전 전으로)
  if (obj.v === 2 || obj.v === 3 || obj.v === 4 || obj.v === 5 || obj.v === 6 || obj.v === 7 || obj.v === 8 || obj.v === 9 || obj.v === 10 || obj.v === 11) { const r = sanitize(obj); r.save.v = SAVE_VER; return { save: r.save, readonly: false, backup: true, status: 'migrated' }; }
  if (obj.v !== SAVE_VER) return { save: defaultSave(), readonly: false, backup: true, status: 'broken' };
  const r = sanitize(obj);
  return { save: r.save, readonly: false, backup: r.fixed, status: r.fixed ? 'fixed' : 'ok' };
}
// v1 칸 옮기기(진행 중 전투는 sanitize에서 이미 출전 전으로 되돌려짐 — 전투 ver 2)
export function migrateV1(sl) {
  // 창고 상처약을 유비·관우·장비 순으로 1개씩 소지품에(있는 장수만, 모자라면 거기까지)
  for (const k of STARTERS) {
    if (!sl.roster[k] || !(sl.bag.herb > 0)) continue;
    sl.roster[k].items.push('herb');
    sl.bag.herb -= 1; if (!sl.bag.herb) delete sl.bag.herb;
  }
  // 새 무기 제한에 안 맞는 무기는 창고로(창고가 꽉 차면 그대로 둠, ⑤ #7)
  for (const r of Object.values(sl.roster)) {
    const w = r.eq.weapon;
    if (w && !fitsCls(w, r.cls) && (sl.bag[w] || 0) < BAG_MAX) { sl.bag[w] = (sl.bag[w] || 0) + 1; delete r.eq.weapon; }
  }
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
function cleanBag(b, bad) {
  const out = {};
  if (!isObj(b)) { bad(); return out; }
  for (const [k, n] of Object.entries(b)) { if (ITEMS[k] && isInt(n, 0, BAG_MAX)) { if (n) out[k] = n; } else bad(); }
  return out;
}
function cleanItems(a, bad) {
  if (a === undefined) return [];
  if (!Array.isArray(a)) { bad(); return []; }
  const out = a.filter((k) => ITEMS[k] && ITEMS[k].kind === 'tool');
  if (out.length !== a.length || out.length > POUCH_MAX) bad();
  return out.slice(0, POUCH_MAX);
}
function cleanRoster(r, bad) {
  const out = {};
  if (!isObj(r)) { bad(); return null; }
  for (const [k, v] of Object.entries(r)) {
    const o = OFFICERS[k];
    if (!o || !isObj(v)) { bad(); continue; }
    const lv0 = isInt(v.lv, 1, 30) ? v.lv : 1;
    const cls = clsOk(o.cls, v.cls, lv0) ? v.cls : (bad(), o.cls);
    const eq = {};
    if (isObj(v.eq)) {
      for (const s of EQ_SLOTS) {
        const it = v.eq[s];
        if (it && ITEMS[it] && ITEMS[it].kind === s) eq[s] = it; else if (it) bad();
      }
    } else bad();
    out[k] = { lv: isInt(v.lv, 1, 30) ? v.lv : (bad(), 1), exp: isInt(v.exp, 0, 99) ? v.exp : (bad(), 0), cls, eq, items: cleanItems(v.items, bad) };
  }
  return out;   // 꼭 있어야 할 장수 되살림·떠난 장수 정리는 settleRoster(⑤ v1.7 #2·#3)
}
// ---------- 장수 떠남·이어받기(v1.7, ⑤ v1.7 #1~#9) ----------
const LEAVE_CH = {};   // 장수 → 그 ch부터 없음
for (const [c, ks] of Object.entries(LEAVES)) for (const k of ks) LEAVE_CH[k] = +c;
const chTable = (J) => { const t = {}; for (const [c, ks] of Object.entries(J)) for (const k of ks) t[k] = +c; return t; };
const JOIN_MAIN = chTable(JOINS), JOIN_WEI = chTable(JOINS_WEI);   // 장수 → 합류하는 ch(길별, ⑤ v2.4 #2·#10)
const WEI = 'wei';
const joinsOf = (route) => (route === WEI ? JOINS_WEI : JOINS);
const joinChOf = (route) => (route === WEI ? JOIN_WEI : JOIN_MAIN);
// 길별로 지난 전투·남은 전투(⑤ v2.4 #11·#15): 위 정벌 길은 0~31 다음 50~57, 원래 길은 0~49
export const isPlayed = (sl, i) => isInt(i, 0, sl.ch - 1) && (sl.route !== WEI || i < FORK_CH || i >= MAIN_END);
export const isFinal = (sl) => sl.step === 'end' && (sl.ch === MAIN_END || sl.ch === BATTLES.length);
export const chNo = (ch) => (ch >= MAIN_END ? ch - MAIN_END + FORK_CH : ch) + 1;      // 화면에 보이는 장 번호(위 정벌 길은 33장부터)
// 그 저장 단계에서 합류·떠남이 끝난 ch: 앞 이야기(pre)는 아직 그 장 합류 전(부 끝 다음 pre는 nextPart가 이미 함)
export const doneCh = (ch, step, route = null) => step === 'fork' || (step === 'pre' && !isEndCh(ch, route)) ? ch - 1 : ch;
export const goneBy = (k, done, route = null) => route !== WEI && LEAVE_CH[k] !== undefined && LEAVE_CH[k] <= done;
// 꼭 있어야 할 장수(⑤ v1.7 #8): 세 형제 ∪ 지금 ch부터 남은 전투의 lead·party 중 합류한 장수 ∪ 이어받는 자식 − 떠난 장수
export function needOfficers(ch, done, route = null) {
  const JOIN_CH = joinChOf(route);
  const need = new Set(STARTERS);
  for (const B of route === WEI ? BATTLES.slice(ch) : BATTLES.slice(ch, MAIN_END)) for (const k of [leadOf(B), ...(B.party || [])]) if (JOIN_CH[k] === undefined || JOIN_CH[k] <= done) need.add(k);
  for (const c of Object.keys(INHERIT)) if (JOIN_CH[c] <= done) need.add(c);
  return [...need].filter((k) => OFFICERS[k] && !goneBy(k, done, route));
}
const minLv0 = (ro) => { const v = Object.values(ro); return v.length ? Math.max(1, Math.min(...v.map((r) => r.lv))) : 1; };
// 자식 만들기(⑤ v1.7 #9): 부모가 있으면 레벨·병과(닿을 때만) 이어받기, 경험치·장비·소지품은 안 받음
function makeChild(ro, k, ch) {
  const par = ro[INHERIT[k]];
  const lv = par ? par.lv : Math.max(minLv0(ro), JOIN_LV[ch] || 1);
  const o = newOfficer(k, lv);
  if (par && clsOk(OFFICERS[k].cls, par.cls, lv)) o.cls = par.cls;
  return o;
}
// 떠나는 장수들의 장비·소지품을 key별로 더해 창고에 한 번에(⑤ v1.7 #6), roster·picks에서 지움
function leaveOfficers(sl, keys) {
  const give = {};
  for (const k of keys) {
    const r = sl.roster[k];
    if (!r) continue;
    for (const it of [...Object.values(r.eq || {}), ...(r.items || [])]) if (it) give[it] = (give[it] || 0) + 1;
    delete sl.roster[k];
  }
  sl.picks = (sl.picks || []).filter((k) => sl.roster[k]);
  return addToBag(sl, give);
}
// 저장 정리(⑤ v1.7 #2·#3·#5): 빠진 자식 → 떠난 장수 반환·삭제 → 필수 장수 되살림 → picks. 바뀌면 bad()
export function settleRoster(sl, bad = () => {}) {
  const route = sl.route || null, done = doneCh(sl.ch, sl.step, route);
  for (const [c, ks] of Object.entries(joinsOf(route))) {
    if (+c > done) continue;
    for (const k of ks) if (INHERIT[k] && !sl.roster[k] && OFFICERS[k]) { bad(); sl.roster[k] = makeChild(sl.roster, k, +c); }
  }
  const gone = Object.keys(sl.roster).filter((k) => goneBy(k, done, route));
  if (gone.length) { bad(); leaveOfficers(sl, gone); }
  const lv = minLv0(sl.roster);
  for (const k of needOfficers(sl.ch, done, route)) if (!sl.roster[k]) { bad(); sl.roster[k] = newOfficer(k, Math.max(lv, JOIN_LV[joinChOf(route)[k]] || 1)); }   // ⑤ v1.8 #2
  sl.picks = (sl.picks || []).filter((k) => sl.roster[k]);   // 예전처럼 picks 거르기는 고침으로 세지 않음
}
const cleanFlags = (o, bad) => {
  const out = {};
  if (o === undefined) return out;
  if (!isObj(o)) { bad(); return out; }
  for (const [k, v] of Object.entries(o)) if (v === true && k.length < 40) out[k] = true; else bad();
  return out;
};
const cleanGive = (g) => isObj(g) && isInt(g.gold, 0, GOLD_MAX) && isObj(g.items) && Object.entries(g.items).every(([k, n]) => ITEMS[k] && isInt(n, 1, 999));
function cleanReport(r) {
  if (!isObj(r) || !cleanGive(r.reward) || !cleanGive(r.loot) || !isInt(r.conv, 0, GOLD_MAX)) return null;
  if (r.quest !== null && !(isObj(r.quest) && questById(r.quest.id) && typeof r.quest.ok === 'boolean')) return null;
  const party = Array.isArray(r.party) ? r.party.filter((k) => typeof k === 'string' && OFFICERS[k]) : undefined;
  const joined = Array.isArray(r.joined) ? r.joined.filter((k) => typeof k === 'string' && OFFICERS[k]) : [];
  const gone = Array.isArray(r.gone) ? r.gone.filter((k) => typeof k === 'string' && OFFICERS[k]) : [];   // v2.4 이 전투에서 잃은 장수(방통)
  return JSON.parse(JSON.stringify({ reward: r.reward, loot: r.loot, conv: r.conv, quest: r.quest, joined, gone, party }));
}
// v2.1 훈련 결과 보고(마을 단계): 전투 번호·받은 돈·출전자
function cleanTrainRep(r, sl) {
  if (!isObj(r) || !isPlayed(sl, r.train) || !isInt(r.gold, 0, GOLD_MAX) || !Array.isArray(r.party)) return null;
  return { train: r.train, gold: r.gold, party: r.party.filter((k) => typeof k === 'string' && sl.roster[k]) };
}
// v2.1 훈련 적 레벨 하한: 출전 장수 평균(버림) − 2, 최소 1(⑤ v2.1 #20)
export function trainLvMin(roster, keys) {
  const lv = keys.map((k) => (roster[k] ? roster[k].lv : 1));
  return lv.length ? Math.max(1, Math.floor(lv.reduce((a, b) => a + b, 0) / lv.length) - 2) : 1;
}
// v2.1(⑤ v2.1 #1~#3): 훈련 저장 정리 — 장수 합류·떠남은 지금 장(sl.ch, 마을) 기준, 전투 검사는 sl.train 기준.
// 기대값(train·lvMin·lvAdd)은 저장된 전투가 아니라 슬롯·start에서 다시 셈. 못 살리면 start로(없으면 지금 상태로) 마을
function sanitizeTrain(sl, p, bad) {
  let dirty = false;
  const i = isPlayed(sl, p.train) ? p.train : null;
  const sr = isObj(p.start) ? cleanRoster(p.start.roster, () => { dirty = true; }) : null;
  const sb = isObj(p.start) ? cleanBag(p.start.bag, () => { dirty = true; }) : null;
  let ok = i !== null && !!sr && !dirty && isObj(p.start.bag) && isInt(p.start.gold, 0, GOLD_MAX) && !Object.keys(sr).some((k) => goneBy(k, sl.ch, sl.route));
  if (ok) {
    const t = { ch: sl.ch, route: sl.route, step: 'town', roster: sr, picks: [], bag: {}, gold: 0 };
    settleRoster(t, () => { ok = false; });          // 훈련 start는 이미 정리된 마을 roster여야 함
  }
  const b = p.battle;
  if (ok && isObj(b) && Array.isArray(b.units)) {
    const keys = b.units.filter((u) => isObj(u) && u.side === 'p').map((u) => u.key);
    const want = { train: i, lvMin: trainLvMin(sr, keys), lvAdd: cycleAdd(sl) };
    ok = keys.every((k) => sr[k]) && battleOk(b, i, want);
  } else ok = false;
  if (ok) { sl.train = i; sl.start = { roster: sr, bag: sb, gold: p.start.gold }; sl.battle = b; return; }
  bad();
  if (sr && !dirty && isObj(p.start.bag) && isInt(p.start.gold, 0, GOLD_MAX)) { sl.roster = sr; sl.bag = sb; sl.gold = p.start.gold; }
  settleRoster(sl, bad);
  sl.battle = null; sl.start = null; sl.train = null; sl.report = null; sl.step = 'town';
}
// 승리 조건 모양 확인(⑦ #3): 종류마다 필요한 값이 있는지, any는 안쪽까지
function winOk(w, H, W, depth = 0) {
  if (!isObj(w) || depth > 2) return false;
  if (w.type === 'rout') return true;
  if (w.type === 'boss') return Array.isArray(w.bosses) && w.bosses.length > 0 && w.bosses.every((b) => typeof b === 'string');
  if (w.type === 'hold') return isInt(w.turns, 1, 999);
  if (w.type === 'escape') return isInt(w.x, 0, W - 1) && isInt(w.y, 0, H - 1);
  if (w.type === 'any') return Array.isArray(w.list) && w.list.length > 0 && w.list.every((x) => winOk(x, H, W, depth + 1));
  if (w.type === 'left') return Array.isArray(w.uids) && w.uids.length > 0 && w.uids.every((u) => typeof u === 'string') && new Set(w.uids).size === w.uids.length;
  return false;
}
// 병과 검사(⑤ v1.4 #17): 처음 병과에서 next로 닿고, 그 단계 레벨 조건을 채움
export function clsOk(base, cls, lv) {
  if (!CLASSES[cls] || !reaches(base, cls)) return false;
  const need = PROMO_NEED[CLASSES[cls].tier];
  return !need || CLASSES[cls].tier <= CLASSES[base].tier || lv >= need.lv;
}
const isEndCh = (ch, route = null) => (route === WEI ? ch === BATTLES.length : ch <= MAIN_END && PART_ENDS.includes(ch));
const FX_KEYS = { guard: (x) => x === 0.5, atk: (x) => x === 1.2, confuse: (x) => x === true, watch: (x) => x === 1 || x === 2, shock: (x) => x === true, slow: (x) => x === true, arrow: (x) => x === true };   // v2.8
const fxOk = (f) => f === undefined || (isObj(f) && Object.entries(f).every(([k, x]) => Object.hasOwn(FX_KEYS, k) && FX_KEYS[k](x)));   // ⑦ v1.4 #1: __proto__ 같은 키 막기
const isBool = (x) => x === true || x === false;
// 진행 중 전투 상태: 모양만 확인, 전투 지도 버전이 다르면 버림(⑤ #4 — 그 전투 처음부터)
// ⑦ #5: 지도 크기·지형, 장수 종류·병과·자리, 승리 조건·가방까지 확인
// v2.1 want: { train, lvMin, lvAdd } — 슬롯에서 센 기대값(없으면 이야기 1회차: 셋 다 없어야 함)
export function battleOk(b, ch, want = {}) {
  const B = BATTLES[ch];
  if (!isObj(b) || (b.train ?? null) !== (want.train ?? null) || (b.lvMin || 0) !== (want.lvMin || 0) || (b.lvAdd || 0) !== (want.lvAdd || 0)) return false;
  if (b.lvMin !== undefined && !isInt(b.lvMin, 1, 30)) return false;
  if (b.lvAdd !== undefined && !isInt(b.lvAdd, 1, 30)) return false;
  if ((b.ease || 0) !== (want.ease || 0) || (b.ease !== undefined && !isInt(b.ease, 1, EASE_MAX))) return false;   // v2.2 꺾인 기세
  if (!B || b.id !== B.id || b.ver !== B.ver || b.rv !== RULE_VER || !Array.isArray(b.units) || !b.units.length || !Array.isArray(b.map)) return false;
  if (!isInt(b.turn, 1, 999) || !['p', 'a', 'e'].includes(b.phase) || !['easy', 'normal'].includes(b.diff)) return false;
  if (!Array.isArray(b.fired) || !b.fired.every((f) => typeof f === 'string')) return false;
  // v1.6(⑤ #1~#3): 지도 = 자료 지도에 일어난 사건(fired 순서)의 칸 바꾸기를 적용한 것과 같아야 함
  // ⑤ v1.7 #12: 턴 조건 사건은 그 턴이 된 뒤에만 일어남
  if (b.fired.some((f) => { const e = (B.events || []).find((x) => x.id === f); return e && e.when.turn && e.when.turn > b.turn; })) return false;
  const map = replayMap(B, b.fired);
  if (!map || b.map.length !== map.length || b.map.some((row, y) => row !== map[y])) return false;
  if (!winOk(b.win, B.map.length, B.map[0].length) || !isObj(b.bag) || !isInt(b.next, 1, 9999)) return false;
  // ⑤ v1.6 #10·⑦ #2: 승리 조건 = 자료 조건에 일어난 setWin을 차례로 적용한 마지막 것과 같아야 함
  if (JSON.stringify(replayWin(B, b.fired)) !== JSON.stringify(b.win)) return false;
  if (b.inst !== undefined && typeof b.inst !== 'string') return false;
  // v1.9(⑤ v1.9 #8): 일기토 한 짝들 — 없으면 빈 것, 있으면 자료 짝에서 만든 문자열만·중복 없이
  if (b.duelsDone !== undefined) {
    const okKeys = new Set((B.duels || []).map((d) => `${d.a}>${d.b}`));
    if (!Array.isArray(b.duelsDone) || !b.duelsDone.every((x) => typeof x === 'string' && okKeys.has(x)) || new Set(b.duelsDone).size !== b.duelsDone.length) return false;
  }
  if (b.seq !== undefined && !isInt(b.seq, 0, 1e9)) return false;
  if (b.goal !== undefined && typeof b.goal !== 'string') return false;
  if (!Array.isArray(b.fired) || !b.fired.every((f) => typeof f === 'string')) return false;
  if (!isObj(b.tally) || !isObj(b.tally.kills) || !isInt(b.tally.downs, 0, 999) || !Array.isArray(b.tally.villages)) return false;
  if (!cleanGive(b.loot)) return false;
  if (!fieldOk(b, map)) return false;                                                    // v2.8 날씨·불·화약통
  if (!b.units.every((u) => u.quick === undefined || (u.quick === true && u.moved === true))) return false;
  const H = B.map.length, W = B.map[0].length, uids = new Set();
  const defs = {};   // uid → 자료 정의(처음 유닛 + 이벤트 증원)
  for (const o of B.units) if (o.uid) defs[o.uid] = o;
  for (const e of B.events || []) for (const a of e.do) for (const o of a.spawn || []) if (o.uid) defs[o.uid] = o;
  const ok = b.units.every((u) => isObj(u) && typeof u.uid === 'string' && !uids.has(u.uid) && uids.add(u.uid)
    && (OFFICERS[u.key] || SOLDIERS[u.key]) && CLASSES[u.cls] && ['p', 'e', 'a'].includes(u.side)
    && isInt(u.x, 0, W - 1) && isInt(u.y, 0, H - 1) && isInt(u.hp, 0, 9999) && isInt(u.lv, 1, 30) && isObj(u.eq)
    && Object.entries(u.eq).every(([s, it]) => EQ_SLOTS.includes(s) && ITEMS[it] && ITEMS[it].kind === s)   // ⑦ v2.0 #1: 전투 유닛 장비도(잘못된 강화 단계·칸)
    && isInt(u.sp, 0, 999) && isInt(u.exp, 0, 99) && isBool(u.moved) && isBool(u.done) && isBool(u.out) && fxOk(u.fx)
    && (u.out ? u.hp === 0 : u.hp > 0)
    // ⑦ v1.5 #2: 떠나기·보스·flee는 전투 자료(처음 유닛·증원)와 같아야 함 — 보스는 떠나지 않고, 우리 편은 flee 없음
    && (u.left === undefined || (u.left === true && u.out && u.side === 'e' && (!u.boss || u.joined === true)))
    // v2.2(⑤ v2.2 #5~#7): 설득된 유닛은 자료의 설득 짝에 있고 싸움터를 떠났을 때만, 훈련장에는 없음
    && (u.joined === undefined || (u.joined === true && u.left === true && b.train === undefined && (B.persuade || []).some((d) => d.b === u.uid)))
    && (u.bonusLv === undefined || (u.side === 'p' && b.train === undefined && isInt(u.bonusLv, 1, 29) && u.bonusLv < u.lv))
    && (u.flee === undefined ? !(defs[u.uid] && defs[u.uid].flee) : (u.side === 'e' && !!defs[u.uid] && defs[u.uid].flee === u.flee))
    && (u.pow || 1) === (u.side === 'e' ? powOf(B, b.diff, b.ease) : 1)   // v2.2 적의 기세는 자료 값과 같아야 함
    && u.boss === !!(defs[u.uid] && defs[u.uid].boss)
    // ⑦ v1.4 #2·#3: 우리 편은 단계 레벨까지(clsOk), 설 수 있는 지형, 최대 체력·책략점 이하
    && (u.side === 'p' ? clsOk((OFFICERS[u.key] || SOLDIERS[u.key]).cls, u.cls, u.lv) : reaches((OFFICERS[u.key] || SOLDIERS[u.key]).cls, u.cls))
    && (u.out || (TERRAIN[map[u.y][u.x]][CLASSES[u.cls].walk] > 0 && u.hp <= statsOf(u).hp && u.sp <= statsOf(u).sp))
    && (u.side !== 'p' || (Array.isArray(u.items) && u.items.length <= POUCH_MAX && u.items.every((k) => ITEMS[k] && ITEMS[k].kind === 'tool'))));
  // 레벨 보너스 합 ≤ 일기토 + 설득 횟수
  if (ok && b.units.reduce((a, u) => a + (u.bonusLv || 0), 0) > (b.duelsDone || []).length + b.units.filter((u) => u.joined).length) return false;
  const live = b.units.filter((u) => !u.out).map((u) => `${u.x},${u.y}`);
  // v1.5(⑤ #2): 그 전투의 주인공(lead)이 우리 편에 있어야 함
  return ok && new Set(live).size === live.length && b.lead === leadOf(B) && b.units.some((u) => u.key === b.lead && u.side === 'p');
}
function sanitize(obj) {
  const s = defaultSave();
  let fixed = false;
  const bad = () => { fixed = true; };
  if (typeof obj.sound === 'boolean') s.sound = obj.sound; else bad();
  s.music = obj.music !== false;             // v2.6 배경음악(없으면 켜짐)
  if (typeof obj.duel === 'boolean') s.duel = obj.duel; else if (obj.duel !== undefined) bad();
  const arr = Array.isArray(obj.slots) ? obj.slots : (bad(), []);
  const ids = new Set(), names = new Set();
  for (let i = 0; i < SLOTS; i++) {
    const p = arr[i];
    if (p == null) continue;
    if (!isObj(p)) { bad(); continue; }
    const name = typeof p.name === 'string' ? [...p.name.trim()].slice(0, NAME_MAX).join('') : '';
    if (!name || names.has(name) || name !== p.name) { bad(); if (!name || names.has(name)) continue; }
    const id = typeof p.id === 'string' && /^[a-z0-9]{8}$/.test(p.id) && !ids.has(p.id) ? p.id : (bad(), newId());
    const sl = newSlot(name, p.diff === 'easy' ? 'easy' : 'normal', id);
    if (!['easy', 'normal'].includes(p.diff)) bad();
    sl.ch = isInt(p.ch, 0, BATTLES.length) ? p.ch : (bad(), 0);
    sl.step = STEPS.includes(p.step) ? p.step : (bad(), 'pre');
    // ch·step(⑤ v1.5 #12): 'end'는 부 끝(PART_ENDS)에서만, 마지막(ch = 전투 수)은 늘 'end'. 그 밖의 'end'는 그 장 앞 이야기로
    // v2.4 길(⑤ v2.4 #12·#13): 'wei'는 ch 50~58에서만, 'wu'는 32~50에서만. 길이 안 맞는 51~58은 원래 이야기 완결로
    sl.route = p.route === WEI && sl.ch >= MAIN_END ? WEI : p.route === 'wu' && sl.ch >= FORK_CH && sl.ch <= MAIN_END ? 'wu' : (p.route != null && bad(), null);
    if (sl.route !== WEI && sl.ch > MAIN_END) { bad(); sl.ch = MAIN_END; sl.step = 'end'; }
    sl.guan = p.guan === true && sl.route === null && ((sl.ch === FORK_CH - 1 && sl.step === 'post') || (sl.ch === FORK_CH && sl.step === 'fork'));
    if (!!p.guan !== sl.guan) bad();
    if (sl.step === 'fork' && !sl.guan) { bad(); sl.step = 'pre'; }
    if (sl.ch === (sl.route === WEI ? BATTLES.length : MAIN_END) && sl.step !== 'end') { bad(); sl.step = 'end'; }
    if (sl.step === 'end' && !isEndCh(sl.ch, sl.route)) { bad(); sl.step = 'pre'; }
    if (sl.ch === 0 && sl.step === 'town') { bad(); sl.step = 'prep'; }       // 1장 앞에는 마을이 없음
    sl.ease = isInt(p.ease, 0, EASE_MAX) ? p.ease : (p.ease !== undefined && bad(), 0);   // v2.2 이 전투에서 진 횟수(적의 기세)
    sl.cycle = isInt(p.cycle, 1, CYCLE_MAX) ? p.cycle : (p.cycle !== undefined && bad(), 1);   // v2.1 회차(없으면 1)
    if (sl.step === 'train' && !TOWNS[sl.ch]) { bad(); sl.step = 'prep'; }   // ⑤ v2.1 #8: 훈련은 마을이 있는 장에서만
    sl.gold = isInt(p.gold, 0, GOLD_MAX) ? p.gold : (bad(), 0);
    sl.bag = cleanBag(p.bag, bad);
    const ro = cleanRoster(p.roster, bad);
    sl.roster = ro || (bad(), {});            // ⑤ v1.7 #3: 깨졌으면 기본 세 형제가 아니라 빈 roster에서 필요한 장수만
    sl.picks = Array.isArray(p.picks) ? p.picks.filter((k) => sl.roster[k]) : (bad(), Object.keys(sl.roster));
    settleRoster(sl, bad);                    // v1.7: 떠난 장수 정리·자식·필수 장수(⑤ v1.7 #2·#8)
    sl.questDone = cleanFlags(p.questDone, bad);
    sl.sold = cleanFlags(p.sold, bad);
    sl.recruited = cleanFlags(p.recruited, bad);
    sl.talked = cleanFlags(p.talked, bad);
    if (p.quest == null) sl.quest = null;
    else if (isObj(p.quest) && questById(p.quest.id) && isInt(p.quest.ch, 1, BATTLES.length - 1) && !sl.questDone[p.quest.id]) sl.quest = { id: p.quest.id, ch: p.quest.ch };
    else { bad(); sl.quest = null; }
    sl.report = sl.step === 'post' && p.report != null ? cleanReport(p.report) : null;
    if (p.report != null && sl.step === 'post' && !sl.report) bad();
    if (sl.step === 'town' && p.report != null) { sl.report = cleanTrainRep(p.report, sl); if (!sl.report) bad(); }   // ⑤ v2.1 #6: 훈련 결과(아직 안 본 것)
    if (sl.step === 'train') sanitizeTrain(sl, p, bad);
    if (sl.step === 'battle') {
      // ⑤ v1.7 #4: start는 고침 없이 깨끗할 때만(장비·가방 손댐 없음, 떠난 장수 없음). 빠진 필수 장수는 되돌린 뒤 settleRoster가 채움
      let dirty = false;
      const sr = isObj(p.start) ? cleanRoster(p.start.roster, () => { dirty = true; }) : null;
      const sb = isObj(p.start) ? cleanBag(p.start.bag, () => { dirty = true; }) : null;
      let startOk = !!sr && !dirty && isObj(p.start.bag) && isInt(p.start.gold, 0, GOLD_MAX);
      if (startOk && Object.keys(sr).some((k) => goneBy(k, sl.ch, sl.route))) startOk = false;   // 떠난 장수가 든 start는 받지 않음
      if (startOk) {
        // ⑦ v1.7 #1: start에도 필수 장수(주인공 등)를 채움 — 지고 되돌아가도 다시 출전할 수 있게
        const t = { ch: sl.ch, route: sl.route, step: 'prep', roster: sr, picks: [], bag: {}, gold: 0 };
        settleRoster(t, bad);
        sl.start = { roster: t.roster, bag: sb, gold: p.start.gold };
      }
      // ⑦ v1.5 #3: 시작 상태(start)가 없으면 지거나 다시 할 때 돌아갈 곳이 없으니 전투도 받지 않음(출전 준비로)
      if (startOk && p.battle && battleOk(p.battle, sl.ch, { lvAdd: cycleAdd(sl), ease: sl.ease })) sl.battle = p.battle;
      else { bad(); sl.battle = null; }
      // ⑦ #5: 전투를 못 살리면 출전 전 상태로 되돌려 다시 출전할 수 있게
      if (!sl.battle && sl.start) { sl.roster = sl.start.roster; sl.bag = sl.start.bag; sl.gold = sl.start.gold; settleRoster(sl, bad); }   // 되돌린 뒤 필수 장수·picks 다시(⑤ v1.7 #4)
      if (!sl.battle) { sl.step = sl.ch === 0 ? 'pre' : 'prep'; sl.start = null; }
    }
    ids.add(id); names.add(name);
    s.slots[i] = sl;
  }
  if (isInt(obj.last, -1, SLOTS - 1) && (obj.last === -1 || s.slots[obj.last])) s.last = obj.last; else bad();
  return { save: s, fixed };
}

// 저장 바꾸기 한 번: 저장소의 지금 원문 위에 작업 적용(보석 광산과 같은 방식)
export function applyOp(nowRaw, lastRaw, mem, op) {
  let base = mem, backupRaw = null, fresh = false;
  // ⑦ #4: 다른 곳에서 기록이 지워졌으면 지워진 상태 위에 적용(옛 기록을 되살리지 않음)
  if (nowRaw == null && lastRaw != null) { base = defaultSave(); fresh = true; }
  else if (nowRaw != null && nowRaw !== lastRaw) {
    const r = loadSave(nowRaw);
    if (r.status === 'newer') return { status: 'newer' };
    if (r.backup) backupRaw = nowRaw;
    if (r.status !== 'broken') { base = r.save; fresh = true; }
  }
  const next = JSON.parse(JSON.stringify(base));
  if (op(next) === false) return { status: 'refused', base, fresh: fresh && !backupRaw };
  return { status: 'ok', next, txt: JSON.stringify(next), backupRaw };
}
export function checkName(save, name, exceptIdx = -1) {
  const t = (name || '').trim();
  if (!t) return '이름을 적어 주세요';
  if ([...t].length > NAME_MAX) return `이름은 ${NAME_MAX}글자까지예요`;
  if (save.slots.some((p, i) => p && i !== exceptIdx && p.name === t)) return '같은 이름이 있어요';
  return null;
}
export const slotOf = (save, id) => save.slots.findIndex((p) => p && p.id === id);

// ---------- 진행 (모두 slot을 바꿈, 실패하면 false. 작업 안에서 단계·돈·재고를 다시 확인 — ⑤ #5) ----------
const minLv = (sl) => minLv0(sl.roster);
// 정비에 들어갈 때(또는 부 끝): 새 장수 합류(두 번 해도 한 번). 레벨 = max(가장 낮은 레벨, JOIN_LV)
const JOIN_LV = { 11: 12, 12: 13, 20: 18, 23: 22, 25: 23, 32: 26, 40: 28, 41: 29, 50: 26, 53: 28 };
// v1.7(⑤ v1.7 #1): 단계를 보지 않고 「합류(자식은 부모 이어받기) → 그 ch까지의 떠남」. 두 번 해도 한 번
export function joinOfficers(sl) {
  const lv = Math.max(minLv(sl), JOIN_LV[sl.ch] || 0);
  for (const k of joinsOf(sl.route)[sl.ch] || []) {
    if (sl.roster[k]) continue;
    sl.roster[k] = INHERIT[k] ? makeChild(sl.roster, k, sl.ch) : newOfficer(k, lv);
    if (!sl.picks.includes(k)) sl.picks.push(k);
  }
  const gone = Object.keys(sl.roster).filter((k) => goneBy(k, sl.ch, sl.route));
  if (gone.length) leaveOfficers(sl, gone);
}
export const townOf = (sl) => (sl.ch >= 1 && TOWNS[sl.ch]) || null;
export function storyDone(sl) {   // 앞 이야기 끝 → 마을(첫 전투는 마을 없이 바로 전투 준비)
  if (sl.step !== 'pre') return false;
  joinOfficers(sl);
  sl.step = townOf(sl) ? 'town' : 'prep';
  return true;
}
export function townDone(sl) { if (sl.step !== 'town') return false; sl.step = 'prep'; sl.report = null; return true; }
export function backToTown(sl) { if (sl.step !== 'prep' || !townOf(sl)) return false; sl.step = 'town'; return true; }

// 창고에 넣기: 20개를 넘는 몫은 판 값으로 돈에 더함(⑤ #18). 돌려줌: 돈으로 바꾼 액수
export function addToBag(sl, items) {
  let conv = 0;
  for (const [k, n] of Object.entries(items || {})) {
    if (!ITEMS[k] || !(n > 0)) continue;
    const room = BAG_MAX - (sl.bag[k] || 0), put = Math.max(0, Math.min(room, n));
    if (put) sl.bag[k] = (sl.bag[k] || 0) + put;
    conv += (n - put) * sellPrice(k);
  }
  sl.gold = Math.min(GOLD_MAX, sl.gold + conv);
  return conv;
}
const takeBag = (sl, k) => { sl.bag[k] -= 1; if (!sl.bag[k]) delete sl.bag[k]; };
const inTown = (sl) => sl.step === 'town' && townOf(sl);
export function buyItem(sl, item) {
  const T = inTown(sl), I = ITEMS[item];
  if (!T || !I || !T.shop.includes(item) || sl.gold < I.price || (sl.bag[item] || 0) >= BAG_MAX) return false;
  sl.gold -= I.price; sl.bag[item] = (sl.bag[item] || 0) + 1;
  return true;
}
export function sellItem(sl, item) {
  if (!inTown(sl) || !ITEMS[item] || !(sl.bag[item] > 0)) return false;
  takeBag(sl, item); sl.gold = Math.min(GOLD_MAX, sl.gold + sellPrice(item));
  return true;
}
export const peddlerKey = (ch, item) => `${ch}:peddler:${item}`;
export function buyPeddler(sl, item) {
  const T = inTown(sl), I = ITEMS[item], key = peddlerKey(sl.ch, item);
  if (!T || !I || !T.peddler || !T.peddler.includes(item) || sl.sold[key] || sl.gold < I.price || (sl.bag[item] || 0) >= BAG_MAX) return false;
  sl.gold -= I.price; sl.bag[item] = (sl.bag[item] || 0) + 1; sl.sold[key] = true;
  return true;
}
export function recruit(sl, key) {
  const T = inTown(sl), r = T && T.recruit.find((x) => x.key === key);
  if (!r || !OFFICERS[key] || sl.recruited[key] || sl.roster[key] || sl.gold < r.price) return false;
  sl.gold -= r.price; sl.roster[key] = newOfficer(key, Math.min(30, Math.max(minLv(sl), r.lv || 1))); sl.recruited[key] = true;   // v1.9: 이름 있는 장수는 레벨 하한(⑤ v1.9 #15)
  return true;
}
export function takeQuest(sl, id) {
  const T = inTown(sl), q = T && T.quests.find((x) => x.id === id);
  if (!q || sl.questDone[id] || (sl.quest && sl.quest.id === id)) return false;
  sl.quest = { id, ch: sl.ch };                 // 한 번에 하나(새로 받으면 바뀜)
  return true;
}
export function talkFolk(sl) {
  const T = inTown(sl), key = String(sl.ch);
  if (!T || sl.talked[key]) return false;
  sl.talked[key] = true; addToBag(sl, T.folk.gift);
  return true;
}

// ---------- 장수 화면(마을·출전 준비에서만, 전투 중엔 못 바꿈) ----------
const gearOk = (sl) => sl.step === 'town' || sl.step === 'prep';
// expect: 빼기(item=null)일 때 화면에서 고른 물건 — 그 사이 바뀌었으면 거절(⑦ #2)
export function equip(sl, key, slotName, item, expect) {
  const r = sl.roster[key];
  if (!gearOk(sl) || !r || !EQ_SLOTS.includes(slotName)) return false;
  if (item && (!ITEMS[item] || ITEMS[item].kind !== slotName || !(sl.bag[item] > 0) || !fitsCls(item, r.cls))) return false;
  const old = r.eq[slotName];
  if (!item && (!old || (expect !== undefined && old !== expect))) return false;
  if (old) { if ((sl.bag[old] || 0) >= BAG_MAX && old !== item) return false; sl.bag[old] = (sl.bag[old] || 0) + 1; }
  if (item) { takeBag(sl, item); r.eq[slotName] = item; } else delete r.eq[slotName];
  return true;
}
export function toPouch(sl, key, item) {
  const r = sl.roster[key];
  if (!gearOk(sl) || !r || !ITEMS[item] || ITEMS[item].kind !== 'tool' || !(sl.bag[item] > 0) || r.items.length >= POUCH_MAX) return false;
  takeBag(sl, item); r.items.push(item);
  return true;
}
export function fromPouch(sl, key, idx, expect) {
  const r = sl.roster[key], item = r && r.items[idx];
  if (!gearOk(sl) || !item || (expect !== undefined && item !== expect) || (sl.bag[item] || 0) >= BAG_MAX) return false;
  r.items.splice(idx, 1); sl.bag[item] = (sl.bag[item] || 0) + 1;
  return true;
}
// 대장간 강화(v2.0): 마을에서만, 그 장수가 끼고 있는 무기·갑옷을 다음 단계로(돈이 모자라거나 +5면 거절, 아무것도 안 바뀜)
// expect: 화면에서 본 물건 key — 그 사이 바뀌었으면 거절(⑤ v2.0 #3, 연타·다른 창)
export function forge(sl, key, slotName, expect) {
  const r = sl.roster[key];
  if (!inTown(sl) || !r || (slotName !== 'weapon' && slotName !== 'armor') || (expect !== undefined && r.eq[slotName] !== expect)) return false;
  const nx = r.eq[slotName] && forgeNext(r.eq[slotName]);
  if (!nx || !ITEMS[nx.key] || sl.gold < nx.cost) return false;
  sl.gold -= nx.cost; r.eq[slotName] = nx.key;
  return true;
}
// 전직(v1.4): 다음 단계가 있고 그 단계 레벨·물건(2단계 Lv10+인수, 3단계 Lv20+병부)이 있을 때
export function promoNeed(cls) { const n = CLASSES[cls] && CLASSES[cls].next; return n ? { to: n, ...PROMO_NEED[CLASSES[n].tier] } : null; }
export function promote(sl, key) {
  const r = sl.roster[key], need = r && promoNeed(r.cls);
  if (!gearOk(sl) || !need || r.lv < need.lv || !(sl.bag[need.item] > 0)) return false;
  r.cls = need.to; takeBag(sl, need.item);
  return true;
}

// ---------- 전투 ----------
// 출전: 시작 복사본을 먼저 저장(⑤ #4) + 진행 중 전투 상태
export function beginBattle(sl, st) {
  if (sl.step !== 'prep') return false;
  sl.start = { roster: JSON.parse(JSON.stringify(sl.roster)), bag: { ...sl.bag }, gold: sl.gold };
  st.inst = st.inst || newId(); st.seq = 0;        // ⑦ #3: 출전마다 고유 번호 + 행동 순번
  sl.battle = st; sl.step = 'battle';
  return true;
}
// 같은 출전(inst)의 더 새 순번(seq)만 받음 — 다른 창·옛 재시도가 최신 진행을 덮지 않게(⑦ #2·#3)
const sameBattle = (sl, st, step = 'battle') => sl.step === step && sl.battle && sl.battle.id === st.id && sl.battle.inst === st.inst;
export function saveBattle(sl, st) {
  if (!(sameBattle(sl, st) || sameBattle(sl, st, 'train')) || !((st.seq || 0) > (sl.battle.seq || 0))) return false;
  sl.battle = st; return true;
}
// 의뢰 판정(⑤ #12): 그 장의 전투를 이겼을 때만
export function questOk(q, st) {
  const t = st.tally || { kills: {}, downs: 0, villages: [] };
  if (q.kind === 'kill') {
    const n = q.key === 'any' ? Object.entries(t.kills).filter(([k]) => k[0] !== '@').reduce((a, [, v]) => a + v, 0) : q.cls ? t.kills['@' + q.cls] || 0 : t.kills[q.key] || 0;
    return n >= q.n;
  }
  if (q.kind === 'noDown') return t.downs === 0;
  if (q.kind === 'turns') return st.turn <= q.n;
  if (q.kind === 'use') return st.units.some((u) => u.side === 'p' && u.key === q.key);
  if (q.kind === 'village') return t.villages.length >= q.n;
  return false;
}
// 승리 확정: 경험치·소지품·고정 보상·전투 중 받은 것·의뢰 보상·다음 화면을 한 번에(⑤ #3·#4). 같은 전투를 두 번 넣지 않음
export function winBattle(sl, st) {
  if (!sameBattle(sl, st) || BATTLES[sl.ch].id !== st.id || (st.seq || 0) < (sl.battle.seq || 0)) return false;
  const B = BATTLES[sl.ch];
  sl.roster = rosterAfter(st, sl.roster, { items: true });
  // v2.2 설득한 적장이 동료로(⑤ v2.2 #13·#14): 새 장수로 만들고(장비 없음) 출전 후보에 넣음. 이미 있으면 그대로
  const joined = [];
  for (const u of st.units) {
    if (!u.joined || !OFFICERS[u.key] || sl.roster[u.key] || goneBy(u.key, sl.ch, sl.route)) continue;
    sl.roster[u.key] = newOfficer(u.key, Math.min(30, Math.max(minLv(sl), u.lv)));
    if (!sl.picks.includes(u.key)) sl.picks.push(u.key);
    joined.push(u.key);
  }
  // v2.4 낙봉파: 지키지 못한 방통은 영영 떠남(장비·소지품은 창고로). 맥성: 이긴 순간 관우가 서쪽 요새 칸이면 살아 돌아옴(⑤ v2.4 #6·#7)
  const gone = (B.must || []).filter((k) => sl.roster[k] && st.units.some((u) => u.side === 'p' && u.key === k && u.out));
  let conv = gone.length ? leaveOfficers(sl, gone) : 0;
  if (B.west) sl.guan = st.units.some((u) => u.key === 'guanyu' && u.side === 'p' && !u.out && u.x === B.west[0] && u.y === B.west[1]);
  const loot = st.loot || { gold: 0, items: {} };
  conv += addToBag(sl, B.reward.items) + addToBag(sl, loot.items);
  let gold = B.reward.gold + loot.gold, quest = null;
  if (sl.quest && sl.quest.ch === sl.ch) {
    const q = questById(sl.quest.id), ok = questOk(q, st);
    quest = { id: q.id, ok };
    if (ok) { conv += addToBag(sl, q.reward.items); gold += q.reward.gold; }
    sl.questDone[q.id] = true; sl.quest = null;   // 이기면 성공·실패 상관없이 끝
  }
  sl.gold = Math.min(GOLD_MAX, sl.gold + gold);
  sl.report = { reward: { gold: B.reward.gold, items: { ...B.reward.items } }, loot: { gold: loot.gold, items: { ...loot.items } }, conv, quest, joined, gone,
    party: st.units.filter((u) => u.side === 'p' && sl.roster[u.key]).map((u) => u.key) };   // 실제 출전자(⑤ v1.5 #1)
  sl.battle = null; sl.start = null; sl.step = 'post'; sl.ease = 0;
  return true;
}
// 패배 → 다시 싸우기: 시작 상태로(소모품·소지품 포함), 쉬움은 그 판 경험치·레벨만 유지(⑤ #3·#4). 의뢰는 그대로
export function loseBattle(sl, st) {
  if (sl.step !== 'battle' || !sl.start || (st && sl.battle && sl.battle.inst !== st.inst)) return false;
  const keep = sl.diff === 'easy' && st ? rosterAfter(st, sl.start.roster, { lost: true }) : sl.start.roster;
  if (st && judge(st) === 'lose') sl.ease = Math.min(EASE_MAX, (sl.ease || 0) + 1);   // 스스로 다시 시작한 것은 세지 않음
  sl.roster = keep; sl.bag = { ...sl.start.bag }; sl.gold = sl.start.gold;
  sl.battle = null; sl.start = null; sl.step = 'prep';
  return true;
}
export function postDone(sl) {   // 뒤 이야기 끝 → 다음 전투 앞 이야기 / 부 끝(합류까지 한 번에, ⑤ v1.5 #11)
  if (sl.step !== 'post') return false;
  sl.ch += 1; sl.report = null;
  if (sl.ch === FORK_CH && sl.guan) sl.step = 'fork';
  else if (isEndCh(sl.ch, sl.route)) { joinOfficers(sl); sl.step = 'end'; } else sl.step = 'pre';
  return true;
}
// v2.4 갈림길(관우가 살아 돌아왔을 때 한 번): 'wei' 손권과 손잡고 위를 침(ch 50) / 'wu' 형주를 되찾으러 감(원래 이야기). 건너뛴 장의 의뢰는 없앰
export function chooseRoute(sl, route) {
  if (sl.step !== 'fork' || sl.ch !== FORK_CH || !sl.guan || ![WEI, 'wu'].includes(route)) return false;
  sl.route = route; sl.guan = false; sl.quest = null; sl.step = 'pre';
  if (route === WEI) sl.ch = MAIN_END;
  return true;
}
// 부 끝 → 다음 부 첫 이야기(다음 전투가 있을 때만, 두 번 눌러도 한 번)
export function nextPart(sl) {
  if (sl.step !== 'end' || !isEndCh(sl.ch, sl.route) || isFinal(sl)) return false;
  joinOfficers(sl);                 // ⑤ v1.6 #14: 옛 부 끝 기록도 그 장 합류(방통)를 받게(두 번 해도 한 번)
  sl.step = 'pre';
  return true;
}
// 부 번호: 부 끝 화면이면 막 끝낸 부, 아니면 그 장이 속한 부
export const partOf = (ch, step) => step === 'end' ? PART_ENDS.indexOf(ch) + 1 : PART_ENDS.findIndex((e) => ch < e) + 1;
// 출전(⑤ v1.5 #3): 저장 작업 안에서 합류 → 전투 만들기 → 시작. 못 만들면 false
// ⑤ v1.7 #11: 복사본에서 합류·떠남·전투 만들기를 해 보고 성공할 때만 반영
export function deploy(sl, diffPicks) {
  if (sl.step !== 'prep') return false;
  const t = JSON.parse(JSON.stringify(sl));
  joinOfficers(t);
  const B = BATTLES[t.ch];
  const st = makeBattle(B, t.roster, diffPicks || (t.ch === 0 ? Object.keys(t.roster) : t.picks), t.diff, t.bag, { lvAdd: cycleAdd(t), ease: t.ease || 0 });
  if (!st) return false;
  Object.assign(sl, t);
  return beginBattle(sl, st);
}
export const officerStats = (key, r) => statsOf({ key, lv: r.lv, cls: r.cls, eq: r.eq });

// ---------- v2.1 훈련장: 이긴 전투 다시 하기(마을에서만) ----------
// 목록: 지금 장 앞의 전투(i < ch). 실제로 전투를 만들어 보고(⑤ v2.1 #21) 안 되면 이유
const ga = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 ? '이' : '가'; };   // 받침 있으면 이, 없으면 가
export function trainList(sl) {
  if (!inTown(sl)) return [];
  const out = [];
  for (let i = 0; i < sl.ch; i++) {
    if (!isPlayed(sl, i)) continue;
    const B = BATTLES[i], keys = deployList(B, sl.roster, sl.picks);
    if (!keys.length) {
      const miss = [leadOf(B), ...(B.party || [])].find((k) => !sl.roster[k]);
      out.push({ i, ok: false, why: miss ? `${OFFICERS[miss].name}${ga(OFFICERS[miss].name)} 없어요` : '나갈 수 있는 장수가 없어요' });
      continue;
    }
    const lvMin = trainLvMin(sl.roster, keys);
    const ok = !!makeBattle(B, sl.roster, sl.picks, sl.diff, sl.bag, { train: i, lvMin, lvAdd: cycleAdd(sl) });
    out.push({ i, ok, lvMin, gold: trainGold(B.reward.gold, 0), why: ok ? '' : '출전 자리를 만들 수 없어요' });
  }
  return out;
}
export const trainGold = (reward, kill) => Math.floor((reward + kill) / TRAIN_DIV / 10) * 10;
export function startTrain(sl, i) {
  if (!inTown(sl) || !isPlayed(sl, i) || sl.battle) return false;
  const B = BATTLES[i], keys = deployList(B, sl.roster, sl.picks);
  if (!keys.length) return false;
  const st = makeBattle(B, sl.roster, sl.picks, sl.diff, sl.bag, { train: i, lvMin: trainLvMin(sl.roster, keys), lvAdd: cycleAdd(sl) });
  if (!st) return false;
  sl.start = { roster: JSON.parse(JSON.stringify(sl.roster)), bag: { ...sl.bag }, gold: sl.gold };
  st.inst = newId(); st.seq = 0;
  sl.battle = st; sl.train = i; sl.report = null; sl.step = 'train';
  return true;
}
// 훈련 승리(⑤ v2.1 #4·#5): 같은 훈련(inst·전투 번호)·최신 순번·엔진이 낸 승리만. 경험치·남은 소지품, 돈 1/3(장수 처치 돈 포함), 물건·의뢰·합류 없음
export function trainWin(sl, st) {
  if (!sameBattle(sl, st, 'train') || st.train !== sl.train || BATTLES[sl.train].id !== st.id || (st.seq || 0) < (sl.battle.seq || 0) || st.result !== 'win') return false;
  const B = BATTLES[sl.train], gold = trainGold(B.reward.gold, (st.loot && st.loot.gold) || 0);
  sl.roster = rosterAfter(st, sl.roster, { items: true });
  sl.gold = Math.min(GOLD_MAX, sl.gold + gold);
  sl.report = { train: sl.train, gold, party: st.units.filter((u) => u.side === 'p' && sl.roster[u.key]).map((u) => u.key) };
  sl.battle = null; sl.start = null; sl.train = null; sl.step = 'town';
  return true;
}
// 훈련 패배·그만두기: 출전 전으로(쉬움 패배만 경험치 남김, 그만두기는 안 남김 — ⑤ v2.1 #17)
export function trainLose(sl, st, quit = false) {
  if (sl.step !== 'train' || !sl.start || (st && sl.battle && (sl.battle.inst !== st.inst || (st.seq || 0) < (sl.battle.seq || 0)))) return false;
  sl.roster = sl.diff === 'easy' && st && !quit ? rosterAfter(st, sl.start.roster, { lost: true }) : sl.start.roster;
  sl.bag = { ...sl.start.bag }; sl.gold = sl.start.gold;
  sl.battle = null; sl.start = null; sl.train = null; sl.report = null; sl.step = 'town';
  return true;
}
export function trainSeen(sl) { if (sl.step !== 'town' || !sl.report || sl.report.train === undefined) return false; sl.report = null; return true; }

// ---------- v2.1 2회차: 완결 뒤 1장부터(장수·창고 유지, 돈 절반, 적 레벨 +5×(회차−1)) ----------
// 정책(⑤ v2.1 #11~#15): 남아 있는 장수는 처음부터 함께(일찍 출전 가능), 자식은 다시 이어받지 않음(제 성장 유지),
// 떠난 세 형제는 가장 낮은 레벨·빈 장비로 되살아남, 의뢰·행상인·주막·선물은 회차마다 다시. 9회차가 끝
export function newCycle(sl) {
  if (!isFinal(sl) || (sl.cycle || 1) >= CYCLE_MAX) return false;
  sl.ch = 0; sl.step = 'pre'; sl.gold = Math.floor(sl.gold / 2); sl.cycle = (sl.cycle || 1) + 1;
  sl.route = null; sl.guan = false;
  sl.quest = null; sl.questDone = {}; sl.sold = {}; sl.recruited = {}; sl.talked = {};
  sl.report = null; sl.battle = null; sl.start = null; sl.train = null;
  settleRoster(sl);
  for (const k of STARTERS) if (sl.roster[k] && !sl.picks.includes(k)) sl.picks.push(k);
  return true;
}
