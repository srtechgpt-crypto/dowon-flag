// 저장 읽기·고치기·진행(화면 없음). 보석광산·하늘길과 같은 「다시 읽고 적용 + 깨지면 백업」 방식
import { OFFICERS, ROSTER_START, CLASSES, SOLDIERS } from './data/units.js';
import { ITEMS, BAG_MAX } from './data/items.js';
import { BATTLES, JOINS } from './data/battles.js';
import { statsOf, rosterAfter } from './rules.js';

export const SAVE_KEY = 'srsg.v1';
export const SAVE_VER = 1;
export const SLOTS = 3;
export const NAME_MAX = 6;
const GOLD_MAX = 1e7;
export const STEPS = ['pre', 'prep', 'battle', 'post', 'end'];

export function defaultSave() { return { v: SAVE_VER, sound: true, last: -1, slots: Array(SLOTS).fill(null) }; }
export function newId() { return Math.random().toString(36).slice(2, 10).padEnd(8, '0'); }
export function newSlot(name, diff, id = newId()) {
  const roster = {};
  for (const k of ROSTER_START) roster[k] = { lv: 1, exp: 0, cls: OFFICERS[k].cls, eq: {} };
  return { id, name, diff, ch: 0, step: 'pre', gold: 200, bag: { herb: 3 }, roster, picks: ROSTER_START.slice(), battle: null, start: null };
}

