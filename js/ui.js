// 도원의 깃발 — 화면 흐름·저장·그림 읽기
import {
  SAVE_KEY, SLOTS, loadSave, applyOp, newSlot, checkName, slotOf, storyDone, buyItem, equip, promote,
  beginBattle, saveBattle, winBattle, loseBattle, postDone, officerStats, joinOfficers,
} from './core.js';
import { BATTLES } from './data/battles.js';
import { STORY } from './data/story.js';
import { OFFICERS, CLASSES } from './data/units.js';
import { ITEMS, SHOP_BY_CH, BAG_MAX } from './data/items.js';
import { makeBattle } from './rules.js';
import { BattleView, W, H, FACE, PIXEL_FILES } from './view.js';
import { initAudio, sfx, setSound, suspendAudio, resumeAudio } from './audio.js';

export const VERSION = '1.0.3';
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
  if (r.status === 'newer') later(() => toast('새 버전 기록이라 이 앱에서는 저장하지 않아요'));
}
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
const SCREENS = ['scrTitle', 'scrWho', 'scrName', 'scrStory', 'scrPrep', 'scrShop', 'scrEquip', 'scrResult', 'scrMenu', 'scrConfirm'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 2200); }
function confirmBox(text, yes) {
  const back = SCREENS.find((s) => !$(s).hidden);
  $('cfText').textContent = text; $('scrConfirm').hidden = false;
  $('cfYes').onclick = () => { $('scrConfirm').hidden = true; yes(); };
  $('cfNo').onclick = () => { $('scrConfirm').hidden = true; };
}
const NAMES = { kongrong: '공융', taoqian: '도겸', soldier: '병사', villager: '마을 사람', narr: '' };
const whoName = (k) => (OFFICERS[k] ? OFFICERS[k].name : NAMES[k] ?? k);
const imgCache = new Map();
function img(src) {
  let e = imgCache.get(src);
  // 못 읽은 그림은 5초 뒤, 15초가 지나도 답이 없는 그림도 다시 시도(⑦ 중)
  if (e && !e.ok && ((e.fail && Date.now() - e.fail > 5000) || (!e.fail && Date.now() - e.start > 15000))) e = null;
  if (!e) { const im = new Image(); const ne = { im, ok: false, fail: 0, start: Date.now() }; e = ne; im.onload = () => { ne.ok = true; }; im.onerror = () => { ne.fail = Date.now(); }; im.src = src; imgCache.set(src, ne); }
  return e.ok ? e.im : null;
}
// 전투 도트 그림은 앱을 켤 때 미리 읽어 둔다(못 읽으면 다음에 다시 시도)
for (const f of PIXEL_FILES) img(f);

let mode = 'title';
let curId = null;
let view = null;
const slot = () => { const i = curId ? slotOf(save, curId) : -1; return i >= 0 ? save.slots[i] : null; };
const slotOp = (fn) => (s) => { const k = slotOf(s, curId); if (k < 0) return false; return fn(s.slots[k], s); };

// ---------- 첫 화면 ----------
let waitingWorker = null;
function goTitle() {
  if (waitingWorker && !saveFailed && !pendingOps.length) { waitingWorker.postMessage('skip'); waitingWorker = null; }
  closeView(); mode = 'title';
  const last = save.last >= 0 ? save.slots[save.last] : null;
  $('btnContinue').hidden = !last; $('btnOther').hidden = !last; $('btnStart').hidden = !!last;
  if (last) {
    $('contName').textContent = last.name;
    $('contSub').textContent = last.step === 'end' ? '1부를 끝냈어요' : `${last.ch + 1}장 ${BATTLES[Math.min(last.ch, 9)].name}${last.step === 'battle' && last.battle ? ` · ${last.battle.turn}턴부터` : ''}`;
  }
  syncSound();
  show('scrTitle');
}
function syncSound() { $('tSound').textContent = save.sound ? '소리 켜짐' : '소리 꺼짐'; setSound(save.sound); }
$('tSound').onclick = () => { initAudio(); const v = !save.sound; mutate((s) => { s.sound = v; }, true).then(() => { syncSound(); sfx('tap'); }); };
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
      b.innerHTML = `<img src="${FACE('liubei')}" alt=""><b></b><span></span><small></small>`;
      b.querySelector('b').textContent = p.name;
      b.querySelector('span').textContent = p.step === 'end' ? '1부 완료!' : `${p.ch + 1}장 ${BATTLES[Math.min(p.ch, 9)].name}`;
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
      if (ch === 0) startBattle(); else goPrep();
    })));
  } else if (sl.step === 'prep') { if (ch === 0) startBattle(); else goPrep(); }
  else if (sl.step === 'battle') { if (sl.battle) openView(sl.battle); else goPrep(); }
  else if (sl.step === 'post') playStory(STORY.post[ch] || [], () => mutate(slotOp((x) => postDone(x)), true).then((r) => whenSaved(r, () => resume())));
  else playStory(STORY.end || [], () => showEnd());
}

