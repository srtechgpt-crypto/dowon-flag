import { CLASSES } from './units.js';
// 물건 표: 무기(공격+), 갑옷(방어+), 보물(acc, 여러 능력), 도구(전투에서 쓰면 사라짐), 인수(전직)
// fits: 쓸 수 있는 병과 무리(GROUP). 없으면 누구나. ic: 그림이 없을 때 대신 보이는 글자 그림
export const ITEMS = {
  sword1:  { name: '단련한 검',   kind: 'weapon', atk: 3, price: 200,  fits: ['lord', 'inf', 'str', 'sor'], ic: '🗡️', desc: '공격 +3' },
  sword2:  { name: '청강검',     kind: 'weapon', atk: 6, price: 600,  fits: ['lord', 'inf', 'str', 'sor'], ic: '⚔️', desc: '공격 +6' },
  spear1:  { name: '긴 창',      kind: 'weapon', atk: 4, price: 300,  fits: ['inf', 'cav', 'car'], ic: '🔱', desc: '공격 +4' },
  spear2:  { name: '철창',       kind: 'weapon', atk: 7, price: 750,  fits: ['inf', 'cav', 'car'], ic: '🔱', desc: '공격 +7' },
  bow1:    { name: '강궁',       kind: 'weapon', atk: 4, price: 300,  fits: ['arc'], ic: '🏹', desc: '공격 +4' },
  bow2:    { name: '철태궁',     kind: 'weapon', atk: 7, price: 750,  fits: ['arc'], ic: '🏹', desc: '공격 +7' },
  sword3:  { name: '용린검',     kind: 'weapon', atk: 9, price: 950,  fits: ['lord', 'inf', 'str', 'sor'], ic: '⚔️', desc: '공격 +9' },
  spear3:  { name: '강철 장창',   kind: 'weapon', atk: 10, price: 1000, fits: ['inf', 'cav', 'car'], ic: '🔱', desc: '공격 +10' },
  bow3:    { name: '각궁',       kind: 'weapon', atk: 10, price: 1000, fits: ['arc'], ic: '🏹', desc: '공격 +10' },
  sword4:  { name: '칠성보검',   kind: 'weapon', atk: 12, price: 1400, fits: ['lord', 'inf', 'str', 'sor'], ic: '⚔️', desc: '공격 +12' },
  spear4:  { name: '용두창',     kind: 'weapon', atk: 13, price: 1450, fits: ['inf', 'cav', 'car'], ic: '🔱', desc: '공격 +13' },
  bow4:    { name: '연노',       kind: 'weapon', atk: 13, price: 1450, fits: ['arc'], ic: '🏹', desc: '공격 +13' },
  armor1:  { name: '가죽 갑옷',   kind: 'armor', def: 3, price: 200,  ic: '🥋', desc: '방어 +3' },
  armor2:  { name: '철갑',       kind: 'armor', def: 6, price: 600,  ic: '🛡️', desc: '방어 +6' },
  armor3:  { name: '쇄자갑',     kind: 'armor', def: 9, price: 1100, ic: '🛡️', desc: '방어 +9' },
  armor4:  { name: '명광개',     kind: 'armor', def: 12, price: 1600, ic: '🛡️', desc: '방어 +12' },
  armor5:  { name: '용린갑',     kind: 'armor', def: 15, price: 2100, ic: '🛡️', desc: '방어 +15' },
  // v2.0 명품(3부부터 행상인) — 쓰는 무리 제한 없음
  qinglong:{ name: '청룡언월도', kind: 'weapon', atk: 18, price: 12000, ic: '🐉', desc: '공격 +18', rare: true },
  zhangba: { name: '장팔사모',   kind: 'weapon', atk: 18, price: 12000, ic: '🐍', desc: '공격 +18', rare: true },
  shuanggu:{ name: '쌍고검',     kind: 'weapon', atk: 16, price: 10000, ic: '⚔️', desc: '공격 +16', rare: true },
  baodiao: { name: '보조궁',     kind: 'weapon', atk: 17, price: 10000, ic: '🏹', desc: '공격 +17', rare: true },
  horse:   { name: '좋은 말',     kind: 'acc', move: 1, price: 800, fits: ['lord', 'inf', 'arc', 'str', 'sor'], ic: '🐎', desc: '이동 +1 (기병·전차는 못 씀)' },
  book:    { name: '병법서',     kind: 'acc', int: 3, sp: 4, price: 600, ic: '📘', desc: '지력 +3 · 책략점 +4' },
  charm:   { name: '호신부',     kind: 'acc', def: 2, hp: 10, price: 500, ic: '🧿', desc: '방어 +2 · 체력 +10' },
  jade:    { name: '옥 장식',     kind: 'acc', exp: 1.2, price: 900, ic: '💠', desc: '얻는 경험치 +20%' },
  chitu:   { name: '적토마',     kind: 'acc', move: 1, def: 3, price: 15000, ic: '🐎', desc: '이동 +1 · 방어 +3(기병도 씀)', rare: true },
  taiping: { name: '태평요술서', kind: 'acc', int: 6, sp: 8, price: 9000, ic: '📒', desc: '지력 +6 · 책략점 +8', rare: true },
  herb:    { name: '상처약',     kind: 'tool', heal: 30, price: 50,  ic: '🌿', desc: '체력 30 회복(곁 1칸까지)' },
  herb2:   { name: '좋은 상처약', kind: 'tool', heal: 80, price: 150, ic: '🍵', desc: '체력 80 회복(곁 1칸까지)' },
  bean:    { name: '콩떡',       kind: 'tool', spHeal: 6, price: 120, ic: '🍡', desc: '책략점 6 회복(곁 1칸까지)' },
  seal:    { name: '인수',       kind: 'promo', price: 500, ic: '🔖', desc: 'Lv10 이상 장수를 2단계 병과로 올림' },
  tally:   { name: '병부',       kind: 'promo', price: 1200, ic: '🐯', desc: 'Lv15 이상 2단계 장수를 3단계 병과로 올림' },
};
// v2.0 대장간 강화: 무기·갑옷 +1~+5, 단계마다 공격·방어 +2. 강화한 물건은 새 key「원래key+단계」(장비칸·창고는 지금처럼 key 문자열)
export const FORGE_MAX = 5, FORGE_STEP = 2, FORGE_COST = [500, 1000, 2000, 4000, 8000];
for (const k of Object.keys(ITEMS)) {   // 원래 물건 목록 그대로(파생을 다시 파생하지 않음, ⑤ v2.0 #2)
  const I = ITEMS[k];
  if ((I.kind !== 'weapon' && I.kind !== 'armor') || k.includes('+')) continue;
  let paid = 0;
  for (let n = 1; n <= FORGE_MAX; n++) {
    paid += FORGE_COST[n - 1];
    const stat = I.kind === 'weapon' ? 'atk' : 'def', v = (I[stat] || 0) + FORGE_STEP * n;
    ITEMS[`${k}+${n}`] = { ...I, name: `${I.name}+${n}`, [stat]: v, price: I.price + paid, base: k, plus: n, desc: `${I.kind === 'weapon' ? '공격' : '방어'} +${v}` };
  }
}
export const forgeNext = (k) => { const I = ITEMS[k]; if (!I || (I.kind !== 'weapon' && I.kind !== 'armor') || (I.plus || 0) >= FORGE_MAX) return null; return { key: `${I.base || k}+${(I.plus || 0) + 1}`, cost: FORGE_COST[I.plus || 0] }; };
export const BAG_MAX = 20;    // 창고: 물건 한 가지당 최대 개수
export const POUCH_MAX = 4;   // 장수 한 명의 소지품 칸(도구만)
export const EQ_SLOTS = ['weapon', 'armor', 'acc'];
export const sellPrice = (k) => Math.floor(ITEMS[k].price / 2);
// 병과 → 무리(전직해도 무리는 같음, ⑤ #14)
// 병과 → 무리(전직해도 무리는 같음). 도적은 보병 무리로 셈(의뢰 집계)
export const GROUP = Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [k, c.root === 'ban' ? 'inf' : c.root]));
export const GROUP_NAME = { lord: '군주', inf: '보병', cav: '기병', car: '전차병', arc: '궁병', str: '책사', sor: '주술사' };
export const fitsCls = (item, cls) => { const I = ITEMS[item]; return !!I && (!I.fits || I.fits.includes(GROUP[cls])); };
export const fitText = (item) => { const I = ITEMS[item]; return !I.fits ? '누구나' : I.fits.map((g) => GROUP_NAME[g]).join('·'); };
