// 병과·장수·일반 병사 표 (⑤ 처리표 #1·#6·#7 기준)
// type: 상성 분류 inf(보병 계열)·cav(기병)·arc(궁병)·none / foot: 걷는 무리(지형 비용표 foot), horse: 말
// v1.4: 7갈래 × 3단계. root = 갈래(무리), tier = 단계, next = 다음 단계, sp = 병과 책략점, skills = 그 단계에서 새로 얻는 기술
// type: 상성 분류 inf·cav·car·arc·none / walk: foot(걷기)·horse(말)·cart(전차 — 숲·산 못 감)
export const CLASSES = {
  lord:  { name: '군주',     root: 'lord', tier: 1, next: 'lord2', type: 'none', walk: 'foot',  move: 5, range: [1, 1], sp: 4,  skills: ['shove'] },
  lord2: { name: '대군주',   root: 'lord', tier: 2, next: 'lord3', type: 'none', walk: 'foot',  move: 5, range: [1, 1], sp: 6,  skills: ['rally'] },
  lord3: { name: '영웅',     root: 'lord', tier: 3,                type: 'none', walk: 'foot',  move: 5, range: [1, 1], sp: 8,  skills: ['smite'] },
  inf:   { name: '보병',     root: 'inf',  tier: 1, next: 'inf2',  type: 'inf',  walk: 'foot',  move: 4, range: [1, 1], sp: 4,  skills: ['guard', 'shove', 'watch', 'rock'] },
  inf2:  { name: '창병',     root: 'inf',  tier: 2, next: 'inf3',  type: 'inf',  walk: 'foot',  move: 4, range: [1, 1], sp: 6,  skills: ['thrust', 'pull'] },
  inf3:  { name: '근위병',   root: 'inf',  tier: 3,                type: 'inf',  walk: 'foot',  move: 4, range: [1, 1], sp: 8,  skills: ['ward'] },
  cav:   { name: '기병',     root: 'cav',  tier: 1, next: 'cav2',  type: 'cav',  walk: 'horse', move: 6, range: [1, 1], sp: 4,  skills: ['charge'] },
  cav2:  { name: '경기병',   root: 'cav',  tier: 2, next: 'cav3',  type: 'cav',  walk: 'horse', move: 7, range: [1, 1], sp: 6,  skills: ['rush'] },
  cav3:  { name: '호위기병', root: 'cav',  tier: 3,                type: 'cav',  walk: 'horse', move: 7, range: [1, 1], sp: 8,  skills: ['raid'] },
  car:   { name: '전차병',   root: 'car',  tier: 1, next: 'car2',  type: 'car',  walk: 'cart',  move: 5, range: [1, 1], sp: 4,  skills: ['break'] },
  car2:  { name: '중전차',   root: 'car',  tier: 2, next: 'car3',  type: 'car',  walk: 'cart',  move: 5, range: [1, 1], sp: 6,  skills: ['trample'] },
  car3:  { name: '철갑전차', root: 'car',  tier: 3,                type: 'car',  walk: 'cart',  move: 6, range: [1, 1], sp: 8,  skills: [] },
  arc:   { name: '궁병',     root: 'arc',  tier: 1, next: 'arc2',  type: 'arc',  walk: 'foot',  move: 4, range: [2, 2], sp: 4,  skills: ['volley', 'watch', 'rock'] },
  arc2:  { name: '노병',     root: 'arc',  tier: 2, next: 'arc3',  type: 'arc',  walk: 'foot',  move: 4, range: [2, 2], sp: 6,  skills: ['aim'] },
  arc3:  { name: '연노병',   root: 'arc',  tier: 3,                type: 'arc',  walk: 'foot',  move: 4, range: [2, 3], sp: 8,  skills: ['snap'] },
  str:   { name: '책사',     root: 'str',  tier: 1, next: 'str2',  type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 0,  skills: [] },
  str2:  { name: '군사',     root: 'str',  tier: 2, next: 'str3',  type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 4,  skills: ['mend', 'wind'] },
  str3:  { name: '대군사',   root: 'str',  tier: 3,                type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 8,  skills: ['blaze'] },
  sor:   { name: '도사',     root: 'sor',  tier: 1, next: 'sor2',  type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 10, skills: ['bolt', 'rain'] },
  sor2:  { name: '술사',     root: 'sor',  tier: 2, next: 'sor3',  type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 14, skills: ['confuse'] },
  sor3:  { name: '방사',     root: 'sor',  tier: 3,                type: 'none', walk: 'foot',  move: 4, range: [1, 1], sp: 18, skills: ['storm'] },
  ban:   { name: '도적',     root: 'ban',  tier: 1,                type: 'inf',  walk: 'foot',  move: 4, range: [1, 1], sp: 0,  skills: [] },   // 적 전용
};
// 전직 때 단계마다 한 번 더하는 값, 전직에 필요한 레벨·물건(다음 단계 tier 기준)
export const PROMO_BONUS = { hp: 10, atk: 4, def: 3, int: 2 };
export const PROMO_NEED = { 2: { lv: 10, item: 'seal' }, 3: { lv: 15, item: 'tally' } };
// 갈래에서 지금 단계까지 얻은 병과 기술(1단계부터 차례로)
export function classSkills(cls) {
  const C = CLASSES[cls]; if (!C) return [];
  const out = [];
  for (const k of Object.keys(CLASSES)) { const c = CLASSES[k]; if (c.root === C.root && c.tier <= C.tier) out.push(...c.skills); }
  return out;
}
// from에서 next를 따라 to에 닿는지(같으면 true)
export function reaches(from, to) {
  for (let c = from, i = 0; c && CLASSES[c] && i < 5; c = CLASSES[c].next, i++) if (c === to) return true;
  return false;
}

