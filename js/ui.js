// 도원의 깃발 — 화면 흐름·저장·그림 읽기
import {
  SAVE_KEY, SLOTS, loadSave, applyOp, newSlot, checkName, slotOf, storyDone, buyItem, equip, promote,
  chooseRoute, isFinal, chNo, beginBattle, saveBattle, winBattle, loseBattle, postDone, officerStats, joinOfficers, promoNeed, nextPart, partOf, deploy,
  townOf, townDone, backToTown, sellItem, forge, buyPeddler, peddlerKey, recruit, takeQuest, talkFolk, toPouch, fromPouch,
  trainList, startTrain, trainWin, trainLose, trainSeen, newCycle, CYCLE_MAX, CYCLE_LV,
} from './core.js';
import { BATTLES, MAIN_END } from './data/battles.js';
import { STORY } from './data/story.js';
import { OFFICERS, CLASSES } from './data/units.js';
import { ITEMS, BAG_MAX, POUCH_MAX, sellPrice, fitsCls, fitText, GROUP, GROUP_NAME, forgeNext } from './data/items.js';
import { questById } from './data/towns.js';
import { skillsOf, SKILLS, leadOf, deployList, EASE_MAX } from './rules.js';
import { BattleView, W, H, FACE, PIXEL_FILES, PIXEL_KEYS, stars } from './view.js';
import { themeOf } from './data/themes.js';
import { buildTown, buildRoom, frontOf, ROOM_NAME } from './townwalk.js';
import { TOWN_TALK, OFFICER_BASE, KEEPER } from './data/towntalk.js';
import { TownView } from './townview.js';
import { initAudio, sfx, setSound, suspendAudio, resumeAudio, music, setMusic, musicState } from './audio.js';

export const VERSION = '2.9.1';
const $ = (id) => document.getElementById(id);
const stageEl = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- 저장(보석광산·하늘길과 같은 방식) ----------
let save, readonly = false, saveFailed = false, lastRaw = null, backedRaw = null;
let pendingOps = [];
function backupRaw(raw) {
  const key = `${SAVE_KEY}.bak.${Date.now()}.${Math.floor(Math.random() * 1e6)}`;
  try { localStorage.setItem(key, raw); return localStorage.getItem(key) === raw; } catch { return false; }
}
function readSave() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { save = loadSave(null).save; readonly = true; later(() => toast('기록을 읽지 못해 이번에는 저장하지 않아요')); return; }
  const r = loadSave(raw);
  save = r.save; readonly = r.readonly; lastRaw = raw;
  if (r.backup && raw != null) {
    if (!backupRaw(raw)) { readonly = true; later(() => toast('예전 기록을 보관하지 못해 이번에는 저장하지 않아요')); }
    else { backedRaw = raw; if (r.status === 'broken') later(() => toast('예전 기록이 깨져서 새로 시작해요(예전 것은 보관했어요)')); }
  }
  // v2.9.1: 전투 규칙이 바뀌어 싸우던 판이 출전 준비로 돌아간 것을 알림
  if (r.status === 'fixed' && lostBattle(raw)) later(() => toast('적의 세기가 바뀌어 싸우던 전투는 출전 준비부터 다시 해요'));
  if (r.status === 'newer') later(() => toast('새 버전 기록이라 이 앱에서는 저장하지 않아요'));
}
function lostBattle(raw) { try { return JSON.parse(raw).slots.some((p) => p && p.step === 'battle' && save.slots.some((q) => q && q.id === p.id && q.step !== 'battle')); } catch { return false; } }
function later(fn) { setTimeout(fn, 600); }
function failBar(msg) { saveFailed = true; showSaveBar(msg, pendingOps.length > 0); return 'fail'; }
function writeOnce(op) {
  for (let tries = 0; tries < 3; tries++) {
    let now;
    try { now = localStorage.getItem(SAVE_KEY); } catch { return failBar('기록을 저장하지 못했어요'); }
    const r = applyOp(now, backedRaw != null && now === backedRaw ? now : lastRaw, save, op);
    if (r.status === 'newer') { readonly = true; showSaveBar('새 버전 기록이 있어 저장하지 않아요', false); return 'readonly'; }
    if (r.status === 'refused') { if (r.fresh) { save = r.base; lastRaw = now; } return 'refused'; }
    if (r.backupRaw != null) {
      if (!backupRaw(r.backupRaw)) return failBar('예전 기록을 보관하지 못해 저장하지 않았어요');
      let again; try { again = localStorage.getItem(SAVE_KEY); } catch { return failBar('기록을 저장하지 못했어요'); }
      if (again !== now) continue;
    }
    try { localStorage.setItem(SAVE_KEY, r.txt); } catch { return failBar('기록을 저장하지 못했어요'); }
    save = r.next; lastRaw = r.txt; backedRaw = null;
    if (!pendingOps.length) { saveFailed = false; $('saveFail').hidden = true; }
    return 'ok';
  }
  return failBar('기록을 저장하지 못했어요');
}
// retry: 실패해도 [다시 저장]으로 다시 할 작업(전투 진행·승리 결과 등)
function mutate(op, retry = false) {
  if (readonly) {
    const next = clone(save);
    if (op(next) === false) return Promise.resolve('refused');
    save = next; showSaveBar('읽기 전용이라 기록을 저장하지 않아요', false);
    return Promise.resolve('local');
  }
  const run = () => {
    const st = writeOnce(op);
    if (st === 'fail' && retry) { pendingOps.push(op); showSaveBar($('saveMsg').textContent, true); }
    return st;
  };
  if (navigator.locks && navigator.locks.request) {
    return navigator.locks.request('srsg-save', run).catch(() => { if (retry) pendingOps.push(op); return failBar('기록을 저장하지 못했어요'); });
  }
  return Promise.resolve(run());
}
const okSt = (s) => s === 'ok' || s === 'local';
// v2.1: 지금 화면의 전투(훈련이면 훈련 전투), 회차 표시
const chB = (p) => BATTLES[isFinal(p) ? p.ch - 1 : Math.min(p.ch, BATTLES.length - 1)];   // v2.4: 완결 기록은 마지막 전투
const curB = (sl) => (sl.step === 'train' && Number.isInteger(sl.train) ? BATTLES[sl.train] : chB(sl));
const cycTag = (p) => ((p.cycle || 1) > 1 ? ` · ${p.cycle}회차` : '');
const where = (p) => p.step === 'end' ? (isFinal(p) ? (p.ch > MAIN_END ? '한나라의 봄 완결!' : '완결!') : `${partOf(p.ch, 'end')}부 완료!`)
  : p.step === 'fork' ? '갈림길' : p.step === 'train' ? `${chNo(p.ch)}장 마을 · 훈련 중` : `${chNo(p.ch)}장 ${chB(p).name}`;
// ⑦ #1: 꼭 저장돼야 하는 단계(이야기 끝·출전·승리)는 저장에 실패하면 멈추고, [다시 저장]이 되면 이어 감
let afterRetry = null;
function whenSaved(st, next) {
  if (st === 'fail') { afterRetry = next; showSaveBar('기록을 저장하지 못했어요. [다시 저장]을 눌러 주세요', true); return; }
  next();
}
function showSaveBar(msg, retry) { $('saveMsg').textContent = msg; $('btnSaveRetry').hidden = !retry; $('saveFail').hidden = false; }
$('btnSaveRetry').onclick = async () => {
  const ops = pendingOps; pendingOps = [];
  for (let i = 0; i < ops.length; i++) {
    const st = await mutate(ops[i]);
    if (st === 'ok' || st === 'refused') continue;
    pendingOps = ops.slice(i).concat(pendingOps);
    showSaveBar(st === 'fail' ? '기록을 저장하지 못했어요' : '읽기 전용이라 저장하지 못했어요', st === 'fail');
    return;
  }
  saveFailed = false; $('saveFail').hidden = true; toast('저장했어요');
  if (afterRetry) { const f = afterRetry; afterRetry = null; f(); }
};
window.addEventListener('storage', (e) => {
  if ((e.key !== SAVE_KEY && e.key !== null) || readonly) return;
  if (e.key === null || e.newValue == null) { save = loadSave(null).save; lastRaw = null; curId = null; afterRetry = null; pendingOps = []; goTitle(); return; }
  const r = loadSave(e.newValue);
  if (r.status === 'newer' || r.status === 'broken') return;
  save = r.save; if (!r.backup) lastRaw = e.newValue;
  if (mode === 'title') goTitle(); else if (mode === 'who') goWho();
});

// ---------- 화면 크기(가로 16:9) ----------
let scale = 1;
function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  scale = Math.min(vw / W, vh / H);
  Object.assign(stageEl.style, { transform: `scale(${scale})`, left: Math.floor((vw - W * scale) / 2) + 'px', top: Math.floor((vh - H * scale) / 2) + 'px' });
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}
window.addEventListener('resize', fit);