// raw → {save, readonly, backup, status}
export function loadSave(raw) {
  if (raw == null) return { save: defaultSave(), readonly: false, backup: false, status: 'new' };
  let obj;
  try { obj = JSON.parse(raw); } catch { return { save: defaultSave(), readonly: false, backup: true, status: 'broken' }; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { save: defaultSave(), readonly: false, backup: true, status: 'broken' };
  if (typeof obj.v === 'number' && obj.v > SAVE_VER) return { save: sanitize(obj).save, readonly: true, backup: false, status: 'newer' };
  if (obj.v !== SAVE_VER) return { save: defaultSave(), readonly: false, backup: true, status: 'broken' };
  const r = sanitize(obj);
  return { save: r.save, readonly: false, backup: r.fixed, status: r.fixed ? 'fixed' : 'ok' };
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
function cleanBag(b, bad) {
  const out = {};
  if (!isObj(b)) { bad(); return out; }
  for (const [k, n] of Object.entries(b)) { if (ITEMS[k] && isInt(n, 0, BAG_MAX)) { if (n) out[k] = n; } else bad(); }
  return out;
}
function cleanRoster(r, bad) {
  const out = {};
  if (!isObj(r)) { bad(); return null; }
  for (const [k, v] of Object.entries(r)) {
    const o = OFFICERS[k];
    if (!o || !isObj(v)) { bad(); continue; }
    const cls = v.cls === o.cls || v.cls === CLASSES[o.cls].promo ? v.cls : (bad(), o.cls);
    const eq = {};
    if (isObj(v.eq)) {
      if (v.eq.weapon && ITEMS[v.eq.weapon] && ITEMS[v.eq.weapon].kind === 'weapon') eq.weapon = v.eq.weapon; else if (v.eq.weapon) bad();
      if (v.eq.armor && ITEMS[v.eq.armor] && ITEMS[v.eq.armor].kind === 'armor') eq.armor = v.eq.armor; else if (v.eq.armor) bad();
    } else bad();
    out[k] = { lv: isInt(v.lv, 1, 30) ? v.lv : (bad(), 1), exp: isInt(v.exp, 0, 99) ? v.exp : (bad(), 0), cls, eq };
  }
  if (!out.liubei) return null;
  return out;
}
// 진행 중 전투 상태: 모양만 확인, 전투 지도 버전이 다르면 버림(⑤ #4 — 그 전투 처음부터)
// ⑦ #5: 지도 크기·지형, 장수 종류·병과·자리, 승리 조건·가방까지 확인
export function battleOk(b, ch) {
  const B = BATTLES[ch];
  if (!isObj(b) || !B || b.id !== B.id || b.ver !== B.ver || !Array.isArray(b.units) || !b.units.length || !Array.isArray(b.map)) return false;
  if (!isInt(b.turn, 1, 999) || !['p', 'a', 'e'].includes(b.phase) || !['easy', 'normal'].includes(b.diff)) return false;
  if (b.map.length !== B.map.length || b.map.some((row, y) => row !== B.map[y])) return false;
  if (!isObj(b.win) || typeof b.win.type !== 'string' || !isObj(b.bag) || !isInt(b.next, 1, 9999)) return false;
  if (b.inst !== undefined && typeof b.inst !== 'string') return false;
  if (b.seq !== undefined && !isInt(b.seq, 0, 1e9)) return false;
  const H = B.map.length, W = B.map[0].length, uids = new Set();
  const ok = b.units.every((u) => isObj(u) && typeof u.uid === 'string' && !uids.has(u.uid) && uids.add(u.uid)
    && (OFFICERS[u.key] || SOLDIERS[u.key]) && CLASSES[u.cls] && ['p', 'e', 'a'].includes(u.side)
    && isInt(u.x, 0, W - 1) && isInt(u.y, 0, H - 1) && isInt(u.hp, 0, 9999) && isInt(u.lv, 1, 30) && isObj(u.eq));
  return ok && b.units.some((u) => u.key === 'liubei' && u.side === 'p');
}
function sanitize(obj) {
  const s = defaultSave();
  let fixed = false;
  const bad = () => { fixed = true; };
  if (typeof obj.sound === 'boolean') s.sound = obj.sound; else bad();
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
    if (sl.ch === BATTLES.length && sl.step !== 'end') { bad(); sl.step = 'end'; }
    sl.gold = isInt(p.gold, 0, GOLD_MAX) ? p.gold : (bad(), 0);
    sl.bag = cleanBag(p.bag, bad);
    const ro = cleanRoster(p.roster, bad);
    if (ro) sl.roster = ro; else bad();
    sl.picks = Array.isArray(p.picks) ? p.picks.filter((k) => sl.roster[k]) : (bad(), Object.keys(sl.roster));
    if (sl.step === 'battle') {
      const startOk = isObj(p.start) && cleanRoster(p.start.roster, () => {}) && isObj(p.start.bag) && isInt(p.start.gold, 0, GOLD_MAX);
      if (startOk) sl.start = { roster: cleanRoster(p.start.roster, () => {}), bag: cleanBag(p.start.bag, () => {}), gold: p.start.gold };
      if (p.battle && battleOk(p.battle, sl.ch)) sl.battle = p.battle;
      else { bad(); sl.battle = null; }
      // ⑦ #5: 전투를 못 살리면 출전 전 상태로 되돌려 다시 출전할 수 있게
      if (!sl.battle && sl.start) { sl.roster = sl.start.roster; sl.bag = sl.start.bag; sl.gold = sl.start.gold; }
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

// ---------- 진행 (모두 slot을 바꿈, 실패하면 false) ----------
// 정비에 들어갈 때: 새 장수 합류(두 번 해도 한 번)
export function joinOfficers(sl) {
  const lvs = Object.values(sl.roster).map((r) => r.lv);
  for (const k of JOINS[sl.ch] || []) {
    if (sl.roster[k]) continue;
    sl.roster[k] = { lv: Math.max(1, Math.min(...lvs)), exp: 0, cls: OFFICERS[k].cls, eq: {} };
    if (!sl.picks.includes(k)) sl.picks.push(k);
  }
}
export function storyDone(sl) {   // 앞 이야기 끝 → 정비(첫 전투는 바로 전투 준비)
  if (sl.step !== 'pre') return false;
  joinOfficers(sl);
  sl.step = 'prep';
  return true;
}
export function buyItem(sl, item) {
  const I = ITEMS[item];
  if (!I || sl.gold < I.price || (sl.bag[item] || 0) >= BAG_MAX) return false;
  sl.gold -= I.price; sl.bag[item] = (sl.bag[item] || 0) + 1;
  return true;
}
// 장비 끼우기(가방 → 장수, 원래 끼던 것은 가방으로) / 빼기(item = null)
export function equip(sl, key, slotName, item) {
  const r = sl.roster[key];
  if (!r || !['weapon', 'armor'].includes(slotName)) return false;
  if (item && (!ITEMS[item] || ITEMS[item].kind !== slotName || !(sl.bag[item] > 0))) return false;
  const old = r.eq[slotName];
  if (old) { if ((sl.bag[old] || 0) >= BAG_MAX) return false; sl.bag[old] = (sl.bag[old] || 0) + 1; }
  if (item) { sl.bag[item] -= 1; if (!sl.bag[item]) delete sl.bag[item]; r.eq[slotName] = item; } else delete r.eq[slotName];
  return true;
}
// 전직(⑤ #12): Lv10 이상 + 인수 1개
export function promote(sl, key) {
  const r = sl.roster[key];
  if (!r || r.lv < 10 || !(sl.bag.seal > 0)) return false;
  const p = CLASSES[OFFICERS[key].cls].promo;
  if (!p || r.cls !== OFFICERS[key].cls) return false;
  r.cls = p; sl.bag.seal -= 1; if (!sl.bag.seal) delete sl.bag.seal;
  return true;
}
// 출전: 시작 복사본을 먼저 저장(⑤ #4) + 진행 중 전투 상태
export function beginBattle(sl, st) {
  if (sl.step !== 'prep') return false;
  sl.start = { roster: JSON.parse(JSON.stringify(sl.roster)), bag: { ...sl.bag }, gold: sl.gold };
  st.inst = st.inst || newId(); st.seq = 0;        // ⑦ #3: 출전마다 고유 번호 + 행동 순번
  sl.battle = st; sl.step = 'battle';
  return true;
}
// 같은 출전(inst)의 더 새 순번(seq)만 받음 — 다른 창·옛 재시도가 최신 진행을 덮지 않게(⑦ #2·#3)
const sameBattle = (sl, st) => sl.step === 'battle' && sl.battle && sl.battle.id === st.id && sl.battle.inst === st.inst;
export function saveBattle(sl, st) {
  if (!sameBattle(sl, st) || !((st.seq || 0) > (sl.battle.seq || 0))) return false;
  sl.battle = st; return true;
}
// 승리 확정: 경험치·레벨·돈·물건·다음 화면을 한 번에(⑤ #3). 같은 전투를 두 번 넣지 않음
export function winBattle(sl, st) {
  if (!sameBattle(sl, st) || BATTLES[sl.ch].id !== st.id || (st.seq || 0) < (sl.battle.seq || 0)) return false;
  const B = BATTLES[sl.ch];
  sl.roster = rosterAfter(st, sl.roster);
  sl.bag = { ...st.bag };
  for (const [k, n] of Object.entries(B.reward.items)) sl.bag[k] = Math.min(BAG_MAX, (sl.bag[k] || 0) + n);
  sl.gold = Math.min(GOLD_MAX, sl.gold + B.reward.gold);
  sl.battle = null; sl.start = null; sl.step = 'post';
  return true;
}
// 패배 → 다시 싸우기: 시작 상태로(소모품 포함), 쉬움은 그 판 경험치만 유지(⑤ #4)
export function loseBattle(sl, st) {
  if (sl.step !== 'battle' || !sl.start || (st && sl.battle && sl.battle.inst !== st.inst)) return false;
  const keep = sl.diff === 'easy' && st ? rosterAfter(st, sl.start.roster) : sl.start.roster;
  sl.roster = keep; sl.bag = { ...sl.start.bag }; sl.gold = sl.start.gold;
  sl.battle = null; sl.start = null; sl.step = 'prep';
  return true;
}
export function postDone(sl) {   // 뒤 이야기 끝 → 다음 전투 앞 이야기 / 1부 끝
  if (sl.step !== 'post') return false;
  sl.ch += 1;
  sl.step = sl.ch >= BATTLES.length ? 'end' : 'pre';
  return true;
}
export const officerStats = (key, r) => statsOf({ key, lv: r.lv, cls: r.cls, eq: r.eq });