// v2.2 난이도: 적 장수·병사의 레벨당 공격(시험 봇으로 맞춤, 버림)
export const ENEMY_ATK = 2.6, SOLDIER_ATK = 1.8, ENEMY_HP = 5, SOLDIER_HP = 5;
// 장수: base = Lv1 {hp, atk, def, int}, grow = 레벨당, sp = 책략점 최대, skills = 쓸 수 있는 책략
// face/sprite = 그림 이름(img/face_*.png, img/unit_*.png)
export const OFFICERS = {
  liubei:   { name: '유비',   cls: 'lord', base: { hp: 56, atk: 15, def: 10, int: 12 }, grow: { hp: 5, atk: 3, def: 1, int: 1 }, sp: 12, skills: ['heal'] },
  guanyu:   { name: '관우',   cls: 'inf',  base: { hp: 58, atk: 20, def: 9, int: 9 },  grow: { hp: 7, atk: 3, def: 1, int: 2 }, sp: 5,  skills: ['azure'] },
  zhangfei: { name: '장비',   cls: 'cav',  base: { hp: 64, atk: 21, def: 7, int: 6 },  grow: { hp: 6, atk: 3.5, def: 1, int: 0 }, sp: 5,  skills: ['roar'] },
  jianyong: { name: '간옹',   cls: 'arc',  base: { hp: 40, atk: 12, def: 6, int: 10 }, grow: { hp: 4, atk: 3, def: 1, int: 1 }, sp: 6,  skills: ['fire'] },
  zhaoyun:  { name: '조운',   cls: 'cav',  base: { hp: 62, atk: 19, def: 9, int: 9 },  grow: { hp: 6, atk: 3, def: 1, int: 2 }, sp: 6,  skills: ['lone'] },
  taishici: { name: '태사자', cls: 'arc',  base: { hp: 56, atk: 18, def: 8, int: 8 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  sunqian:  { name: '손건',   cls: 'str',  base: { hp: 42, atk: 10, def: 6, int: 14 }, grow: { hp: 3, atk: 1, def: 1, int: 3 }, sp: 14, skills: ['fire', 'heal'] },
  mizhu:    { name: '미축',   cls: 'str',  base: { hp: 42, atk: 9,  def: 7, int: 13 }, grow: { hp: 3, atk: 1, def: 1, int: 3 }, sp: 14, skills: ['heal'] },
  // 마을 주막에서 맞아들이는 장수(v1.1): 의용병 셋 + 7장 서주 마을의 미방
  mifang:   { name: '미방',   cls: 'inf',  base: { hp: 54, atk: 17, def: 9, int: 8 },  grow: { hp: 5, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  vol_inf:  { name: '의용 창병', cls: 'inf', base: { hp: 50, atk: 16, def: 8, int: 6 },  grow: { hp: 4, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  vol_arc:  { name: '의용 궁병', cls: 'arc', base: { hp: 40, atk: 15, def: 6, int: 7 },  grow: { hp: 3, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  vol_car:  { name: '의용 전차병', cls: 'car', base: { hp: 54, atk: 17, def: 9, int: 5 },  grow: { hp: 4, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  vol_sor:  { name: '의용 도사', cls: 'sor', base: { hp: 38, atk: 9,  def: 5, int: 14 }, grow: { hp: 3, atk: 1, def: 1, int: 2 }, sp: 0,  skills: [] },
  vol_cav:  { name: '의용 기병', cls: 'cav', base: { hp: 52, atk: 17, def: 7, int: 6 },  grow: { hp: 4, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 2부(v1.5)에 들어오는 장수: 제갈량(13장 앞), 황충·위연(2부 끝)
  zhugeliang: { name: '제갈량', cls: 'str', base: { hp: 46, atk: 10, def: 7, int: 19 }, grow: { hp: 3, atk: 1, def: 1, int: 4 }, sp: 18, skills: ['fire', 'heal', 'blaze', 'wind'] },
  huangzhong: { name: '황충', cls: 'arc',  base: { hp: 60, atk: 21, def: 9, int: 9 },  grow: { hp: 5, atk: 3.5, def: 1, int: 1 }, sp: 5,  skills: ['hundred'] },
  weiyan:   { name: '위연',   cls: 'inf',  base: { hp: 62, atk: 21, def: 9, int: 7 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 3부(v1.6): 방통(2부 끝), 마초(24장 앞), 법정(26장 앞)
  pangtong: { name: '방통',   cls: 'str',  base: { hp: 48, atk: 11, def: 7, int: 18 }, grow: { hp: 3, atk: 1, def: 1, int: 4 }, sp: 18, skills: ['fire', 'blaze', 'confuse'] },
  machao:   { name: '마초',   cls: 'cav',  base: { hp: 68, atk: 24, def: 10, int: 8 }, grow: { hp: 5, atk: 3.5, def: 1, int: 1 }, sp: 5,  skills: ['western'] },
  fazheng:  { name: '법정',   cls: 'str',  base: { hp: 46, atk: 10, def: 7, int: 17 }, grow: { hp: 3, atk: 1, def: 1, int: 4 }, sp: 16, skills: ['fire', 'heal', 'mend'] },
  // 4부(v1.7): 관우·장비를 이어받는 아들들(33장 앞, 부모의 레벨·병과로)
  guanxing: { name: '관흥',   cls: 'inf',  base: { hp: 56, atk: 19, def: 9, int: 9 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhangbao: { name: '장포',   cls: 'cav',  base: { hp: 62, atk: 20, def: 7, int: 6 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 5부(v1.8): 왕평·마대(41장 앞), 강유(42장 앞 — 41장에서는 적으로 나옴)
  wangping: { name: '왕평',   cls: 'inf',  base: { hp: 60, atk: 19, def: 10, int: 10 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  madai:    { name: '마대',   cls: 'cav',  base: { hp: 62, atk: 20, def: 9, int: 8 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  jiangwei: { name: '강유',   cls: 'inf',  base: { hp: 66, atk: 22, def: 10, int: 15 }, grow: { hp: 6, atk: 3, def: 1, int: 2 }, sp: 10, skills: ['fire'] },
  // v1.9: 이야기로 들어오는 관평(4장 앞)·주창(6장 앞), 주막에서 맞아들이는 이름 있는 장수 8명(성장값은 우리 장수 기준)
  guanping: { name: '관평',   cls: 'inf',  base: { hp: 54, atk: 17, def: 9, int: 9 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhoucang: { name: '주창',   cls: 'inf',  base: { hp: 60, atk: 18, def: 8, int: 5 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  liaohua:  { name: '요화',   cls: 'inf',  base: { hp: 56, atk: 17, def: 9, int: 8 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  maliang:  { name: '마량',   cls: 'str',  base: { hp: 42, atk: 9,  def: 6, int: 16 }, grow: { hp: 3, atk: 1, def: 1, int: 3 }, sp: 14, skills: ['fire', 'heal'] },
  chendao:  { name: '진도',   cls: 'cav',  base: { hp: 60, atk: 19, def: 9, int: 8 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  yanyan:   { name: '엄안',   cls: 'arc',  base: { hp: 60, atk: 20, def: 10, int: 9 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  wuyi:     { name: '오의',   cls: 'cav',  base: { hp: 64, atk: 20, def: 10, int: 9 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  dengzhi:  { name: '등지',   cls: 'str',  base: { hp: 46, atk: 10, def: 7, int: 17 }, grow: { hp: 3, atk: 1, def: 1, int: 3 }, sp: 16, skills: ['fire', 'heal', 'mend'] },
  zhangyi:  { name: '장의',   cls: 'inf',  base: { hp: 62, atk: 20, def: 11, int: 9 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  mazhong:  { name: '마충',   cls: 'arc',  base: { hp: 58, atk: 20, def: 9, int: 9 },  grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 동맹·적 장수(이름 있는 사람)
  gongsun:  { name: '공손찬', cls: 'cav',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  caocao:   { name: '조조',   cls: 'lord', base: { hp: 60, atk: 16, def: 10, int: 16 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 2 }, sp: 12, skills: ['fire'] },
  chengyz:  { name: '정원지', cls: 'ban',  base: { hp: 44, atk: 12, def: 6, int: 5 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0,  skills: [] },
  rebelboss:{ name: '황건 두령', cls: 'ban', base: { hp: 60, atk: 15, def: 8, int: 6 },  grow: { hp: ENEMY_HP - 1, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  dengmao:  { name: '등무',   cls: 'ban',  base: { hp: 40, atk: 11, def: 5, int: 5 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0,  skills: [] },
  huaxiong: { name: '화웅',   cls: 'cav',  base: { hp: 75, atk: 20, def: 10, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  lubu:     { name: '여포',   cls: 'cav',  base: { hp: 90, atk: 24, def: 12, int: 8 }, grow: { hp: ENEMY_HP + 1, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  guanhai:  { name: '관해',   cls: 'ban',  base: { hp: 70, atk: 19, def: 9, int: 6 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  jiling:   { name: '기령',   cls: 'inf',  base: { hp: 66, atk: 18, def: 10, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  chengong: { name: '진궁',   cls: 'str',  base: { hp: 48, atk: 11, def: 7, int: 17 }, grow: { hp: 3, atk: 1, def: 1, int: 2 }, sp: 16, skills: ['fire', 'heal'] },
  gaoshun:  { name: '고순',   cls: 'inf',  base: { hp: 64, atk: 18, def: 11, int: 8 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  liudai:   { name: '유대',   cls: 'cav',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  wangzhong:{ name: '왕충',   cls: 'inf',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiahoudun:{ name: '하후돈', cls: 'cav',  base: { hp: 72, atk: 21, def: 11, int: 8 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 2부 적 장수(v1.5)
  bianxi:   { name: '변희',   cls: 'inf',  base: { hp: 58, atk: 17, def: 9, int: 9 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  caoren:   { name: '조인',   cls: 'inf',  base: { hp: 74, atk: 20, def: 12, int: 9 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhangliao:{ name: '장료',   cls: 'cav',  base: { hp: 74, atk: 22, def: 11, int: 11 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhaofan:  { name: '조범',   cls: 'str',  base: { hp: 50, atk: 11, def: 8, int: 14 }, grow: { hp: 4, atk: 1, def: 1, int: 2 }, sp: 14, skills: ['fire', 'heal'] },
  hanxuan:  { name: '한현',   cls: 'lord', base: { hp: 64, atk: 16, def: 10, int: 10 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 8,  skills: [] },
  // 3부 적 장수(v1.6)
  zhangren: { name: '장임',   cls: 'arc',  base: { hp: 64, atk: 20, def: 10, int: 11 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiahouyuan:{ name: '하후연', cls: 'cav', base: { hp: 72, atk: 23, def: 11, int: 9 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhanghe:  { name: '장합',   cls: 'cav',  base: { hp: 74, atk: 22, def: 12, int: 13 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  yujin:    { name: '우금',   cls: 'inf',  base: { hp: 76, atk: 21, def: 13, int: 10 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  pangde:   { name: '방덕',   cls: 'cav',  base: { hp: 78, atk: 24, def: 11, int: 8 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  // 4부 적 장수(v1.7). trait 'rattan' = 등갑(물리 피해 절반, 불 2배)
  xuhuang:  { name: '서황',   cls: 'inf',  base: { hp: 76, atk: 23, def: 12, int: 10 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  lvmeng:   { name: '여몽',   cls: 'str',  base: { hp: 58, atk: 15, def: 9, int: 17 }, grow: { hp: ENEMY_HP - 1, atk: ENEMY_ATK, def: 1, int: 2 }, sp: 16, skills: ['fire', 'heal'] },
  zhuran:   { name: '주연',   cls: 'inf',  base: { hp: 72, atk: 22, def: 11, int: 10 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  handang:  { name: '한당',   cls: 'arc',  base: { hp: 68, atk: 21, def: 10, int: 10 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  luxun:    { name: '육손',   cls: 'str',  base: { hp: 60, atk: 14, def: 9, int: 19 }, grow: { hp: 4, atk: 1, def: 1, int: 3 }, sp: 20, skills: ['fire', 'blaze', 'heal'] },
  menghuo:  { name: '맹획',   cls: 'inf',  base: { hp: 84, atk: 24, def: 11, int: 7 },  grow: { hp: ENEMY_HP + 1, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhurong:  { name: '축융',   cls: 'cav',  base: { hp: 70, atk: 23, def: 10, int: 9 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  wutugu:   { name: '올돌골', cls: 'inf',  base: { hp: 90, atk: 24, def: 12, int: 5 },  grow: { hp: ENEMY_HP + 1, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [], trait: 'rattan' },
  // 5부 적 장수(v1.8)
  simayi:   { name: '사마의', cls: 'str',  base: { hp: 64, atk: 14, def: 10, int: 20 }, grow: { hp: 4, atk: 1, def: 1, int: 3 }, sp: 22, skills: ['fire', 'blaze', 'heal'] },
  xiahoumao:{ name: '하후무', cls: 'cav',  base: { hp: 64, atk: 18, def: 9, int: 6 },  grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  haozhao:  { name: '학소',   cls: 'arc',  base: { hp: 70, atk: 21, def: 12, int: 12 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  caozhen:  { name: '조진',   cls: 'inf',  base: { hp: 74, atk: 21, def: 12, int: 11 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  // v2.2 일기토·설득으로 만나는 장수(성장은 우리 장수 기준 — 설득하면 동료가 됨)
  housheng: { name: '후성', cls: 'cav', base: { hp: 58, atk: 18, def: 8, int: 7 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  weixu: { name: '위속', cls: 'inf', base: { hp: 60, atk: 17, def: 9, int: 7 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  songxian: { name: '송헌', cls: 'cav', base: { hp: 56, atk: 18, def: 8, int: 8 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  wulan: { name: '오란', cls: 'inf', base: { hp: 62, atk: 19, def: 9, int: 7 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  leitong: { name: '뇌동', cls: 'inf', base: { hp: 64, atk: 20, def: 8, int: 6 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  liyan: { name: '이엄', cls: 'cav', base: { hp: 64, atk: 20, def: 10, int: 11 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  mengda: { name: '맹달', cls: 'inf', base: { hp: 60, atk: 19, def: 9, int: 11 }, grow: { hp: 6, atk: 3, def: 1, int: 1 }, sp: 0,  skills: [] },
  huangquan: { name: '황권', cls: 'str', base: { hp: 46, atk: 10, def: 7, int: 17 }, grow: { hp: 3, atk: 1, def: 1, int: 3 }, sp: 16, skills: ['fire', 'heal', 'mend'] },
  kongxiu: { name: '공수', cls: 'inf', base: { hp: 56, atk: 16, def: 8, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  qinqi: { name: '진기', cls: 'cav', base: { hp: 58, atk: 17, def: 8, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  caopi: { name: '조비', cls: 'cav', base: { hp: 66, atk: 20, def: 9, int: 12 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },   // v2.4
  xuchu: { name: '허저', cls: 'inf', base: { hp: 84, atk: 24, def: 11, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  caiyang: { name: '채양', cls: 'inf', base: { hp: 62, atk: 18, def: 9, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  lidian: { name: '이전', cls: 'cav', base: { hp: 66, atk: 19, def: 11, int: 12 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiahouen: { name: '하후은', cls: 'cav', base: { hp: 62, atk: 18, def: 9, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhangyun: { name: '장윤', cls: 'inf', base: { hp: 60, atk: 17, def: 10, int: 8 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  chenying: { name: '진응', cls: 'inf', base: { hp: 62, atk: 19, def: 9, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  baolong: { name: '포륭', cls: 'arc', base: { hp: 58, atk: 18, def: 8, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  lengbao: { name: '냉포', cls: 'inf', base: { hp: 62, atk: 19, def: 10, int: 8 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiahoude: { name: '하후덕', cls: 'cav', base: { hp: 66, atk: 20, def: 10, int: 8 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  liyi: { name: '이이', cls: 'inf', base: { hp: 66, atk: 20, def: 10, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiejing: { name: '사정', cls: 'inf', base: { hp: 64, atk: 20, def: 10, int: 7 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  jinhuan: { name: '금환삼결', cls: 'ban', base: { hp: 70, atk: 21, def: 9, int: 5 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  hande: { name: '한덕', cls: 'cav', base: { hp: 70, atk: 21, def: 10, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
  wangshuang: { name: '왕쌍', cls: 'inf', base: { hp: 80, atk: 24, def: 11, int: 6 }, grow: { hp: ENEMY_HP, atk: ENEMY_ATK, def: 1, int: 1 }, sp: 0,  skills: [] },
};
// 이름 없는 병사(전투 데이터에서 레벨만 정함)
export const SOLDIERS = {
  rebel:  { name: '황건적',   cls: 'ban', base: { hp: 30, atk: 10, def: 4, int: 3 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  rebelA: { name: '황건 궁병', cls: 'arc', base: { hp: 26, atk: 10, def: 3, int: 3 }, grow: { hp: SOLDIER_HP - 1, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  inf:    { name: '보병',     cls: 'inf', base: { hp: 36, atk: 12, def: 6, int: 4 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  cav:    { name: '기병',     cls: 'cav', base: { hp: 36, atk: 13, def: 5, int: 4 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  arc:    { name: '궁병',     cls: 'arc', base: { hp: 30, atk: 12, def: 4, int: 5 },  grow: { hp: SOLDIER_HP - 1, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  str:    { name: '책사',     cls: 'str', base: { hp: 40, atk: 9,  def: 5, int: 12 }, grow: { hp: SOLDIER_HP - 1, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 10, skills: ['fire', 'heal'] },
  car:    { name: '전차병',   cls: 'car', base: { hp: 40, atk: 14, def: 7, int: 3 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  sor:    { name: '황건 도사', cls: 'sor', base: { hp: 28, atk: 7,  def: 4, int: 11 }, grow: { hp: SOLDIER_HP - 1, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  // 4부 남만(v1.7)
  manbing: { name: '남만병',  cls: 'ban', base: { hp: 38, atk: 13, def: 5, int: 3 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [] },
  tengjia: { name: '등갑병',  cls: 'inf', base: { hp: 40, atk: 13, def: 7, int: 3 },  grow: { hp: SOLDIER_HP, atk: SOLDIER_ATK, def: 1, int: 1 }, sp: 0, skills: [], trait: 'rattan' },
};
export const ROSTER_START = ['liubei', 'guanyu', 'zhangfei'];
export const MAX_LV = 30;