// ---------- 공통 ----------
const SCREENS = ['scrTitle', 'scrWho', 'scrName', 'scrStory', 'scrPrep', 'scrTown', 'scrIn', 'scrOfficer', 'scrResult', 'scrMenu', 'scrConfirm'];
function show(id) { if (id === 'scrResult' && mode !== 'fork') $('btnResNext').hidden = false; if (id !== 'scrTown') stopTown(); for (const s of SCREENS) $(s).hidden = s !== id; queueMicrotask(syncMusic); }
// v2.6 화면마다 어울리는 곡. 우두머리와 겨루는 큰 싸움은 따로
const BIG = new Set([3, 7, 16, 25, 31, 34, 39, 48, 49, 54, 57]);
function syncMusic() {
  const sl = slot();
  if (['title', 'who', 'name'].includes(mode) || !sl) return music('title');
  if (mode === 'battle') return music(BIG.has(sl.step === 'train' ? sl.train : sl.ch) ? 'boss' : 'battle');
  if (mode === 'story') { const l = story && story.lines[Math.max(0, story.i)]; return music(isFinal(sl) ? 'end' : l && l.bg === 'night' ? 'sad' : 'story'); }
  if (mode === 'result' || mode === 'fork') return music(isFinal(sl) ? 'end' : 'story');
  music('town');
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 2200); }
function confirmBox(text, yes) {
  const back = SCREENS.find((s) => !$(s).hidden);
  $('cfText').textContent = text; $('scrConfirm').hidden = false;
  $('cfYes').onclick = () => { $('scrConfirm').hidden = true; yes(); };
  $('cfNo').onclick = () => { $('scrConfirm').hidden = true; };
}
const NAMES = { kongrong: '공융', taoqian: '도겸', zhouyu: '주유', simahui: '수경 선생', liuzhang: '유장', yangxiu: '양수', masu: '마속', huanggai: '황개', sunquan: '손권', lusu: '노숙', soldier: '병사', villager: '마을 사람', narr: '' };
const whoName = (k) => (OFFICERS[k] ? OFFICERS[k].name : NAMES[k] ?? k);
const hasFace = (k) => k !== 'narr';
// 물건 그림: 도트 아이콘(img/i_*.png)이 있으면 그것, 없으면 글자 그림
const ICONS = new Set(['sword1', 'sword2', 'spear1', 'spear2', 'bow1', 'bow2', 'armor1', 'armor2', 'armor3', 'horse', 'book', 'charm', 'jade', 'herb', 'herb2', 'bean', 'seal', 'tally', 'sword3', 'spear3', 'bow3', 'armor4', 'sword4', 'spear4', 'bow4', 'armor5', 'qinglong', 'zhangba', 'shuanggu', 'baodiao', 'chitu', 'taiping']);
export const ICON_FILES = [...ICONS].map((k) => `img/i_${k}.png`);
const icon = (k0) => { const k = (ITEMS[k0] && ITEMS[k0].base) || k0; return ICONS.has(k) && img(`img/i_${k}.png`) ? `<img src="img/i_${k}.png" alt="">` : ITEMS[k0].ic; };   // v2.0: 강화 물건은 원래 그림
// 같은 버튼 연타 막기(⑤ #5): 저장이 끝날 때까지 다음 거래를 받지 않음
let opBusy = false;
function act(op, after) {
  if (opBusy) return;
  opBusy = true;
  mutate(slotOp(op)).then((st) => { opBusy = false; after(st); }, () => { opBusy = false; });
}
const TOWN_FILES = ['b_shop', 'b_inn', 'b_board', 'b_shop_camp', 'b_inn_camp', 'b_board_camp', 'b_shop_village', 'b_inn_village', 'b_board_village', 'b_well', 'b_peach', 'b_maple', 'b_pine', 'b_palm', 'b_hay', 'b_fire', 'b_dummy', 'b_lion', 'b_cart', 'b_gate', 'p_villager', 'p_peddler', 'p_shopkeeper', 'p_innkeeper', 'p_clerk', 'p_oldman', 'p_woman', 'p_youth', 'o_counter', 'o_rack', 'o_table', 'o_jars', 'o_desk', 'o_board'].map((n) => `img/${n}.png`);
const imgCache = new Map();
function img(src) {
  let e = imgCache.get(src);
  // 못 읽은 그림은 5초 뒤, 15초가 지나도 답이 없는 그림도 다시 시도(⑦ 중)
  if (e && !e.ok && ((e.fail && Date.now() - e.fail > 5000) || (!e.fail && Date.now() - e.start > 15000))) e = null;
  if (!e) { const im = new Image(); const ne = { im, ok: false, fail: 0, start: Date.now() }; e = ne; im.onload = () => { ne.ok = true; }; im.onerror = () => { ne.fail = Date.now(); }; im.src = src; imgCache.set(src, ne); }
  return e.ok ? e.im : null;
}
// 전투 도트 그림은 앱을 켤 때 미리 읽어 둔다(못 읽으면 다음에 다시 시도)
for (const f of PIXEL_FILES) if (!f.startsWith('img/m_')) img(f);   // 동작 그림판(118장)은 싸울 때 필요한 것만
for (const f of TOWN_FILES) img(f);
for (const f of ICON_FILES) img(f);

let mode = 'title';
let curId = null;
let view = null;
const slot = () => { const i = curId ? slotOf(save, curId) : -1; return i >= 0 ? save.slots[i] : null; };
const slotOp = (fn) => (s) => { const k = slotOf(s, curId); if (k < 0) return false; return fn(s.slots[k], s); };

// ---------- 첫 화면 ----------
let waitingWorker = null;
function goTitle() {
  townSess = null;
  if (waitingWorker && !saveFailed && !pendingOps.length) { waitingWorker.postMessage('skip'); waitingWorker = null; }
  closeView(); mode = 'title';
  const last = save.last >= 0 ? save.slots[save.last] : null;
  $('btnContinue').hidden = !last; $('btnOther').hidden = !last; $('btnStart').hidden = !!last;
  if (last) {
    $('contName').textContent = last.name;
    $('contSub').textContent = (last.step === 'end' ? (isFinal(last) ? '모든 이야기를 끝냈어요' : `${partOf(last.ch, 'end')}부를 끝냈어요`) : `${where(last)}${(last.step === 'battle' || last.step === 'train') && last.battle ? ` · ${last.battle.turn}턴부터` : ''}`) + cycTag(last);
  }
  syncSound();
  show('scrTitle');
}
function syncSound() { $('tSound').textContent = !save.sound ? '소리 꺼짐' : save.music ? '소리 켜짐' : '음악만 끔'; setMusic(save.music); setSound(save.sound); }
$('tSound').onclick = () => { initAudio(); /* 켜짐 → 음악만 끔 → 꺼짐 */ mutate((s) => { if (!s.sound) { s.sound = true; s.music = true; } else if (s.music) s.music = false; else s.sound = false; }, true).then(() => { syncSound(); sfx('tap'); }); };
$('btnStart').onclick = () => { initAudio(); sfx('tap'); goWho(); };
$('btnOther').onclick = () => { initAudio(); sfx('tap'); goWho(); };
$('btnContinue').onclick = () => { initAudio(); sfx('tap'); const p = save.slots[save.last]; if (!p) return goWho(); choose(save.last); };

// ---------- 누가 할까요 ----------
function goWho() {
  mode = 'who';
  const box = $('slots'); box.innerHTML = '';
  for (let i = 0; i < SLOTS; i++) {
    const p = save.slots[i], b = document.createElement('button');
    if (p) {
      b.className = 'slot' + (i === save.last ? ' last' : '');
      const lk = leadOf(chB(p));   // v1.7: 그 장의 주인공 얼굴(37장부터 제갈량)
      b.innerHTML = `<img src="${FACE(p.roster[lk] ? lk : (Object.keys(p.roster)[0] || 'liubei'))}" alt=""><b></b><span></span><small></small>`;
      b.querySelector('b').textContent = p.name;
      b.querySelector('span').textContent = where(p) + cycTag(p);
      b.querySelector('small').textContent = p.diff === 'easy' ? '쉬움' : '보통';
      b.onclick = () => { sfx('tap'); choose(i); };
      const del = document.createElement('button'); del.className = 'del'; del.textContent = '지우기';
      del.onclick = (e) => { e.stopPropagation(); confirmBox(`${p.name}의 기록을 지울까요? 되돌릴 수 없어요.`, () => {
        const id = p.id; mutate((s) => { const k = slotOf(s, id); if (k < 0) return false; s.slots[k] = null; if (s.last === k) s.last = -1; }).then(() => goWho());
      }); };
      b.appendChild(del);
    } else {
      b.className = 'slot empty'; b.textContent = '+ 새로 시작';
      b.onclick = () => { sfx('tap'); openName(i); };
    }
    box.appendChild(b);
  }
  show('scrWho');
}
$('btnWhoBack').onclick = () => { sfx('tap'); goTitle(); };
let nameFor = -1;
function openName(i) { nameFor = i; mode = 'name'; $('nameInput').value = ''; $('nameErr').textContent = ''; show('scrName'); setTimeout(() => $('nameInput').focus(), 50); }
$('btnNameBack').onclick = () => { sfx('tap'); goWho(); };
for (const [id, diff] of [['btnEasy', 'easy'], ['btnNormal', 'normal']]) {
  $(id).onclick = () => {
    const nm = $('nameInput').value.trim(), err = checkName(save, nm);
    if (err) { $('nameErr').textContent = err; sfx('tap'); return; }
    const sl = newSlot(nm, diff), at = nameFor;
    mutate((s) => { if (s.slots[at] || checkName(s, nm)) return false; s.slots[at] = sl; s.last = at; }).then((st) => {
      if (!okSt(st)) { $('nameErr').textContent = st === 'refused' ? '다른 창에서 그 칸을 썼어요. 다시 골라 주세요' : '저장하지 못했어요'; return; }
      curId = sl.id; resume();
    });
  };
}
function choose(i) {
  const p = save.slots[i]; if (!p) return;
  curId = p.id;
  mutate((s) => { const k = slotOf(s, curId); if (k < 0) return false; s.last = k; }).then(() => resume());
}

