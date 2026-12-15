// 물건 표: 무기(공격+), 갑옷(방어+), 도구(전투에서 쓰면 사라짐), 인수(전직)
export const ITEMS = {
  sword1:  { name: '단련한 검',   kind: 'weapon', atk: 3,  price: 200, desc: '공격 +3' },
  sword2:  { name: '청강검',     kind: 'weapon', atk: 6,  price: 600, desc: '공격 +6' },
  spear1:  { name: '긴 창',      kind: 'weapon', atk: 4,  price: 300, desc: '공격 +4' },
  bow1:    { name: '강궁',       kind: 'weapon', atk: 4,  price: 300, desc: '공격 +4' },
  armor1:  { name: '가죽 갑옷',   kind: 'armor',  def: 3,  price: 200, desc: '방어 +3' },
  armor2:  { name: '철갑',       kind: 'armor',  def: 6,  price: 600, desc: '방어 +6' },
  herb:    { name: '상처약',     kind: 'tool', heal: 30, price: 50,  desc: '체력 30 회복(곁 1칸까지)' },
  herb2:   { name: '좋은 상처약', kind: 'tool', heal: 80, price: 150, desc: '체력 80 회복(곁 1칸까지)' },
  seal:    { name: '인수',       kind: 'promo', price: 500, desc: 'Lv10 이상 장수를 한 단계 높은 병과로 올림' },
};
export const SHOP_BY_CH = [   // 전투 번호(0부터) 전에 상점에 놓이는 물건
  ['herb', 'sword1', 'armor1'],
  ['herb', 'sword1', 'armor1'],
  ['herb', 'sword1', 'spear1', 'bow1', 'armor1'],
  ['herb', 'sword1', 'spear1', 'bow1', 'armor1'],
  ['herb', 'herb2', 'sword1', 'spear1', 'bow1', 'armor1'],
  ['herb', 'herb2', 'spear1', 'bow1', 'armor1', 'armor2'],
  ['herb', 'herb2', 'sword2', 'spear1', 'bow1', 'armor2', 'seal'],
  ['herb', 'herb2', 'sword2', 'spear1', 'bow1', 'armor2', 'seal'],
  ['herb', 'herb2', 'sword2', 'spear1', 'bow1', 'armor2', 'seal'],
  ['herb', 'herb2', 'sword2', 'spear1', 'bow1', 'armor2', 'seal'],
];
export const BAG_MAX = 20;   // 도구 한 가지당 최대 개수