// ---------- 이야기 ----------
let story = null;
function playStory(scenes, done) {
  closeView(); mode = 'story';
  story = { lines: [], done, i: -1 };
  for (const sc of scenes) for (const l of sc.lines) story.lines.push({ ...l, bg: sc.bg });
  show('scrStory');
  nextLine();
}
function nextLine() {
  if (!story) return;
  story.i += 1;
  if (story.i >= story.lines.length) { const d = story.done; story = null; d(); return; }
  const l = story.lines[story.i];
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
  $('prepTitle').textContent = `${sl.ch + 1}장 ${B.name}`;
  $('prepGoal').textContent = '목표: ' + B.goal;
  $('prepGold').textContent = sl.gold.toLocaleString();
  const max = B.start.length;
  const picks = sl.picks.filter((k) => sl.roster[k]);
  if (!picks.includes('liubei')) picks.unshift('liubei');
  const box = $('prepList'); box.innerHTML = '';
  for (const k of Object.keys(sl.roster)) {
    const r = sl.roster[k], S = officerStats(k, r), on = picks.includes(k);
    const b = document.createElement('button');
    b.className = 'card' + (on ? ' on' : '');
    b.innerHTML = `<img src="${FACE(k)}" alt=""><b>${OFFICERS[k].name}</b><span>${CLASSES[r.cls].name} Lv${r.lv}</span><span>체력 ${S.hp} · 공격 ${S.atk}</span>${k === 'liubei' ? '<span class="tag">꼭 나가요</span>' : on ? '<span class="tag">출전</span>' : ''}`;
    b.onclick = () => {
      if (k === 'liubei') { toast('유비는 늘 함께 나가요'); return; }
      sfx('tap');
      const next = on ? picks.filter((x) => x !== k) : picks.length < max ? picks.concat(k) : null;
      if (!next) { toast(`${max}명까지 나갈 수 있어요`); return; }
      mutate(slotOp((x) => { x.picks = next; })).then(() => goPrep());
    };
    box.appendChild(b);
  }
  $('prepCount').textContent = `${picks.length} / ${max}명`;
  show('scrPrep');
}
$('btnGo').onclick = () => startBattle();
function startBattle() {
  const sl = slot(); if (!sl) return goTitle();
  const B = BATTLES[sl.ch];
  const picks = sl.ch === 0 ? Object.keys(sl.roster) : sl.picks;
  const st = makeBattle(B, sl.roster, picks.includes('liubei') ? picks : ['liubei', ...picks], sl.diff, sl.bag);
  mutate(slotOp((x) => { joinOfficers(x); return beginBattle(x, st); }), true).then((r) => {
    if (r === 'refused') { const s2 = slot(); if (s2 && s2.step === 'battle' && s2.battle) openView(s2.battle); else toast('출전하지 못했어요'); return; }
    // 저장된 출전 번호(inst)를 그대로 씀
    whenSaved(r, () => { const s2 = slot(); openView(s2 && s2.step === 'battle' && s2.battle ? s2.battle : st); });
  });
}