// ---------- 진행: 저장된 단계에서 이어 감 ----------
function resume() {
  const sl = slot(); if (!sl) return goTitle();
  const ch = sl.ch;
  if (sl.step === 'pre') {
    const scenes = (ch === 0 ? STORY.intro : []).concat(STORY.pre[ch] || []);
    playStory(scenes, () => mutate(slotOp((x) => storyDone(x)), true).then((r) => whenSaved(r, () => {
      if (ch === 0) startBattle(); else resume();
    })));
  } else if (sl.step === 'town') { if (sl.report && Number.isInteger(sl.report.train)) showTrainWin(sl); else goTown(); }   // v2.1: 아직 안 본 훈련 결과부터
  else if (sl.step === 'train') { if (sl.battle) openView(sl.battle); else goTown(); }
  else if (sl.step === 'fork') showFork();
  else if (sl.step === 'prep') { if (ch === 0) startBattle(); else goPrep(); }
  else if (sl.step === 'battle') { if (sl.battle) openView(sl.battle); else goPrep(); }
  else if (sl.step === 'post' && sl.report && shownReport !== `${sl.id}:${ch}`) showWin(sl, null, null, false);   // 이긴 직후 껐다 켜도 결과 화면부터(⑦ #1)
  else if (sl.step === 'post') playStory(STORY.post[ch] || [], () => mutate(slotOp((x) => postDone(x)), true).then((r) => whenSaved(r, () => resume())));
  else playStory(STORY.ends[partOf(ch, 'end') - 1] || [], () => showEnd());
}

// ---------- 이야기 ----------
let story = null;
function playStory(scenes, done) {
  closeView(); mode = 'story';
  story = { lines: [], done, i: -1 };
  // v2.4 갈래 대사: 방통 생존(tong)·관우 생존(guan)·살아 왔으나 오나라와 싸움(wu), 앞에 !이면 반대
  const sl = slot() || { roster: {} }, on = { tong: !!sl.roster.pangtong, guan: !!sl.guan, wu: sl.route === 'wu' };
  const see = (l) => !l.if || (l.if[0] === '!' ? !on[l.if.slice(1)] : on[l.if]);
  for (const sc of scenes) for (const l of sc.lines) if (see(l)) story.lines.push({ ...l, bg: sc.bg });
  show('scrStory');
  nextLine();
}
function nextLine() {
  if (!story) return;
  story.i += 1;
  if (story.i >= story.lines.length) { const d = story.done; story = null; d(); return; }
  const l = story.lines[story.i]; syncMusic();
  $('storyBg').src = `img/bg_${l.bg}.jpg`;
  const face = $('talkFace');
  if (l.who === 'narr') { face.classList.add('none'); $('talkWho').textContent = ''; }
  else { face.classList.remove('none'); face.src = FACE(l.who); $('talkWho').textContent = whoName(l.who); }
  $('talkText').textContent = l.text;
  sfx('page');
}
$('scrStory').onclick = (e) => { if (e.target.id === 'btnSkip') return; nextLine(); };
$('btnSkip').onclick = (e) => { e.stopPropagation(); if (!story) return; const d = story.done; story = null; d(); };

// ---------- 출전 준비 ----------
function goPrep() {
  closeView(); mode = 'prep';
  const sl = slot(); if (!sl) return goTitle();
  const B = BATTLES[sl.ch];
  $('prepTitle').textContent = `${chNo(sl.ch)}장 ${B.name}`;
  $('prepGoal').textContent = '목표: ' + B.goal;
  $('prepGold').textContent = sl.gold.toLocaleString();
  // v1.5(⑤ #1~#4): 주인공(lead)은 늘 첫 자리, party 전투는 정해진 장수만, noWalk 병과(배 위 전차)는 못 나감
  const max = B.start.length, lead = leadOf(B);
  const picks = deployList(B, sl.roster, sl.picks);
  const banned = (r) => !!(B.noWalk && B.noWalk.includes(CLASSES[r.cls].walk));
  const box = $('prepList'); box.innerHTML = '';
  if (B.party) { const n = document.createElement('p'); n.className = 'note'; n.textContent = `이번 전투는 ${B.party.map((k) => OFFICERS[k].name).join('·')}만 나가요`; box.appendChild(n); }
  // v2.2: 이번 전투의 일기토·설득 상대를 미리 알려 줌(영입할 사람을 놓치지 않게)
  const foeName = (uid) => { const f = B.units.find((o) => o.uid === uid); return f && OFFICERS[f.key] ? f.key : null; };
  const hints = [];
  for (const d of B.persuade) { const f = foeName(d.b); if (f && !sl.roster[f] && (d.a === 'any' || sl.roster[d.a])) hints.push(`<span class="t">설득: ${d.a === 'any' ? '누구나' : OFFICERS[d.a].name} → ${OFFICERS[f].name}${d.from ? ` (${d.from}턴부터)` : ''}</span>`); }
  for (const d of B.duels) { const f = foeName(d.b); if (f && sl.roster[d.a]) hints.push(`<span>일기토: ${OFFICERS[d.a].name} vs ${OFFICERS[f].name}${d.from ? ` (${d.from}턴부터)` : ''}</span>`); }
  if (hints.length) { const n = document.createElement('p'); n.className = 'meetHint'; n.innerHTML = hints.join(''); box.appendChild(n); }
  for (const k of Object.keys(sl.roster)) {
    if (B.party && k !== lead && !B.party.includes(k)) continue;
    const r = sl.roster[k], S = officerStats(k, r), on = picks.includes(k);
    const b = document.createElement('button');
    b.className = 'card' + (on ? ' on' : '') + (banned(r) ? ' off' : '');
    const must = (B.must || []).includes(k);
    const tag = k === lead || B.party || must ? '<span class="tag">꼭 나가요</span>' : banned(r) ? '<span class="tag">못 나가요</span>' : on ? '<span class="tag">출전</span>' : '';
    b.innerHTML = `<img src="${FACE(k)}" alt=""><b>${OFFICERS[k].name}</b><span>${CLASSES[r.cls].name} Lv${r.lv}</span><span>체력 ${S.hp} · 공격 ${S.atk}</span>${tag}`;
    b.onclick = () => {
      if (k === lead || B.party || must) { toast(`${OFFICERS[k].name}은(는) 이번 전투에 꼭 나가요`); return; }
      if (banned(r)) { toast('배 위 싸움이라 전차병은 나갈 수 없어요'); return; }
      sfx('tap');
      const mine = picks.filter((x) => x !== lead);
      const next = on ? mine.filter((x) => x !== k) : picks.length < max ? mine.concat(k) : null;
      if (!next) { toast(`${max}명까지 나갈 수 있어요`); return; }
      mutate(slotOp((x) => { x.picks = next; })).then(() => goPrep());
    };
    box.appendChild(b);
  }
  $('prepCount').textContent = `${picks.length} / ${max}명`;
  $('btnToTown').hidden = !townOf(sl);
  show('scrPrep');
}
$('btnToTown').onclick = () => { sfx('tap'); act((x) => backToTown(x), () => resume()); };
$('btnGo').onclick = () => startBattle();
// 출전(⑤ v1.5 #3): 저장 작업 안에서 최신 기록으로 합류 → 전투 만들기 → 시작
function startBattle() {
  const sl = slot(); if (!sl) return goTitle();
  mutate(slotOp((x) => deploy(x)), true).then((r) => {
    const s2 = slot();
    if (s2 && s2.step === 'battle' && s2.battle) { whenSaved(r, () => openView(slot().battle)); return; }
    toast('출전하지 못했어요');
  });
}

