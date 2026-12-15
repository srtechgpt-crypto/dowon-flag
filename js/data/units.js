// 병과·장수·일반 병사 표 (⑤ 처리표 #1·#6·#7 기준)
// type: 상성 분류 inf(보병 계열)·cav(기병)·arc(궁병)·none / foot: 걷는 무리(지형 비용표 foot), horse: 말
export const CLASSES = {
  lord:  { name: '군주',   type: 'none', walk: 'foot',  move: 5, range: [1, 1], promo: 'lord2' },
  lord2: { name: '대군주', type: 'none', walk: 'foot',  move: 5, range: [1, 1] },
  inf:   { name: '보병',   type: 'inf',  walk: 'foot',  move: 4, range: [1, 1], promo: 'inf2' },
  inf2:  { name: '중보병', type: 'inf',  walk: 'foot',  move: 4, range: [1, 1] },
  cav:   { name: '기병',   type: 'cav',  walk: 'horse', move: 6, range: [1, 1], promo: 'cav2' },
  cav2:  { name: '경기병', type: 'cav',  walk: 'horse', move: 7, range: [1, 1] },
  arc:   { name: '궁병',   type: 'arc',  walk: 'foot',  move: 4, range: [2, 2], promo: 'arc2' },
  arc2:  { name: '노병',   type: 'arc',  walk: 'foot',  move: 4, range: [2, 2] },
  str:   { name: '책사',   type: 'none', walk: 'foot',  move: 4, range: [1, 1] },
  ban:   { name: '도적',   type: 'inf',  walk: 'foot',  move: 4, range: [1, 1] },
};
// 전직 때 한 번 더하는 값
export const PROMO_BONUS = { hp: 10, atk: 4, def: 3, int: 2 };

// 장수: base = Lv1 {hp, atk, def, int}, grow = 레벨당, sp = 책략점 최대, skills = 쓸 수 있는 책략
// face/sprite = 그림 이름(img/face_*.png, img/unit_*.png)
export const OFFICERS = {
  liubei:   { name: '유비',   cls: 'lord', base: { hp: 56, atk: 15, def: 10, int: 12 }, grow: { hp: 4, atk: 2, def: 1, int: 1 }, sp: 12, skills: ['heal'] },
  guanyu:   { name: '관우',   cls: 'inf',  base: { hp: 58, atk: 20, def: 9, int: 9 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  zhangfei: { name: '장비',   cls: 'cav',  base: { hp: 64, atk: 21, def: 7, int: 6 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  jianyong: { name: '간옹',   cls: 'arc',  base: { hp: 40, atk: 12, def: 6, int: 10 }, grow: { hp: 3, atk: 2, def: 1, int: 1 }, sp: 6,  skills: ['fire'] },
  zhaoyun:  { name: '조운',   cls: 'cav',  base: { hp: 62, atk: 19, def: 9, int: 9 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  taishici: { name: '태사자', cls: 'arc',  base: { hp: 56, atk: 18, def: 8, int: 8 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  sunqian:  { name: '손건',   cls: 'str',  base: { hp: 42, atk: 10, def: 6, int: 14 }, grow: { hp: 3, atk: 1, def: 1, int: 2 }, sp: 14, skills: ['fire', 'heal'] },
  mizhu:    { name: '미축',   cls: 'str',  base: { hp: 42, atk: 9,  def: 7, int: 13 }, grow: { hp: 3, atk: 1, def: 1, int: 2 }, sp: 14, skills: ['heal'] },
  // 동맹·적 장수(이름 있는 사람)
  gongsun:  { name: '공손찬', cls: 'cav',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  caocao:   { name: '조조',   cls: 'lord', base: { hp: 60, atk: 16, def: 10, int: 16 }, grow: { hp: 5, atk: 2, def: 1, int: 2 }, sp: 12, skills: ['fire'] },
  chengyz:  { name: '정원지', cls: 'ban',  base: { hp: 44, atk: 12, def: 6, int: 5 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0,  skills: [] },
  rebelboss:{ name: '황건 두령', cls: 'ban', base: { hp: 60, atk: 15, def: 8, int: 6 },  grow: { hp: 4, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  dengmao:  { name: '등무',   cls: 'ban',  base: { hp: 40, atk: 11, def: 5, int: 5 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0,  skills: [] },
  huaxiong: { name: '화웅',   cls: 'cav',  base: { hp: 75, atk: 20, def: 10, int: 7 }, grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  lubu:     { name: '여포',   cls: 'cav',  base: { hp: 90, atk: 24, def: 12, int: 8 }, grow: { hp: 6, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  guanhai:  { name: '관해',   cls: 'ban',  base: { hp: 70, atk: 19, def: 9, int: 6 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  jiling:   { name: '기령',   cls: 'inf',  base: { hp: 66, atk: 18, def: 10, int: 7 }, grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  chengong: { name: '진궁',   cls: 'str',  base: { hp: 48, atk: 11, def: 7, int: 17 }, grow: { hp: 3, atk: 1, def: 1, int: 2 }, sp: 16, skills: ['fire', 'heal'] },
  gaoshun:  { name: '고순',   cls: 'inf',  base: { hp: 64, atk: 18, def: 11, int: 8 }, grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  liudai:   { name: '유대',   cls: 'cav',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  wangzhong:{ name: '왕충',   cls: 'inf',  base: { hp: 60, atk: 17, def: 9, int: 8 },  grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
  xiahoudun:{ name: '하후돈', cls: 'cav',  base: { hp: 72, atk: 21, def: 11, int: 8 }, grow: { hp: 5, atk: 2, def: 1, int: 1 }, sp: 0,  skills: [] },
};
// 이름 없는 병사(전투 데이터에서 레벨만 정함)
export const SOLDIERS = {
  rebel:  { name: '황건적',   cls: 'ban', base: { hp: 30, atk: 10, def: 4, int: 3 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0, skills: [] },
  rebelA: { name: '황건 궁병', cls: 'arc', base: { hp: 26, atk: 10, def: 3, int: 3 }, grow: { hp: 3, atk: 1, def: 1, int: 1 }, sp: 0, skills: [] },
  inf:    { name: '보병',     cls: 'inf', base: { hp: 36, atk: 12, def: 6, int: 4 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0, skills: [] },
  cav:    { name: '기병',     cls: 'cav', base: { hp: 36, atk: 13, def: 5, int: 4 },  grow: { hp: 4, atk: 1, def: 1, int: 1 }, sp: 0, skills: [] },
  arc:    { name: '궁병',     cls: 'arc', base: { hp: 30, atk: 12, def: 4, int: 5 },  grow: { hp: 3, atk: 1, def: 1, int: 1 }, sp: 0, skills: [] },
  str:    { name: '책사',     cls: 'str', base: { hp: 40, atk: 9,  def: 5, int: 12 }, grow: { hp: 3, atk: 1, def: 1, int: 1 }, sp: 10, skills: ['fire', 'heal'] },
};
export const ROSTER_START = ['liubei', 'guanyu', 'zhangfei'];
export const MAX_LV = 30;