// ---------- 상점·장비 ----------
$('btnShop').onclick = () => { sfx('tap'); goShop(); };
function goShop() {
  mode = 'shop';
  const sl = slot(); if (!sl) return goTitle();
  $('shopGold').textContent = sl.gold.toLocaleString();
  const box = $('shopList'); box.innerHTML = '';
  for (const k of SHOP_BY_CH[sl.ch] || []) {
    const I = ITEMS[k], b = document.createElement('button');
    b.className = 'item';
    b.innerHTML = `<b>${I.name}</b><span>${I.desc}</span><span class="price">💰 ${I.price}</span><span class="own">가진 것 ${(sl.bag[k] || 0) + Object.values(sl.roster).filter((r) => r.eq.weapon === k || r.eq.armor === k).length}개</span>`;
    b.disabled = sl.gold < I.price || (sl.bag[k] || 0) >= BAG_MAX;
    b.onclick = () => mutate(slotOp((x) => buyItem(x, k))).then((st) => { if (okSt(st)) { sfx('buy'); toast(`${I.name}을(를) 샀어요`); } goShop(); });
    box.appendChild(b);
  }
  show('scrShop');
}
$('btnShopBack').onclick = () => { sfx('tap'); goPrep(); };
$('btnEquip').onclick = () => { sfx('tap'); goEquip(); };
let eqSel = 'liubei';
function goEquip() {
  mode = 'equip';
  const sl = slot(); if (!sl) return goTitle();
  if (!sl.roster[eqSel]) eqSel = 'liubei';
  const box = $('eqUnits'); box.innerHTML = '';
  for (const k of Object.keys(sl.roster)) {
    const b = document.createElement('button'); b.className = 'card' + (k === eqSel ? ' on' : '');
    b.innerHTML = `<img src="${FACE(k)}" alt=""><b>${OFFICERS[k].name}</b><span>Lv${sl.roster[k].lv}</span>`;
    b.onclick = () => { sfx('tap'); eqSel = k; goEquip(); };
    box.appendChild(b);
  }
  const r = sl.roster[eqSel], S = officerStats(eqSel, r), C = CLASSES[r.cls];
  const det = $('eqDetail'); det.innerHTML = '';
  const stats = document.createElement('div'); stats.className = 'stats';
  stats.innerHTML = `<b style="font-size:21px">${OFFICERS[eqSel].name}</b> ${C.name} Lv${r.lv}<br>체력 ${S.hp} · 공격 ${S.atk} · 방어 ${S.def} · 지력 ${S.int}<br>무기: ${r.eq.weapon ? ITEMS[r.eq.weapon].name : '없음'}<br>갑옷: ${r.eq.armor ? ITEMS[r.eq.armor].name : '없음'}`;
  const promoTo = C.promo && r.cls === OFFICERS[eqSel].cls ? CLASSES[C.promo] : null;
  if (promoTo) {
    const pb = document.createElement('button'); pb.className = 'mid'; pb.style.marginTop = '8px';
    pb.textContent = `인수로 전직 → ${promoTo.name}`;
    pb.disabled = r.lv < 10 || !(sl.bag.seal > 0);
    pb.title = 'Lv10 이상 + 인수 1개';
    pb.onclick = () => mutate(slotOp((x) => promote(x, eqSel))).then((st) => { if (okSt(st)) { sfx('lvup'); toast(`${promoTo.name}이(가) 되었어요!`); } goEquip(); });
    stats.appendChild(document.createElement('br')); stats.appendChild(pb);
    const n = document.createElement('div'); n.className = 'note'; n.textContent = 'Lv10 이상 + 인수 1개가 있어야 해요'; stats.appendChild(n);
  }
  det.appendChild(stats);
  const bag = document.createElement('div'); bag.className = 'bag';
  for (const [k, n] of Object.entries(sl.bag)) {
    const I = ITEMS[k]; if (I.kind !== 'weapon' && I.kind !== 'armor') continue;
    const b = document.createElement('button'); b.className = 'item';
    const after = officerStats(eqSel, { ...r, eq: { ...r.eq, [I.kind]: k } });
    b.innerHTML = `<b>${I.name} ×${n}</b><span>${I.desc}</span><span class="own">끼우면 ${I.kind === 'weapon' ? `공격 ${S.atk} → ${after.atk}` : `방어 ${S.def} → ${after.def}`}</span>`;
    b.onclick = () => mutate(slotOp((x) => equip(x, eqSel, I.kind, k))).then((st) => { if (okSt(st)) sfx('buy'); goEquip(); });
    bag.appendChild(b);
  }
  for (const slotName of ['weapon', 'armor']) if (r.eq[slotName]) {
    const b = document.createElement('button'); b.className = 'item';
    b.innerHTML = `<b>${ITEMS[r.eq[slotName]].name} 빼기</b><span>가방으로 돌려놓아요</span>`;
    b.onclick = () => mutate(slotOp((x) => equip(x, eqSel, slotName, null))).then(() => goEquip());
    bag.appendChild(b);
  }
  if (!bag.children.length) bag.innerHTML = '<p class="note">끼울 무기·갑옷이 없어요. 상점에서 살 수 있어요.</p>';
  det.appendChild(bag);
  show('scrEquip');
}
$('btnEquipBack').onclick = () => { sfx('tap'); goPrep(); };