// ---------- 마을(v1.3: 걸어 다니기 + 건물 안 + 대화 상자) ----------
// 위치는 저장하지 않는 "마을 방문" 기억(⑤ #2·#15): 슬롯·장이 같을 때만 쓰고, 이어하기·타이틀·전투로 가면 버림
let townView = null, townSess = null, townCtx = null;
function stopTown() { if (townView) { townView.destroy(); townView = null; } cancelTownTalk(); }
const sessKey = (sl) => `${sl.id}:${sl.ch}`;
const speaker = (who) => ({ name: whoName(who) || '마을 사람', face: who, key: who === 'soldier' ? 'inf' : PIXEL_KEYS.includes(who) ? who : 'villager' });
// 마을·방에 둘 사람 목록(장마다 대사)
function townPeople(sl, T) {
  const TT = TOWN_TALK[sl.ch] || { people: [], patrons: [], guard: [], officers: {} };
  const fk = speaker(T.folk.lines[0][0]);
  const folk = { key: fk.key, name: fk.name, face: fk.face, label: fk.name, lines: T.folk.lines };
  const picks = (sl.picks && sl.picks.length ? sl.picks : Object.keys(sl.roster)).filter((k) => k !== leadOf(BATTLES[sl.ch]) && sl.roster[k] && OFFICERS[k]);   // v1.7: 말 거는 사람(주인공)은 빼고
  const officers = picks.slice(0, 3).map((k) => ({ key: k, name: OFFICERS[k].name, face: k,
    lines: (TT.officers && TT.officers[k]) || OFFICER_BASE[k] || (k.startsWith('vol_') ? OFFICER_BASE.vol : ['출전 준비가 되면 말씀하십시오.']) }));
  return { TT, folk, officers };
}
function makePlace(sl, T, id) {
  const { TT, folk, officers } = townPeople(sl, T);
  if (id === 'town') return buildTown(T.bg, { shape: sl.ch, season: themeOf(sl.ch), hasPeddler: !!T.peddler, folk, people: TT.people, officers });
  const guests = id === 'inn' ? TT.patrons : id === 'board' ? [{ key: 'inf', name: '병사', face: 'soldier', lines: TT.guard }] : [];
  return buildRoom(id, { keeper: KEEPER[id], guests });
}
function townBadges(sl, T) {
  const b = {};
  const innNew = T.recruit.filter((r) => !sl.recruited[r.key] && !sl.roster[r.key]).length;
  if (innNew) b.inn = `새 장수 ${innNew}명`;
  const qOpen = T.quests.filter((q) => !sl.questDone[q.id]).length;
  if (qOpen && !(sl.quest && sl.quest.ch === sl.ch)) b.board = '새 의뢰';
  if (T.peddler) b.peddler = '이 마을만';
  if (!sl.talked[String(sl.ch)]) b.folk = '선물';
  return b;
}
function goTown() {
  closeView(); mode = 'town';
  const sl = slot(); if (!sl) return goTitle();
  const T = townOf(sl); if (!T) return goPrep();
  $('townGold').textContent = sl.gold.toLocaleString();
  $('townNext').textContent = `${chNo(sl.ch)}장 ${BATTLES[sl.ch].name}`;
  const q = sl.quest && questById(sl.quest.id);
  $('townQuest').hidden = !q;
  if (q) $('townQuest').innerHTML = `📜 받은 의뢰: <b>${q.title}</b> — ${q.text}`;
  const key = sessKey(sl);
  const ss = townSess && townSess.key === key ? townSess : null;
  const placeId = ss ? ss.place : 'town';
  const place = makePlace(sl, T, placeId);
  const pos = ss ? { x: ss.x, y: ss.y, dir: ss.dir } : place.start;
  townSess = null;
  townCtx = { key, T };
  setTownTitle(T, placeId);
  stopTown();
  show('scrTown');
  townView = new TownView($('townCv'), place, pos, {
    img, toast, seed: key,
    badges: (pid) => { const s2 = slot(); if (!s2) return {}; const b = townBadges(s2, T); return pid === 'town' ? b : { keeper: b[pid] }; },
    act: (ev, here) => townAct(ev, here),
  });
}
function setTownTitle(T, placeId) { $('townName').textContent = placeId === 'town' ? T.name : `${T.name} · ${ROOM_NAME[placeId]}`; }
// 문·사람·출입문·성문(TownView가 잠근 뒤 부름). 어떤 길로 끝나든 resume 또는 화면 바꾸기를 한 번만(⑤ #12)
function townAct(ev, here) {
  const sl = slot(); if (!sl || !townView || !townCtx) return resume();
  const { T, key } = townCtx;
  const place = townView.t;
  if (ev.type === 'enter') {                                   // 마을 문 → 방 입구(⑤ #1)
    sfx('tap'); setTownTitle(T, ev.id);
    return townView.resume(makePlace(sl, T, ev.id));
  }
  if (ev.type === 'exit') {                                    // 방 출입문 → 그 건물 앞
    sfx('tap'); setTownTitle(T, 'town');
    const town = makePlace(sl, T, 'town');
    return townView.resume(town, frontOf(town, place.id));
  }
  if (ev.type === 'gate') { townSess = { key, place: 'town', x: here.x - 1, y: here.y, dir: 'left' }; return leaveTown(); }
  if (ev.type !== 'talk') return townView.resume();
  const n = place.npcs.find((m) => m.id === ev.id); if (!n) return townView.resume();
  sfx('tap');
  const back = { key, place: place.id, x: here.x, y: here.y, dir: here.dir };   // 가게에서 돌아올 실제 대화 칸(⑤ #3)
  if (n.role === 'keeper') return openTownTalk([{ who: n, text: n.line }], () => { townSess = back; goIn(n.opens); });
  if (n.role === 'peddler') return openTownTalk([{ who: n, text: '이 마을에만 들고 온 귀한 물건이오. 하나씩뿐이라오.' }], () => { townSess = back; goIn('peddler'); });
  if (n.role === 'folk') {
    const first = !sl.talked[String(sl.ch)];
    const lines = T.folk.lines.map(([who, text]) => ({ who: speaker(who), text }));
    return openTownTalk(lines, () => {
      if (!first) return townView && townView.resume();
      // 선물 저장: 한 번만, 저장 중엔 잠금 유지, 실패해도 잠금 풀기(⑤ #13)
      mutate(slotOp((x) => talkFolk(x))).then((st) => {
        const s2 = slot();
        if (okSt(st) && s2 && s2.talked[String(s2.ch)]) { sfx('buy'); toast('선물: ' + Object.entries(T.folk.gift).map(([k2, c]) => `${ITEMS[k2].name} ${c}개`).join(', ') + ' (창고에 넣었어요)'); }
        if (townView) townView.resume();
      }, () => { if (townView) townView.resume(); });
    });
  }
  const lines = (n.lines && n.lines.length ? n.lines : ['…']).map((text) => ({ who: n, text }));
  return openTownTalk(lines, () => townView && townView.resume());
}
// ---- 대화 상자: 열린 동안 누르기·키를 먼저 받아 걷기로 새지 않게(⑤ #11) ----
let tTalk = null, tTalkTimer = 0;
const PIX_ONLY = ['shopkeeper', 'innkeeper', 'clerk', 'oldman', 'woman', 'youth', 'peddler'];
function openTownTalk(lines, done) {
  tTalk = { lines, i: 0, done, at: performance.now(), view: townView };
  $('townTalk').hidden = false;
  showTalkLine();
}
function showTalkLine() {
  const L = tTalk.lines[tTalk.i], w = L.who;
  $('tTalkWho').textContent = w.name || w.label || '';
  $('tTalkText').textContent = L.text;
  const face = $('tTalkFace');
  // 새 도트 인물(주인·노인 등)은 얼굴 그림이 없어 도트를 크게, 그 밖은 초상화
  if (PIX_ONLY.includes(w.key)) { face.src = `img/p_${w.key}.png`; face.className = 'pix'; }
  else { face.src = FACE(w.face || 'villager'); face.className = ''; }
}
function nextTownTalk() {
  if (!tTalk || performance.now() - tTalk.at < 180) return;     // 여는 누르기와 같은 입력으로 넘어가지 않게
  tTalk.at = performance.now();
  tTalk.i++;
  if (tTalk.i < tTalk.lines.length) return showTalkLine();
  const d = tTalk.done, v = tTalk.view; closeTownTalk();
  // 닫는 입력이 걷기로 이어지지 않게 다음 차례에. 그 사이 화면이 바뀌었으면 하지 않음(⑦ #4)
  tTalkTimer = setTimeout(() => { tTalkTimer = 0; if (d && v && townView === v && !v.dead) d(); }, 0);
}
function closeTownTalk() { tTalk = null; const b = $('townTalk'); if (b) b.hidden = true; }
function cancelTownTalk() { closeTownTalk(); if (tTalkTimer) { clearTimeout(tTalkTimer); tTalkTimer = 0; } }
$('townTalk').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); nextTownTalk(); });
window.addEventListener('keydown', (e) => {
  if (!tTalk) return;
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) nextTownTalk(); }
  else if (/^Arrow|^[wasdWASD]$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// 성문과 [출전 준비 ▶]는 같은 길. 저장 실패면 마을 다시 열기(⑦ #1)
function leaveTown() {
  if (opBusy) { if (townView) townView.resume(); return; }
  opBusy = true;
  // 저장 결과를 확인: 실패면 [다시 저장] 막대 + 마을(성문 옆)로, 다시 저장되면 출전 준비로(⑦ #1)
  mutate(slotOp((x) => townDone(x)), true).then((r) => {
    opBusy = false;
    if (r === 'fail') { whenSaved(r, () => resume()); goTown(); return; }
    resume();
  }, () => { opBusy = false; goTown(); });
}
$('btnTownGo').onclick = () => { sfx('tap'); if (tTalk) return; townSess = null; leaveTown(); };

let inKind = 'shop', shopTab = 'buy', boardTab = 'quest';
function boardTabs(tabs) { for (const [t, n] of [['quest', '의뢰'], ['train', '훈련장']]) { const b = document.createElement('button'); b.textContent = n; b.className = boardTab === t ? 'on' : ''; b.onclick = () => { sfx('tap'); boardTab = t; goIn(); }; tabs.appendChild(b); } }
const fitLine = (k) => ITEMS[k].kind === 'weapon' || ITEMS[k].kind === 'acc' ? `<span class="fit">${fitText(k)}</span>` : ITEMS[k].kind === 'tool' ? '<span class="fit">소지품에 넣어 써요</span>' : ITEMS[k].kind === 'armor' ? '<span class="fit">누구나</span>' : '';
const ownCount = (sl, k) => (sl.bag[k] || 0) + Object.values(sl.roster).reduce((a, r) => a + Object.values(r.eq).filter((x) => x === k).length + r.items.filter((x) => x === k).length, 0);
function goIn(kind) {
  if (kind) { if (kind !== inKind) { shopTab = 'buy'; boardTab = 'quest'; } inKind = kind; }
  mode = 'in';
  const sl = slot(); if (!sl) return goTitle();
  const T = townOf(sl); if (!T || sl.step !== 'town') return resume();
  $('inGold').textContent = sl.gold.toLocaleString();
  const tabs = $('inTabs'), list = $('inList'); tabs.innerHTML = ''; list.innerHTML = ''; list.className = 'goods';
  const card = (html, onclick, disabled, cls = '') => { const b = document.createElement('button'); b.className = 'good ' + cls; b.innerHTML = html; b.disabled = !!disabled; if (onclick) b.onclick = onclick; list.appendChild(b); return b; };
  if (inKind === 'shop') {
    $('inTitle').textContent = '무기·도구점';
    for (const [t, n] of [['buy', '사기'], ['sell', '팔기'], ['forge', '대장간 강화']]) { const b = document.createElement('button'); b.textContent = n; b.className = shopTab === t ? 'on' : ''; b.onclick = () => { sfx('tap'); shopTab = t; goIn(); }; tabs.appendChild(b); }
    if (shopTab === 'buy') {
      $('inNote').textContent = '산 물건은 부대 창고에 들어가요. 장수 화면에서 끼우거나 소지품에 넣어요';
      for (const k of T.shop) {
        const I = ITEMS[k];
        card(`<span class="ic">${icon(k)}</span><b>${I.name}</b><span>${I.desc} · ${fitLine(k)}</span><span><span class="price">💰 ${I.price}</span> <span class="own">가진 것 ${ownCount(sl, k)}</span></span>`,
          () => act((x) => buyItem(x, k), (st) => { if (okSt(st)) { sfx('buy'); toast(`${I.name}을(를) 샀어요`); } else if (st === 'refused') toast('살 수 없어요'); goIn(); }),
          sl.gold < I.price || (sl.bag[k] || 0) >= BAG_MAX);
      }
    } else if (shopTab === 'forge') {      // v2.0 대장간: 끼고 있는 무기·갑옷을 +1~+5
      $('inNote').textContent = '끼고 있는 무기·갑옷을 한 단계씩 강화해요(최대 +5, 단계마다 +2). 빼서 다른 장수에게 끼워도 단계가 남아요';
      let any = false;
      for (const [key, r] of Object.entries(sl.roster)) for (const s of ['weapon', 'armor']) {
        const k = r.eq[s]; if (!k) continue;
        any = true;
        const I = ITEMS[k], nx = forgeNext(k), N = nx && ITEMS[nx.key];
        card(`<span class="ic">${icon(k)}</span><b>${OFFICERS[key].name} · ${I.name}</b><span>${N ? `→ ${N.name} (${s === 'weapon' ? '공격' : '방어'} +${FORGE_GAIN})` : '더 강화할 수 없어요(+5)'}</span><span class="price">${N ? `💰 ${nx.cost}` : ''}</span>`,
          N ? () => act((x) => forge(x, key, s, k), (st) => { if (okSt(st)) { sfx('lvup'); toast(`${N.name}이(가) 되었어요!`); } else if (st === 'refused') toast('강화할 수 없어요'); goIn(); }) : null,
          !N || sl.gold < nx.cost, N ? '' : 'no');
      }
      if (!any) list.innerHTML = '<p class="note">끼고 있는 무기·갑옷이 없어요. 장수 화면에서 먼저 끼워 주세요</p>';
    } else {
      $('inNote').textContent = '판 값은 물건 값의 절반이에요(강화비도 값에 들어가요). 끼운 물건은 장수 화면에서 빼야 팔 수 있어요';
      const keys = Object.keys(sl.bag).filter((k) => sl.bag[k] > 0);
      if (!keys.length) list.innerHTML = '<p class="note">창고가 비어 있어요</p>';
      for (const k of keys) {
        const I = ITEMS[k];
        card(`<span class="ic">${icon(k)}</span><b>${I.name} ×${sl.bag[k]}</b><span>${I.desc}</span><span class="price">팔면 💰 ${sellPrice(k)}</span>`,
          () => act((x) => sellItem(x, k), (st) => { if (okSt(st)) { sfx('buy'); toast(`${I.name}을(를) 팔았어요`); } goIn(); }));
      }
    }
  } else if (inKind === 'peddler') {
    $('inTitle').textContent = '행상인 — 이 마을에서만';
    $('inNote').textContent = '물건마다 하나뿐이라 한 번 사면 다시 안 나와요';
    for (const k of T.peddler || []) {
      const I = ITEMS[k], sold = sl.sold[peddlerKey(sl.ch, k)];
      card(`<span class="ic">${icon(k)}</span><b>${I.name}${sold ? ' (팔림)' : ' (1개)'}</b><span>${I.desc} · ${fitLine(k)}</span><span class="price">💰 ${I.price}</span>`,
        () => act((x) => buyPeddler(x, k), (st) => { if (okSt(st)) { sfx('buy'); toast(`${I.name}을(를) 샀어요`); } goIn(); }),
        sold || sl.gold < I.price, sold ? 'no' : '');
    }
  } else if (inKind === 'inn') {
    $('inTitle').textContent = '주막 — 장수 모집';
    $('inNote').textContent = '맞아들인 장수는 바로 장수 목록에 들어가요. 출전 인원은 전투마다 정해져 있어요';
    const lvs = Object.values(sl.roster).map((r) => r.lv), lv = lvs.length ? Math.max(1, Math.min(...lvs)) : 1;   // ⑦ v1.9 #2: 빈 명단은 1(recruit와 같음)
    for (const r of T.recruit) {
      const O = OFFICERS[r.key], have = sl.roster[r.key], rl = Math.min(30, Math.max(lv, r.lv || 1)), S = officerStats(r.key, { lv: rl, cls: O.cls, eq: {} });   // v1.9 이름 있는 장수 레벨 하한
      card(`<span class="ic"><img src="${FACE(r.key)}" alt="" style="width:56px;height:56px;object-fit:cover;object-position:top;image-rendering:auto"></span><b>${O.name}</b><span>${r.key.startsWith('vol_') ? '' : '⭐ '}${CLASSES[O.cls].name} Lv${rl} · 체력 ${S.hp} 공격 ${S.atk}</span><span class="price">${have ? '함께하고 있어요' : `💰 ${r.price} 맞아들이기`}</span>`,
        () => act((x) => recruit(x, r.key), (st) => { if (okSt(st)) { sfx('lvup'); toast(`${O.name}이(가) 함께하게 되었어요!`); } goIn(); }),
        have || sl.gold < r.price, have ? 'no' : '');
    }
  } else if (inKind === 'board' && boardTab === 'train') {   // v2.1 훈련장
    $('inTitle').textContent = '관청 — 훈련장';
    boardTabs(tabs);
    $('inNote').textContent = '이긴 전투를 다시 해요. 경험치는 그대로, 돈은 보상의 1/3이에요(물건·의뢰 없음)';
    list.className = 'goods two'; list.style.gridTemplateColumns = '1fr 1fr';
    const L = trainList(sl).reverse();
    if (!L.length) list.innerHTML = '<p class="note">아직 다시 할 전투가 없어요</p>';
    for (const t of L) {
      const B = BATTLES[t.i];
      card(`<b>⚔ ${chNo(t.i)}장 ${B.name}</b><span>${t.ok ? `적 Lv${t.lvMin} 이상 · <span class="price">💰 ${t.gold.toLocaleString()}부터</span>` : `지금은 할 수 없어요 — ${t.why}`}</span>`,
        t.ok ? () => confirmBox(`${chNo(t.i)}장 ${B.name}에서 훈련할까요? 출전 준비에서 고른 장수가 나가요.`, () => act((x) => startTrain(x, t.i), (st) => { if (okSt(st)) { sfx('page'); resume(); } else toast('훈련을 시작하지 못했어요'); })) : null,
        !t.ok, 'wide' + (t.ok ? '' : ' no'));
    }
  } else if (inKind === 'board') {
    boardTabs(tabs);
    $('inTitle').textContent = '관청 게시판 — 의뢰';
    $('inNote').textContent = '한 번에 하나만 받아요. 다음 전투에서 이기면 결과가 나와요';
    list.className = 'goods two';
    list.style.gridTemplateColumns = '1fr 1fr';
    for (const q of T.quests) {
      const done = sl.questDone[q.id], mine = sl.quest && sl.quest.id === q.id;
      const rw = [q.reward.gold ? `${q.reward.gold}냥` : '', ...Object.entries(q.reward.items).map(([k, n]) => `${ITEMS[k].name} ${n}`)].filter(Boolean).join(' + ');
      const b = card(`<b>📜 ${q.title}</b><span>${q.text}</span><span class="price">보상: ${rw}</span>`, null, false, 'wide' + (mine ? ' taken' : '') + (done ? ' no' : ''));
      const take = document.createElement('span'); take.className = 'mid'; take.style.display = 'inline-flex'; take.style.alignItems = 'center';
      take.textContent = done ? '끝난 의뢰' : mine ? '받은 의뢰 ✓' : '받기';
      b.appendChild(take);
      b.disabled = done || mine;
      b.onclick = () => act((x) => takeQuest(x, q.id), (st) => { if (okSt(st)) { sfx('page'); toast(`의뢰를 받았어요: ${q.title}`); } goIn(); });
    }
  }
  if (inKind !== 'board') list.style.gridTemplateColumns = '';
  show('scrIn');
}
$('btnInBack').onclick = () => { sfx('tap'); goTown(); };

// ---------- 장수 화면(v1.1): 장비칸 3 · 소지품 4 · 부대 창고 ----------
$('btnEquip').onclick = () => { sfx('tap'); offBack = 'prep'; goOfficer(); };
let eqSel = 'liubei', offPickSel = null, offBack = 'prep';
const SLOT_NAME = { weapon: '무기', armor: '갑옷', acc: '보물' };
const FORGE_GAIN = 2;   // v2.0 강화 한 단계(items.FORGE_STEP과 같음)
function goOfficer() {
  mode = 'officer';
  const sl = slot(); if (!sl) return goTitle();
  if (!sl.roster[eqSel]) { const lk = leadOf(chB(sl)); eqSel = sl.roster[lk] ? lk : Object.keys(sl.roster)[0]; }   // v1.7: 유비가 떠난 뒤
  const keys = Object.keys(sl.roster), r = sl.roster[eqSel], O = OFFICERS[eqSel], C = CLASSES[r.cls];
  const S = officerStats(eqSel, r), B0 = officerStats(eqSel, { ...r, eq: {} });
  $('offName').textContent = O.name;
  $('offFace').src = FACE(eqSel);
  $('offCls').innerHTML = `${C.name}<span class="stars">${stars(r.cls)}</span> Lv${r.lv}`;
  $('offExpT').textContent = `경험치 ${r.exp} / 100`;
  $('offExp').style.width = r.exp + '%';
  $('offSt').innerHTML = [['체력', 'hp'], ['공격', 'atk'], ['방어', 'def'], ['지력', 'int'], ['이동', 'move']].concat(S.sp ? [['책략점', 'sp']] : [])
    .map(([n, k]) => `<span>${n}</span><b>${S[k]}</b><span class="p">${S[k] > B0[k] ? '+' + (S[k] - B0[k]) : ''}</span>`).join('');
  // 기술(지금 쓸 수 있는 것 + 다음 단계에서 생길 것은 흐리게)
  const have = skillsOf({ key: eqSel, cls: r.cls }), need = promoNeed(r.cls);
  const nextSk = need ? CLASSES[need.to].skills.filter((k) => !have.includes(k)) : [];
  // 칸이 좁아 이름·책략점만(설명은 전투 기술 메뉴에), 누르면 설명을 알림으로
  $('offSkills').innerHTML = '<span class="skT">기술</span>' + (have.map((k) => `<button class="sk" data-sk="${k}"><b>${SKILLS[k].name}</b> ${SKILLS[k].sp}</button>`).join('')
    + nextSk.map((k) => `<button class="sk next" data-sk="${k}">다음 <b>${SKILLS[k].name}</b></button>`).join('') || '<span class="note">없음</span>');
  for (const b of $('offSkills').querySelectorAll('[data-sk]')) b.onclick = () => { const S = SKILLS[b.dataset.sk]; toast(`${S.name}: ${S.desc} (책략점 ${S.sp})`); };
  const clsImg = $('offClsImg'); clsImg.src = `img/p_${C.tier > 1 || !PIXEL_KEYS.includes(eqSel) ? r.cls : eqSel}.png`;
  clsImg.title = C.name;
  const promoTo = need ? CLASSES[need.to] : null, itemName = need ? ITEMS[need.item].name : '';
  const pb = $('offPromo'); pb.hidden = !promoTo;
  if (promoTo) {
    const okLv = r.lv >= need.lv, okIt = sl.bag[need.item] > 0;
    pb.textContent = okLv ? `${itemName}로 전직 → ${promoTo.name}${stars(need.to)}${okIt ? '' : ` (${itemName} 필요)`}` : `전직 → ${promoTo.name} (Lv${need.lv}부터)`;
    pb.disabled = !okLv || !okIt;
    pb.onclick = () => act((x) => promote(x, eqSel), (st) => { if (okSt(st)) { sfx('lvup'); toast(`${promoTo.name}이(가) 되었어요!`); } goOfficer(); });
  }
  // 장비칸
  const eqBox = $('offEq'); eqBox.innerHTML = '';
  for (const s of ['weapon', 'armor', 'acc']) {
    const it = r.eq[s], b = document.createElement('button');
    b.className = 'eqSlot' + (it ? ' has' : '') + (offPickSel && offPickSel.from === 'eq' && offPickSel.slot === s ? ' sel' : '');
    b.innerHTML = it ? `<span class="ic">${icon(it)}</span>${ITEMS[it].name}` : `${SLOT_NAME[s]}<br>비어 있음`;
    b.onclick = () => { if (!it) return; sfx('tap'); offPickSel = { from: 'eq', slot: s, item: it }; goOfficer(); };
    eqBox.appendChild(b);
  }
  // 소지품
  const pBox = $('offPouch'); pBox.innerHTML = '';
  for (let i = 0; i < POUCH_MAX; i++) {
    const it = r.items[i], b = document.createElement('button');
    b.className = 'pcell' + (it ? ' has' : '') + (offPickSel && offPickSel.from === 'pouch' && offPickSel.idx === i ? ' sel' : '');
    b.innerHTML = it ? `<span class="ic">${icon(it)}</span>${ITEMS[it].name}` : '빈칸';
    b.onclick = () => { if (!it) return; sfx('tap'); offPickSel = { from: 'pouch', idx: i, item: it }; goOfficer(); };
    pBox.appendChild(b);
  }
  // 창고
  const stBox = $('offStore'); stBox.innerHTML = '';
  const order = ['weapon', 'armor', 'acc', 'tool', 'promo'];
  const items = Object.keys(sl.bag).filter((k) => sl.bag[k] > 0).sort((a, b) => order.indexOf(ITEMS[a].kind) - order.indexOf(ITEMS[b].kind));
  for (const k of items) {
    const I = ITEMS[k], b = document.createElement('button');
    const usable = I.kind === 'tool' || I.kind === 'promo' || I.kind === 'armor' || fitsCls(k, r.cls);
    b.className = 'scell' + (usable ? '' : ' no') + (offPickSel && offPickSel.from === 'store' && offPickSel.item === k ? ' sel' : '');
    b.innerHTML = `<span class="ic">${icon(k)}</span>${I.name}<span class="n">${sl.bag[k]}</span>`;
    b.onclick = () => { sfx('tap'); offPickSel = { from: 'store', item: k }; goOfficer(); };
    stBox.appendChild(b);
  }
  if (!items.length) stBox.innerHTML = '<p class="note">창고가 비어 있어요. 마을 가게에서 살 수 있어요</p>';
  // 고른 물건: 아래 띠에 크게(⑤ #19)
  const txt = $('offPickText'), btns = $('offPickBtns'); btns.innerHTML = '';
  const button = (label, fn, dis) => { const b = document.createElement('button'); b.className = 'mid'; b.textContent = label; b.disabled = !!dis; b.onclick = fn; btns.appendChild(b); };
  const done = (msg) => (st) => { if (okSt(st)) { sfx('buy'); if (msg) toast(msg); offPickSel = null; } else if (st === 'refused') toast('할 수 없어요'); goOfficer(); };
  const p = offPickSel;
  if (!p || (p.from === 'store' && !(sl.bag[p.item] > 0)) || (p.from === 'eq' && r.eq[p.slot] !== p.item) || (p.from === 'pouch' && r.items[p.idx] !== p.item)) {
    offPickSel = null;
    txt.innerHTML = '창고 물건을 누르면 끼우거나 소지품에 넣어요. 장비칸·소지품을 누르면 빼요';
  } else {
    const I = ITEMS[p.item];
    if (p.from === 'store') {
      if (I.kind === 'tool') {
        txt.innerHTML = `<b>${I.name}</b> ${I.desc} · <span class="ok">소지품에 넣으면 전투에서 ${O.name}이(가) 써요</span>`;
        button('소지품에 넣기', () => act((x) => toPouch(x, eqSel, p.item), done(`${I.name}을(를) 소지품에 넣었어요`)), r.items.length >= POUCH_MAX);
        if (r.items.length >= POUCH_MAX) txt.innerHTML += ' <span class="warn">(소지품이 꽉 찼어요)</span>';
      } else if (I.kind === 'promo') {
        txt.innerHTML = `<b>${I.name}</b> ${I.desc} · 위의 [전직] 버튼으로 써요`;
      } else if (!fitsCls(p.item, r.cls)) {
        txt.innerHTML = `<b>${I.name}</b> ${I.desc} · <span class="warn">이 장수는 쓸 수 없어요 (${fitText(p.item)})</span>`;
      } else {
        const after = officerStats(eqSel, { ...r, eq: { ...r.eq, [I.kind]: p.item } });
        const diff = ['atk', 'def', 'hp', 'int', 'move', 'sp'].filter((k) => after[k] !== S[k]).map((k) => `${{ atk: '공격', def: '방어', hp: '체력', int: '지력', move: '이동', sp: '책략점' }[k]} ${S[k]} → ${after[k]}`).join(', ');
        txt.innerHTML = `<b>${I.name}</b> ${I.desc} · <span class="ok">끼우면 ${diff || '그대로'}</span>`;
        button(r.eq[I.kind] ? '바꿔 끼우기' : '장착', () => act((x) => equip(x, eqSel, I.kind, p.item), done(`${O.name}이(가) ${I.name}을(를) 끼웠어요`)));
      }
    } else if (p.from === 'eq') {
      txt.innerHTML = `<b>${I.name}</b> ${I.desc} · 빼면 창고로 가요`;
      button('빼기', () => act((x) => equip(x, eqSel, p.slot, null, p.item), done('창고에 넣었어요')));
    } else {
      txt.innerHTML = `<b>${I.name}</b> ${I.desc} · 빼면 창고로 가요`;
      button('빼기', () => act((x) => fromPouch(x, eqSel, p.idx, p.item), done('창고에 넣었어요')));
    }
    button('닫기', () => { offPickSel = null; goOfficer(); });
  }
  $('offPrev').onclick = () => { sfx('tap'); offPickSel = null; eqSel = keys[(keys.indexOf(eqSel) - 1 + keys.length) % keys.length]; goOfficer(); };
  $('offNext').onclick = () => { sfx('tap'); offPickSel = null; eqSel = keys[(keys.indexOf(eqSel) + 1) % keys.length]; goOfficer(); };
  show('scrOfficer');
}
$('btnOffBack').onclick = () => { sfx('tap'); offPickSel = null; resume(); };

// ---------- 전투 ----------
function closeView() { if (view) { view.destroy(); view = null; } }
function openView(st) {
  closeView(); mode = 'battle'; show(null);
  const sl = slot(), B = curB(sl), tr = sl.step === 'train';
  const S = clone(st);
  view = new BattleView(cv, S, {
    theme: themeOf(tr ? sl.train : sl.ch), bg: `img/bg_${B.bg}.jpg`, img, sfx, toast, confirm: confirmBox, title: tr ? `훈련 · ${chNo(sl.train)}장 ${B.name}` : `${chNo(sl.ch)}장 ${B.name}`, goal: B.goal,
    duel: () => save.duel !== false,
    who: (k) => ({ name: whoName(k), face: hasFace(k) ? FACE(k) : null }),
    save: (s) => {
      s.seq = (s.seq || 0) + 1;
      const snap = clone(s);                       // ⑦ #2: 재시도도 그때의 상태로
      return mutate(slotOp((x) => saveBattle(x, snap)), true).then((r) => {
        if (r === 'refused' && view && view.st === s) {   // ⑦ #3: 다른 창에서 더 진행됨
          toast('다른 화면에서 이 전투가 진행됐어요. 최신 상태로 다시 열어요');
          setTimeout(() => { const s2 = slot(); if (s2 && (s2.step === 'battle' || s2.step === 'train') && s2.battle) openView(s2.battle); else resume(); }, 0);
        }
        return r;
      });
    },
    result: (kind, s) => battleOver(kind, s),
  });
  if (S.result) battleOver(S.result, S);
  else if (S.turn === 1 && S.phase === 'p' && S.units.every((u) => !u.done)) toast(view.fieldNote());   // v2.8 이 싸움터의 날씨·화약통
}
let resNext = null, shownReport = null;
// 승리 결과 화면: 방금 이긴 전투(st)면 레벨 업까지, 다시 켰을 때(st 없음)는 저장된 보고만
function showWin(sl, B, st, failed, before = {}) {
  B = B || BATTLES[sl.ch];
  shownReport = `${sl.id}:${sl.ch}`;
  $('resTitle').textContent = '승리!';
  const rep = (sl && sl.report) || { reward: B.reward, loot: { gold: 0, items: {} }, conv: 0, quest: null };
  const list = (g) => [g.gold ? `💰 ${g.gold}냥` : '', ...Object.entries(g.items).map(([k, n]) => `${ITEMS[k].name} ${n}개`)].filter(Boolean).join(' · ');
  let html = `<p class="resNote">${list(rep.reward) || '보상 없음'}</p>`;
  if (rep.loot.gold || Object.keys(rep.loot.items).length) html += `<p class="resNote">전투 중 얻은 것: ${list(rep.loot)}</p>`;
  if (rep.quest) {
    const q = questById(rep.quest.id);
    html += rep.quest.ok ? `<p class="resNote ok">📜 의뢰 달성! 「${q.title}」 → ${list(q.reward)}</p>` : `<p class="resNote fail">📜 의뢰 「${q.title}」는 이루지 못했어요</p>`;
  }
  if (rep.conv) html += `<p class="resNote">창고가 꽉 차서 남는 물건은 ${rep.conv}냥으로 바꿨어요</p>`;
  for (const k of rep.gone || []) html += `<p class="resNote fail">${OFFICERS[k].name}을 지키지 못했어요… 지니던 물건은 창고에 있어요</p>`;
  if (sl && sl.guan) html += '<p class="resNote ok">관우가 서쪽 요새에 닿았어요! 이야기가 달라져요</p>';
  for (const k of rep.joined || []) html += `<div class="newMate"><img src="${FACE(k)}" alt=""><span>새 동료! ${OFFICERS[k].name} (${CLASSES[OFFICERS[k].cls].name})</span></div>`;
  const units = st ? st.units.filter((u) => u.side === 'p').map((u) => ({ key: u.key, lv: u.lv, exp: u.exp }))
    : Object.entries(sl.roster).filter(([k]) => (rep.party || sl.picks).includes(k)).map(([key, r]) => ({ key, lv: r.lv, exp: r.exp }));
  for (const u of units) {
    const b0 = before[u.key];
    html += `<div class="resRow"><img src="${FACE(u.key)}" alt=""><b>${OFFICERS[u.key].name}</b> Lv${u.lv}${b0 && u.lv > b0.lv ? ` <span class="lvup">▲${u.lv - b0.lv} 레벨 업!</span>` : ''}<div class="bar"><i style="width:${u.exp}%"></i></div></div>`;
  }
  $('resBody').innerHTML = html;
  $('btnResNext').textContent = '다음 이야기 ▶'; $('btnResHome').hidden = true;
  const goOn = () => { if (failed && pendingOps.length) { toast('먼저 [다시 저장]을 눌러 주세요'); resNext = goOn; return; } resume(); };
  resNext = goOn;
  closeView(); mode = 'result'; show('scrResult');
}
// v2.1 훈련 결과: 이기면 경험치·받은 돈 → [마을로 ▶](보고를 지운 뒤 마을), 지면 출전 전으로 마을
const resRows = (units, before) => units.map((u) => { const b0 = before[u.key];
  return `<div class="resRow"><img src="${FACE(u.key)}" alt=""><b>${OFFICERS[u.key].name}</b> Lv${u.lv}${b0 && u.lv > b0.lv ? ` <span class="lvup">▲${u.lv - b0.lv} 레벨 업!</span>` : ''}<div class="bar"><i style="width:${u.exp}%"></i></div></div>`; }).join('');
function showTrainWin(sl, st = null, before = {}, failed = false) {
  const rep = sl && sl.report;
  if (!rep || !Number.isInteger(rep.train)) return goTown();
  const B = BATTLES[rep.train];
  $('resTitle').textContent = '훈련 승리!';
  const units = st ? st.units.filter((u) => u.side === 'p').map((u) => ({ key: u.key, lv: u.lv, exp: u.exp }))
    : rep.party.filter((k) => sl.roster[k]).map((key) => ({ key, lv: sl.roster[key].lv, exp: sl.roster[key].exp }));
  $('resBody').innerHTML = `<p class="resNote">${chNo(rep.train)}장 ${B.name} 훈련 · 💰 ${rep.gold.toLocaleString()}냥</p>` + resRows(units, before);
  $('btnResNext').textContent = '마을로 ▶'; $('btnResHome').hidden = true;
  const goOn = () => { if (failed && pendingOps.length) { toast('먼저 [다시 저장]을 눌러 주세요'); resNext = goOn; return; }
    mutate(slotOp((x) => trainSeen(x)), true).then(() => goTown()); };
  resNext = goOn;
  closeView(); mode = 'result'; show('scrResult');
}
function trainOver(kind, st) {
  const sl = slot(), before = clone(sl.roster), B = curB(sl);
  if (kind === 'win') {
    sfx('win');
    mutate(slotOp((x) => trainWin(x, st)), true).then((r) => {
      const after = slot();
      if (r === 'refused' && after && after.step === 'train') { toast('결과를 저장하지 못했어요'); return; }
      showTrainWin(after, st, before, r === 'fail');
    });
    return;
  }
  sfx('lose');
  const ln = OFFICERS[leadOf(B)].name;
  $('resTitle').textContent = `${ln}가 물러났어요…`;
  $('resBody').innerHTML = sl.diff === 'easy' ? '<p>훈련에서 얻은 경험치는 그대로 남아요.<br>마을로 돌아가요.</p>' : '<p>훈련 전 상태로 마을에 돌아가요.<br>장비를 바꾸거나 더 쉬운 전투로 훈련해 보세요.</p>';
  $('btnResNext').textContent = '마을로 ▶'; $('btnResHome').hidden = true;
  resNext = () => mutate(slotOp((x) => trainLose(x, st)), true).then(() => resume());
  closeView(); mode = 'result'; show('scrResult');
}
function battleOver(kind, st) {
  const sl = slot(); if (!sl) return goTitle();
  if (sl.step === 'train') return trainOver(kind, st);
  const before = clone(sl.roster), B = BATTLES[sl.ch];
  if (kind === 'win') {
    sfx('win');
    mutate(slotOp((x) => winBattle(x, st)), true).then((r) => {
      const after = slot();
      if (r === 'refused' && after && after.step !== 'post') { toast('결과를 저장하지 못했어요'); return; }
      showWin(after, B, st, r === 'fail', before);
    });
  } else {
    sfx('lose');
    const ln = OFFICERS[leadOf(B)].name;
    $('resTitle').textContent = `${ln}가 물러났어요…`;
    $('resBody').innerHTML = sl.diff === 'easy' ? '<p>괜찮아요! 이번 전투에서 얻은 경험치는 그대로 남아요.<br>장비를 바꾸고 다시 싸워 봐요.</p>' : `<p>전투를 처음부터 다시 해요. 장비를 바꾸거나<br>${ln}${B.party ? '를 마을 칸에서 쉬게 해' : '를 다른 장수들 뒤에 두어'} 보세요.</p>`;
    if ((sl.ease || 0) < EASE_MAX) $('resBody').innerHTML += '<p class="resNote ok">우리가 버틴 덕에 적의 기세가 조금 꺾였어요.</p>';
    $('btnResNext').textContent = '다시 싸우기'; $('btnResHome').hidden = false;
    resNext = () => mutate(slotOp((x) => loseBattle(x, st)), true).then(() => resume());
    closeView(); mode = 'result'; show('scrResult');
  }
}
$('btnResNext').onclick = () => { sfx('tap'); const f = resNext; resNext = null; if (f) f(); };
$('btnResHome').onclick = () => { sfx('tap'); const sl = slot(); const st = sl && sl.battle; mutate(slotOp((x) => (x.step === 'train' ? trainLose(x, st, true) : loseBattle(x, st))), true).then(() => goTitle()); };
$('btnMenu').onclick = () => { sfx('tap'); syncDuel(); const sl = slot(); $('btnRetry').textContent = sl && sl.step === 'train' ? '훈련 그만두기' : '이 전투 처음부터'; $('scrMenu').hidden = false; };
function syncDuel() { $('btnDuel').textContent = `대결 화면: ${save.duel !== false ? '켜짐' : '꺼짐'}`; }
$('btnDuel').onclick = () => { sfx('tap'); const v = save.duel === false; mutate((s) => { s.duel = v; }, true).then(() => syncDuel()); };
$('btnTips').onclick = () => { sfx('tap'); $('toast').hidden = true; $('scrMenu').hidden = true; $('scrTips').hidden = false; };
$('btnTipsOk').onclick = () => { sfx('tap'); $('scrTips').hidden = true; };
$('btnMenuBack').onclick = () => { $('scrMenu').hidden = true; };
$('btnMenuHome').onclick = () => { $('scrMenu').hidden = true; goTitle(); };
$('btnRetry').onclick = () => {
  $('scrMenu').hidden = true;
  const sl = slot();
  if (sl && sl.step === 'train') { confirmBox('훈련을 그만두고 마을로 갈까요? 이번 훈련의 경험치는 남지 않아요.', () => { const st = view && view.st; mutate(slotOp((x) => trainLose(x, st, true)), true).then(() => resume()); }); return; }
  confirmBox('이 전투를 처음부터 다시 할까요?', () => { const st = view && view.st; mutate(slotOp((x) => loseBattle(x, st)), true).then(() => resume()); });
};
// 부 끝(v1.5): 다음 부가 있으면 [n부 시작 ▶] 하나, 마지막 부면 첫 화면으로
function showEnd() {
  const sl = slot(); if (!sl) return goTitle();
  const part = partOf(sl.ch, 'end'), more = !isFinal(sl), spring = sl.ch > MAIN_END;
  $('resTitle').textContent = more ? `제${part}부 끝!` : spring ? '한나라의 봄 — 도원의 깃발 완결' : `제${part}부 끝 — 도원의 깃발 완결`;   // v1.8: 마지막 부
  $('resBody').innerHTML = more ? `<p>${part}부의 전투를 모두 마쳤어요.<br>${part >= 4 ? '제갈량과 촉나라 장수들' : '유비와 형제들'}의 이야기는 ${part + 1}부에서 이어져요.</p>`
    : spring ? '<p>세 형제가 모두 살아 천하를 하나로 이었어요.<br>함께해 주셔서 고마워요.</p>'
    : '<p>모든 이야기를 마쳤어요. 함께해 주셔서 고마워요.</p><p class="resNote">맥성에서 관우가 서쪽 요새에 닿으면 다른 결말로 갈 수 있어요.</p>';
  const cyc = sl.cycle || 1, again = !more && cyc < CYCLE_MAX;   // v2.1: 완결이면 [n회차 시작 ▶] + [첫 화면]
  if (again) $('resBody').innerHTML += `<p class="resNote">${cyc + 1}회차: 장수·창고는 그대로, 돈은 절반, 적이 Lv+${CYCLE_LV * cyc} 강해져요</p>`;
  $('btnResNext').textContent = more ? `${part + 1}부 시작 ▶` : again ? `${cyc + 1}회차 시작 ▶` : '첫 화면으로'; $('btnResHome').hidden = !again;   // ⑦ v1.5 #8: 큰 버튼 하나(완결만 첫 화면 링크)
  resNext = more ? () => mutate(slotOp((x) => nextPart(x)), true).then((r) => whenSaved(r, () => resume()))
    : again ? () => confirmBox(`${cyc + 1}회차를 시작할까요? 1장부터 다시 하고, 돈은 절반이 돼요.`, () => mutate(slotOp((x) => newCycle(x)), true).then((r) => whenSaved(r, () => resume())))
    : () => goTitle();
  show('scrResult');
}

// v2.4 갈림길: 관우가 살아 돌아온 뒤 한 번 고름(되돌릴 수 없어 한 번 더 물음)
function showFork() {
  closeView(); mode = 'fork';
  $('resTitle').textContent = '갈림길 — 어디로 갈까요?';
  $('resBody').innerHTML = `<div class="fork"><button data-r="wei"><img src="${FACE('sunquan')}" alt=""><b>손권과 손을 잡는다</b><span>삼 형제가 함께 위나라를 치러 가요</span></button>`
    + `<button data-r="wu"><img src="${FACE('lvmeng')}" alt=""><b>형주를 되찾는다</b><span>오나라와 싸우는 원래 이야기로 가요. 관우·장비와는 헤어져요</span></button></div>`;
  for (const b of $('resBody').querySelectorAll('button')) b.onclick = () => { sfx('tap');
    confirmBox(b.dataset.r === 'wei' ? '손권과 손잡고 위나라를 치러 갈까요?' : '오나라와 싸우러 갈까요? 관우와 장비가 떠나게 돼요.', () => mutate(slotOp((x) => chooseRoute(x, b.dataset.r)), true).then((r) => whenSaved(r, () => resume()))); };
  $('btnResNext').hidden = true; $('btnResHome').hidden = true;
  show('scrResult');
}

// ---------- 그리기 반복 ----------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(100, Math.max(0, now - lastT)); lastT = now;
  if (view) view.draw(dt); else { ctx.fillStyle = '#2b2420'; ctx.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) suspendAudio(); else resumeAudio(); });

// ---------- 시작 ----------
readSave();
fit();
$('ver').textContent = 'v' + VERSION;
goTitle();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) {
      if (mode === 'title' && !saveFailed && !pendingOps.length) reg.waiting.postMessage('skip'); else waitingWorker = reg.waiting;
    }
    navigator.serviceWorker.ready.then(() => { $('offline').textContent = '오프라인 준비 완료'; });
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          if (mode === 'title' && !saveFailed && !pendingOps.length) nw.postMessage('skip'); else waitingWorker = nw;
        }
      });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && mode === 'title') { reloaded = true; location.reload(); } });
}

// 시험용 창구
window.__srsg = { get mode() { return mode; }, get save() { return save; }, get view() { return view; }, get town() { return townView; }, VERSION, slot, goIn };   // goIn: 시험에서 가게 화면 바로 열기