// ---------- 전투 ----------
function closeView() { if (view) { view.destroy(); view = null; } }
function openView(st) {
  closeView(); mode = 'battle'; show(null);
  const sl = slot(), B = BATTLES[sl.ch];
  const S = clone(st);
  view = new BattleView(cv, S, {
    img, sfx, toast, confirm: confirmBox, title: `${sl.ch + 1}장 ${B.name}`, goal: B.goal,
    save: (s) => {
      s.seq = (s.seq || 0) + 1;
      const snap = clone(s);                       // ⑦ #2: 재시도도 그때의 상태로
      return mutate(slotOp((x) => saveBattle(x, snap)), true).then((r) => {
        if (r === 'refused' && view && view.st === s) {   // ⑦ #3: 다른 창에서 더 진행됨
          toast('다른 화면에서 이 전투가 진행됐어요. 최신 상태로 다시 열어요');
          setTimeout(() => { const s2 = slot(); if (s2 && s2.step === 'battle' && s2.battle) openView(s2.battle); else resume(); }, 0);
        }
        return r;
      });
    },
    result: (kind, s) => battleOver(kind, s),
  });
  if (S.result) battleOver(S.result, S);
}
let resNext = null;
function battleOver(kind, st) {
  const sl = slot(); if (!sl) return goTitle();
  const before = clone(sl.roster), B = BATTLES[sl.ch];
  if (kind === 'win') {
    sfx('win');
    mutate(slotOp((x) => winBattle(x, st)), true).then((r) => {
      const after = slot();
      if (r === 'refused' && after && after.step !== 'post') { toast('결과를 저장하지 못했어요'); return; }
      const failed = r === 'fail';
      $('resTitle').textContent = '승리!';
      let html = `<p>💰 ${B.reward.gold} 냥${Object.keys(B.reward.items).length ? ' · ' + Object.entries(B.reward.items).map(([k, n]) => `${ITEMS[k].name} ${n}개`).join(', ') : ''}</p>`;
      for (const u of st.units) {
        if (u.side !== 'p') continue;
        const b0 = before[u.key];
        html += `<div class="resRow"><img src="${FACE(u.key)}" alt=""><b>${OFFICERS[u.key].name}</b> Lv${u.lv}${b0 && u.lv > b0.lv ? ` <span class="lvup">▲${u.lv - b0.lv} 레벨 업!</span>` : ''}<div class="bar"><i style="width:${u.exp}%"></i></div></div>`;
      }
      $('resBody').innerHTML = html;
      $('btnResNext').textContent = '다음 이야기 ▶'; $('btnResHome').hidden = true;
      const goOn = () => { if (failed && pendingOps.length) { toast('먼저 [다시 저장]을 눌러 주세요'); resNext = goOn; return; } resume(); };
      resNext = goOn;
      closeView(); show('scrResult');
    });
  } else {
    sfx('lose');
    $('resTitle').textContent = '유비가 물러났어요…';
    $('resBody').innerHTML = sl.diff === 'easy' ? '<p>괜찮아요! 이번 전투에서 얻은 경험치는 그대로 남아요.<br>장비를 바꾸고 다시 싸워 봐요.</p>' : '<p>전투를 처음부터 다시 해요. 장비를 바꾸거나<br>유비를 형제들 뒤에 두어 보세요.</p>';
    $('btnResNext').textContent = '다시 싸우기'; $('btnResHome').hidden = false;
    resNext = () => mutate(slotOp((x) => loseBattle(x, st)), true).then(() => resume());
    closeView(); show('scrResult');
  }
}
$('btnResNext').onclick = () => { sfx('tap'); const f = resNext; resNext = null; if (f) f(); };
$('btnResHome').onclick = () => { sfx('tap'); const sl = slot(); const st = sl && sl.battle; mutate(slotOp((x) => loseBattle(x, st)), true).then(() => goTitle()); };
$('btnMenu').onclick = () => { sfx('tap'); $('scrMenu').hidden = false; };
$('btnMenuBack').onclick = () => { $('scrMenu').hidden = true; };
$('btnMenuHome').onclick = () => { $('scrMenu').hidden = true; goTitle(); };
$('btnRetry').onclick = () => { $('scrMenu').hidden = true; confirmBox('이 전투를 처음부터 다시 할까요?', () => { const st = view && view.st; mutate(slotOp((x) => loseBattle(x, st)), true).then(() => resume()); }); };
function showEnd() {
  $('resTitle').textContent = '제1부 끝!';
  $('resBody').innerHTML = '<p>열 번의 전투를 모두 마쳤어요.<br>유비와 형제들의 이야기는 2부에서 이어져요.</p>';
  $('btnResNext').textContent = '첫 화면으로'; $('btnResHome').hidden = true;
  resNext = () => goTitle();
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
window.__srsg = { get mode() { return mode; }, get save() { return save; }, get view() { return view; }, VERSION, slot };
