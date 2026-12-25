import { WEI_TOWNS } from './wei.js';
// 전투 사이 마을(v1.1). 번호 = 다음 전투 번호(ch). 1장(ch 0)·11장(ch 10, 관우 혼자) 앞에는 마을이 없다.
// shop: 무기·도구점 물건 / peddler: 행상인(물건마다 1개, 몇몇 마을만) / recruit: 주막에서 맞아들일 장수와 값
// quests: 관청 게시판 의뢰(다음 전투에서만 판정). kind: kill{key 유닛 종류|cls 병과 무리|key:'any', n} · noDown · turns{n} · use{key} · village{n}
// folk: 마을 사람 대화(다음 전투 힌트)와 처음 말 걸 때 한 번 받는 선물
const VOL = [{ key: 'vol_inf', price: 300 }, { key: 'vol_arc', price: 400 }, { key: 'vol_cav', price: 500 }];
const CAR = { key: 'vol_car', price: 600 }, SOR = { key: 'vol_sor', price: 600 };   // v1.4 의용 전차병(3장 마을~)·의용 도사(4장 마을~)
const BASE = ['herb', 'herb2', 'bean'];
export const TOWNS = [
  null,
  { name: '평원 마을', bg: 'village',
    shop: ['herb', 'bean', 'sword1', 'spear1', 'armor1'], peddler: null, recruit: [VOL[0]],
    quests: [
      { id: 'q1a', title: '황건 궁병을 막아 주시오', kind: 'kill', key: 'rebelA', n: 2, text: '다음 전투에서 황건 궁병 2명 물리치기', reward: { gold: 300, items: { herb: 3 } } },
      { id: 'q1b', title: '백성을 다치게 하지 마시오', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { charm: 1 } } },
    ],
    folk: { lines: [['villager', '청주성이 황건적에게 둘러싸였다더군요.'], ['villager', '두령은 성 앞을 떠나지 않는답니다. 궁병부터 치세요.']], gift: { herb: 1 } } },
  { name: '하내 연합군 진영', bg: 'camp',
    shop: ['herb', 'bean', 'sword1', 'spear1', 'bow1', 'armor1'], peddler: ['horse', 'book', 'bow2'], recruit: VOL.slice(0, 2),
    quests: [
      { id: 'q2a', title: '동탁군 기병을 꺾어라', kind: 'kill', cls: 'cav', n: 2, text: '다음 전투에서 적 기병 2명 물리치기', reward: { gold: 200, items: { spear1: 1 } } },
      { id: 'q2b', title: '활 솜씨를 보여라', kind: 'use', key: 'jianyong', text: '간옹을 출전시켜 이기기', reward: { gold: 100, items: { bow1: 1 } } },
    ],
    folk: { lines: [['soldier', '사수관을 지키는 화웅은 성문 앞에서 움직이지 않습니다.'], ['soldier', '기병은 보병에게 강하고, 궁병에게는 약합니다.']], gift: { herb: 2 } } },
  { name: '사수관 진영', bg: 'camp',
    shop: ['herb', 'herb2', 'bean', 'sword1', 'spear1', 'bow1', 'armor1', 'charm'], peddler: null, recruit: [...VOL, CAR],
    quests: [
      { id: 'q3a', title: '관문 앞 적을 줄여라', kind: 'kill', key: 'any', n: 5, text: '다음 전투에서 적 5명 물리치기', reward: { gold: 400, items: { herb2: 2 } } },
      { id: 'q3b', title: '마을 사람을 살펴라', kind: 'village', n: 2, text: '전투 중 마을 칸 2곳 들르기', reward: { gold: 300, items: { bean: 2 } } },
    ],
    folk: { lines: [['soldier', '호뢰관에는 여포라는 무서운 장수가 있다고 합니다.'], ['soldier', '나타나면 무리하지 말고 버티는 것도 방법이지요.']], gift: { bean: 1 } } },
  { name: '평원 관아', bg: 'village',
    shop: ['herb', 'herb2', 'bean', 'spear1', 'bow1', 'armor1', 'armor2', 'charm'], peddler: null, recruit: [...VOL, CAR, SOR],
    quests: [
      { id: 'q4a', title: '북해를 빨리 구하라', kind: 'turns', n: 12, text: '12턴 안에 이기기', reward: { gold: 300, items: { book: 1 } } },   // v1.9: 병법서를 초반에
      { id: 'q4b', title: '황건 궁병을 막아라', kind: 'kill', key: 'rebelA', n: 2, text: '황건 궁병 2명 물리치기', reward: { gold: 300, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '북해의 공융 님이 관해에게 갇혔답니다.'], ['villager', '태사자라는 활 잘 쏘는 장수가 도우러 간다던데요.']], gift: { herb2: 1 } } },
  { name: '북해 성안', bg: 'castle',
    shop: [...BASE, 'sword2', 'spear1', 'bow1', 'armor2'], peddler: ['charm', 'spear2', 'jade'], recruit: [...VOL, CAR, SOR],
    quests: [
      { id: 'q5a', title: '조조군 기병을 막아라', kind: 'kill', cls: 'cav', n: 3, text: '적 기병 3명 물리치기', reward: { gold: 400, items: { spear1: 1 } } },
      { id: 'q5b', title: '한 사람도 잃지 마라', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { book: 1 } } },
    ],
    folk: { lines: [['kongrong', '서주의 도겸 공이 조조에게 공격받고 있소.'], ['kongrong', '공손찬 공께서 조운이라는 젊은 장수를 보내 줄 것이오.']], gift: { herb2: 1 } } },
  { name: '서주 성안', bg: 'castle',
    shop: [...BASE, 'sword2', 'spear2', 'bow1', 'armor2', 'seal', 'book'], peddler: null,
    recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q6a', title: '적 책사를 잡아라', kind: 'kill', cls: 'str', n: 1, text: '적 책사 1명 물리치기', reward: { gold: 300, items: { book: 1 } } },
      { id: 'q6b', title: '마을을 지켜라', kind: 'village', n: 1, text: '전투 중 마을 칸 1곳 들르기', reward: { gold: 200, items: { herb2: 2 } } },
    ],
    folk: { lines: [['mizhu', '제 아우 미방도 형님을 따르고 싶어 합니다. 주막에 있지요.'], ['villager', '기령은 원술의 장수인데 힘이 장사랍니다.']], gift: { bean: 2 } } },
  { name: '소패 마을', bg: 'village',
    shop: [...BASE, 'sword2', 'spear2', 'bow2', 'armor2', 'seal', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q7a', title: '성벽 위 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 400, items: { bow1: 1 } } },
      { id: 'q7b', title: '하비를 빨리 떨어뜨려라', kind: 'turns', n: 18, text: '18턴 안에 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['villager', '하비성의 여포는 성 안에서 버틴다던데요.'], ['villager', '성문 근처에 군량을 숨겨 두었다는 소문이 있어요.']], gift: { herb2: 1 } } },
  { name: '허도 근교', bg: 'village',
    shop: [...BASE, 'sword2', 'spear2', 'bow2', 'armor2', 'armor3', 'seal', 'tally'], peddler: ['armor3', 'horse', 'book', 'tally'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q8a', title: '조조군을 크게 꺾어라', kind: 'kill', key: 'any', n: 8, text: '적 8명 물리치기', reward: { gold: 600, items: { herb2: 2 } } },
      { id: 'q8b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['villager', '유대와 왕충, 두 장수를 모두 꺾어야 한답니다.'], ['villager', '왕충은 산 옆에서 꼼짝 않는다더군요.']], gift: { bean: 2 } } },
  { name: '서주 성안', bg: 'castle',
    shop: [...BASE, 'sword2', 'spear2', 'bow2', 'armor2', 'armor3', 'seal', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q9a', title: '빨리 빠져나가라', kind: 'turns', n: 12, text: '12턴 안에 빠져나가기', reward: { gold: 1000, items: {} } },
      { id: 'q9b', title: '추격대를 끊어라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 300, items: { herb2: 3 } } },
    ],
    folk: { lines: [['soldier', '조조의 대군이 밤에 몰려온답니다!'], ['soldier', '유비 님이 왼쪽 위 깃발까지 가시면 됩니다. 싸우기보다 길을 여세요.']], gift: { herb2: 2 } } },
  null,   // 10 오관 돌파: 관우 혼자라 마을 없음
  // ---------- 2부(v1.5) ----------
  { name: '고성', bg: 'castle',
    shop: [...BASE, 'sword2', 'spear2', 'bow2', 'armor3', 'seal', 'tally'], peddler: ['horse', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q11a', title: '조인의 책사를 잡아라', kind: 'kill', cls: 'str', n: 1, text: '적 책사 1명 물리치기', reward: { gold: 400, items: { book: 1 } } },
      { id: 'q11b', title: '자룡의 솜씨를 보여라', kind: 'use', key: 'zhaoyun', text: '조운을 출전시켜 이기기', reward: { gold: 300, items: { spear2: 1 } } },
    ],
    folk: { lines: [['villager', '여남에 조조의 장수 조인이 진을 쳤답니다.'], ['villager', '조인은 언덕 위 진지에서 꼼짝하지 않는다더군요.']], gift: { herb2: 2 } } },
  { name: '신야', bg: 'village',
    shop: [...BASE, 'sword2', 'spear2', 'bow2', 'armor3', 'seal', 'tally', 'book'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q12a', title: '숲에서 불을 놓아라', kind: 'use', key: 'zhugeliang', text: '제갈량을 출전시켜 이기기', reward: { gold: 400, items: { bean: 2 } } },
      { id: 'q12b', title: '하후돈의 기병을 막아라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 400, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '융중에 산다는 공명 선생이 마침내 나오셨군요!'], ['villager', '박망파 길은 숲이 빽빽해서 불이 잘 붙는답니다.']], gift: { bean: 2 } } },
  { name: '신야 성안', bg: 'castle',
    shop: [...BASE, 'sword3', 'spear3', 'bow2', 'armor3', 'seal', 'tally'], peddler: ['bow3', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q13a', title: '성안의 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 400, items: { bow2: 1 } } },
      { id: 'q13b', title: '빨리 끝내라', kind: 'turns', n: 15, text: '15턴 안에 이기기', reward: { gold: 600, items: {} } },
    ],
    folk: { lines: [['villager', '백성들은 모두 미리 성을 떠났답니다.'], ['soldier', '조인이 빈 성에 들면 그때 불을 놓으라는 군사의 명이오.']], gift: { herb2: 2 } } },
  { name: '피난길 마을', bg: 'village',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor3', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q14a', title: '모두 무사히 건너라', kind: 'noDown', text: '아무도 물러나지 않고 빠져나가기', reward: { gold: 0, items: { jade: 1 } } },
      { id: 'q14b', title: '추격 기병을 끊어라', kind: 'kill', cls: 'cav', n: 3, text: '적 기병 3명 물리치기', reward: { gold: 500, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '유비 님을 따라가면 살 수 있다고 모두 짐을 쌌어요.'], ['villager', '장판교는 오른쪽 위에 있습니다. 서두르세요!']], gift: { herb2: 2 } } },
  { name: '강하 진영', bg: 'camp',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor3', 'armor4', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q15a', title: '진영을 굳게 지켜라', kind: 'kill', key: 'any', n: 6, text: '적 6명 물리치기', reward: { gold: 600, items: { herb2: 2 } } },
      { id: 'q15b', title: '한 사람도 잃지 마라', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { charm: 1 } } },
    ],
    folk: { lines: [['soldier', '유기 공자께서 군사를 보내 주셨습니다.'], ['soldier', '전차는 성벽 안이 좁아 쓰기 어렵습니다. 궁병을 앞에 두십시오.']], gift: { bean: 2 } } },
  { name: '하구 나루', bg: 'camp',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'book', 'tally'], peddler: ['book', 'jade', 'armor4'], recruit: [...VOL, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q16a', title: '배에 불을 놓아라', kind: 'use', key: 'zhugeliang', text: '제갈량을 출전시켜 이기기', reward: { gold: 500, items: { bean: 3 } } },
      { id: 'q16b', title: '적 수군을 꺾어라', kind: 'kill', key: 'any', n: 8, text: '적 8명 물리치기', reward: { gold: 700, items: { herb2: 2 } } },
    ],
    folk: { lines: [['soldier', '적벽에서는 배 위에서 싸웁니다. 전차는 배에 오를 수 없어요.'], ['soldier', '배끼리 붙어 있으니 불이 옆 배로 번진답니다!']], gift: { herb2: 2 } } },
  { name: '오림 길목', bg: 'camp',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q17a', title: '호위 궁병을 막아라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 500, items: { bow3: 1 } } },
      { id: 'q17b', title: '운장의 길목', kind: 'use', key: 'guanyu', text: '관우를 출전시켜 이기기', reward: { gold: 400, items: { herb2: 2 } } },
    ],
    folk: { lines: [['soldier', '조조는 화용도 좁은 길로 달아났다고 합니다.'], ['soldier', '호위 장수 장료만 쓰러뜨리면 군사들이 흩어질 겁니다.']], gift: { herb2: 2 } } },
  { name: '형주 남쪽 마을', bg: 'village',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally'], peddler: ['horse', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q18a', title: '성 위의 도사를 쳐라', kind: 'kill', cls: 'sor', n: 1, text: '적 도사 1명 물리치기', reward: { gold: 500, items: { bean: 2 } } },
      { id: 'q18b', title: '마을을 지켜라', kind: 'village', n: 1, text: '전투 중 마을 칸 1곳 들르기', reward: { gold: 400, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '계양 태수 조범은 겁이 많다고들 해요.'], ['villager', '성문 앞을 지키는 군사만 걷어 내면 될 거예요.']], gift: { herb2: 2 } } },
  { name: '장사 근교', bg: 'village',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally'], peddler: ['jade', 'bow3'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q19a', title: '황충과 겨뤄라', kind: 'use', key: 'guanyu', text: '관우를 출전시켜 이기기', reward: { gold: 500, items: { spear3: 1 } } },
      { id: 'q19b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['villager', '한현 태수는 성미가 사나워 백성들이 괴로워해요.'], ['villager', '황충 장군은 체력이 절반쯤 되면 물러날 거라더군요. 끝까지 쫓을 필요는 없어요.']], gift: { herb2: 2 } } },
  // ---------- 3부(v1.6) ----------
  { name: '가맹관 진영', bg: 'camp',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally', 'book'], peddler: ['jade', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q20a', title: '성 위 도사를 쳐라', kind: 'kill', cls: 'sor', n: 1, text: '적 도사 1명 물리치기', reward: { gold: 600, items: { bean: 2 } } },
      { id: 'q20b', title: '봉추의 계책', kind: 'use', key: 'pangtong', text: '방통을 출전시켜 이기기', reward: { gold: 500, items: { book: 1 } } },
    ],
    folk: { lines: [['soldier', '부수관의 장임은 활을 잘 쏩니다.'], ['soldier', '장임은 다치면 낙성으로 물러날 겁니다. 나머지를 모두 쓰러뜨리십시오.']], gift: { herb2: 2 } } },
  { name: '부수관 마을', bg: 'village',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q21a', title: '숲을 빨리 빠져나가라', kind: 'turns', n: 12, text: '12턴 안에 빠져나가기', reward: { gold: 800, items: {} } },
      { id: 'q21b', title: '매복 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 3, text: '적 궁병 3명 물리치기', reward: { gold: 500, items: { bow3: 1 } } },
    ],
    folk: { lines: [['villager', '낙성으로 가는 샛길은 숲이 깊어요.'], ['villager', '오른쪽 위 깃발까지 가면 숲을 벗어난대요.']], gift: { herb2: 2 } } },
  { name: '가맹관 성안', bg: 'castle',
    shop: [...BASE, 'sword3', 'spear3', 'bow3', 'armor4', 'tally'], peddler: ['horse', 'armor4'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q22a', title: '익덕과 마초', kind: 'use', key: 'zhangfei', text: '장비를 출전시켜 이기기', reward: { gold: 500, items: { spear3: 1 } } },
      { id: 'q22b', title: '서량 기병을 막아라', kind: 'kill', cls: 'cav', n: 3, text: '적 기병 3명 물리치기', reward: { gold: 600, items: { herb2: 2 } } },
    ],
    folk: { lines: [['soldier', '마초는 체력이 절반쯤 되면 창을 거둘 겁니다.'], ['soldier', '마초만 물러나면 이 싸움은 끝입니다.']], gift: { bean: 2 } } },
  { name: '낙성 근교', bg: 'village',
    shop: [...BASE, 'sword4', 'spear3', 'bow3', 'armor4', 'tally'], peddler: ['bow4', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q23a', title: '낙성으로 가는 길', kind: 'kill', key: 'any', n: 8, text: '적 8명 물리치기', reward: { gold: 700, items: { herb2: 2 } } },
      { id: 'q23b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['villager', '장임 장군은 성 깊은 곳에서 활을 쏜대요.'], ['villager', '성 밖 숲에도 군사가 숨어 있다더군요.']], gift: { herb2: 2 } } },
  { name: '성도 밖 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor4', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q24a', title: '성문 앞을 지켜라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 600, items: { herb2: 2 } } },
      { id: 'q24b', title: '한 사람도 잃지 마라', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { charm: 1 } } },
    ],
    folk: { lines: [['soldier', '성문은 굳게 닫혀 있지만 곧 열릴 것 같습니다.'], ['soldier', '문이 열리면 수비군이 쏟아져 나올 겁니다. 문 앞에 너무 붙지 마십시오.']], gift: { bean: 2 } } },
  { name: '성도', bg: 'castle',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'horse'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q25a', title: '노장군의 활약', kind: 'use', key: 'huangzhong', text: '황충을 출전시켜 이기기', reward: { gold: 600, items: { bow4: 1 } } },
      { id: 'q25b', title: '산 위 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 600, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '유비 님이 성도의 주인이 되셔서 다들 기뻐해요.'], ['villager', '정군산의 하후연은 산 위에서 내려오지 않는대요.']], gift: { herb2: 2 } } },
  { name: '한중 어귀 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q26a', title: '진영을 굳게 지켜라', kind: 'kill', key: 'any', n: 6, text: '적 6명 물리치기', reward: { gold: 700, items: { herb2: 2 } } },
      { id: 'q26b', title: '자룡의 담력', kind: 'use', key: 'zhaoyun', text: '조운을 출전시켜 이기기', reward: { gold: 500, items: { spear4: 1 } } },
    ],
    folk: { lines: [['soldier', '장합이 강가로 몰려온답니다.'], ['soldier', '성문 안에 서면 덜 맞습니다. 여드레만 버티십시오.']], gift: { bean: 2 } } },
  { name: '양평관 아래', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally'], peddler: ['jade', 'book'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q27a', title: '관문 책사를 잡아라', kind: 'kill', cls: 'str', n: 1, text: '적 책사 1명 물리치기', reward: { gold: 600, items: { bean: 2 } } },
      { id: 'q27b', title: '빨리 끝내라', kind: 'turns', n: 15, text: '15턴 안에 이기기', reward: { gold: 900, items: {} } },
    ],
    folk: { lines: [['soldier', '조조군의 군량이 바닥났다는 소문입니다.'], ['soldier', '장합만 쓰러뜨리면 조조도 물러날 겁니다.']], gift: { herb2: 2 } } },
  { name: '한중 마을', bg: 'village',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally'], peddler: ['armor5', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q28a', title: '서량의 창', kind: 'use', key: 'machao', text: '마초를 출전시켜 이기기', reward: { gold: 600, items: { herb2: 2 } } },
      { id: 'q28b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['villager', '조조군이 물러가고 있어요. 남은 군사가 여기저기 흩어져 있대요.'], ['villager', '한중이 유비 님 땅이 되면 좋겠어요!']], gift: { herb2: 2 } } },
  { name: '형주 강릉', bg: 'castle',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['jade', 'horse'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q29a', title: '운장의 수공', kind: 'use', key: 'guanyu', text: '관우를 출전시켜 이기기', reward: { gold: 800, items: { herb2: 3 } } },
      { id: 'q29b', title: '번성 앞 기병을 막아라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 700, items: { bean: 2 } } },
    ],
    folk: { lines: [['soldier', '가을비가 계속 내려 한수가 넘칠 듯합니다.'], ['soldier', '우금의 진은 낮은 들판에 있습니다. 둑이 터지면 다 잠길 겁니다. 그때까지 높은 곳에 계십시오.']], gift: { herb2: 2 } } },
  null,   // 30 번성 2: 관우 혼자 진영을 지킴(마을 없음)
  null,   // 31 맥성: 앞 전투에서 바로 이어짐(마을 없음)
  { name: '성도 군영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q32a', title: '아버지의 칼', kind: 'use', key: 'guanxing', text: '관흥을 출전시켜 이기기', reward: { gold: 700, items: { herb2: 2 } } },
      { id: 'q32b', title: '오나라 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 700, items: { bean: 2 } } },
    ],
    folk: { lines: [['villager', '관우 장군과 장비 장군이 세상을 떠나셨다니… 믿기지 않아요.'], ['villager', '무현의 오나라 군사는 들판 곳곳에 흩어져 있대요.']], gift: { herb2: 2 } } },
  { name: '무현 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q33a', title: '장팔사모를 이어받다', kind: 'use', key: 'zhangbao', text: '장포를 출전시켜 이기기', reward: { gold: 700, items: { spear4: 1 } } },
      { id: 'q33b', title: '숲속 기병을 막아라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 700, items: { herb2: 2 } } },
    ],
    folk: { lines: [['soldier', '효정의 숲은 깊어서 길을 잃기 쉽습니다.'], ['soldier', '주연과 한당을 모두 쓰러뜨려야 숲을 지날 수 있습니다.']], gift: { bean: 2 } } },
  { name: '효정 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['horse', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q34a', title: '불길을 뚫어라', kind: 'turns', n: 10, text: '10턴 안에 이기기', reward: { gold: 900, items: { herb2: 2 } } },
      { id: 'q34b', title: '한 사람도 잃지 마라', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { charm: 1 } } },
    ],
    folk: { lines: [['soldier', '진영이 숲속으로 칠백 리나 늘어서 있습니다.'], ['soldier', '바람이 동쪽에서 불면 불이 숲을 타고 번질 겁니다. 숲에 서 있지 마십시오.']], gift: { herb2: 2 } } },
  { name: '백제성 아래 마을', bg: 'village',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q35a', title: '상산의 조자룡', kind: 'use', key: 'zhaoyun', text: '조운을 출전시켜 이기기', reward: { gold: 700, items: { herb2: 3 } } },
      { id: 'q35b', title: '성을 지켜라', kind: 'kill', key: 'any', n: 6, text: '적 6명 물리치기', reward: { gold: 800, items: { bean: 2 } } },
    ],
    folk: { lines: [['villager', '임금님께서 많이 편찮으시다는 소문이에요.'], ['villager', '오나라 군사가 강을 따라 올라온대요. 성 안에 있으면 덜 다칠 거예요.']], gift: { herb2: 2 } } },
  { name: '성도', bg: 'castle',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['jade', 'book'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q36a', title: '남쪽 병사를 쳐라', kind: 'kill', key: 'manbing', n: 4, text: '남만병 4명 물리치기', reward: { gold: 800, items: { herb2: 2 } } },
      { id: 'q36b', title: '마을을 돌보라', kind: 'village', n: 1, text: '마을 1곳 들르기', reward: { gold: 600, items: { bean: 2 } } },
    ],
    folk: { lines: [['villager', '이제 승상님이 나라를 이끄신대요.'], ['villager', '남쪽 맹획은 힘이 장사라던데, 쉽게 굽히지 않을 거래요.']], gift: { herb2: 2 } } },
  { name: '남중 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: null, recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q37a', title: '독 늪을 건너라', kind: 'turns', n: 12, text: '12턴 안에 이기기', reward: { gold: 900, items: { herb2: 3 } } },
      { id: 'q37b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['soldier', '골짜기 늪에 들어간 병사들이 기운을 잃고 있습니다.'], ['soldier', '늪에 서 있으면 차례마다 체력이 깎입니다. 마른 땅으로 다니십시오.']], gift: { herb2: 3 } } },
  { name: '독룡동 어귀', bg: 'village',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['book', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q38a', title: '불로 등갑을 태워라', kind: 'kill', key: 'tengjia', n: 3, text: '등갑병 3명 물리치기', reward: { gold: 900, items: { bean: 3 } } },
      { id: 'q38b', title: '와룡의 화공', kind: 'use', key: 'zhugeliang', text: '제갈량으로 이기기', reward: { gold: 600, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '등갑군은 칼로 베어도 끄떡없대요.'], ['villager', '그런데 기름에 절인 갑옷이라 불이 닿으면 큰일 난대요!']], gift: { bean: 2 } } },
  { name: '은갱동 앞 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'horse'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q39a', title: '남쪽 궁병을 쳐라', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 800, items: { herb2: 2 } } },
      { id: 'q39b', title: '빨리 끝내라', kind: 'turns', n: 14, text: '14턴 안에 이기기', reward: { gold: 1000, items: {} } },
    ],
    folk: { lines: [['soldier', '맹획의 아내 축융도 싸움에 나선답니다. 날아오는 칼을 잘 던진대요.'], ['soldier', '맹획은 힘이 빠지면 또 물러날 겁니다. 이번이 일곱 번째입니다.']], gift: { herb2: 2 } } },
  { name: '한중 출정 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q40a', title: '왕평의 첫 싸움', kind: 'use', key: 'wangping', text: '왕평을 출전시켜 이기기', reward: { gold: 800, items: { herb2: 2 } } },
      { id: 'q40b', title: '천수 기병을 막아라', kind: 'kill', cls: 'cav', n: 2, text: '적 기병 2명 물리치기', reward: { gold: 800, items: { bean: 2 } } },
    ],
    folk: { lines: [['soldier', '천수성에 강유라는 젊은 장수가 있답니다. 지략도 무예도 뛰어나대요.'], ['soldier', '강유는 힘이 절반쯤 빠지면 물러날 겁니다. 너무 세게 몰아치지 마십시오.']], gift: { herb2: 2 } } },
  { name: '천수', bg: 'castle',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['horse', 'book'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q41a', title: '천수의 기린아', kind: 'use', key: 'jiangwei', text: '강유를 출전시켜 이기기', reward: { gold: 800, items: { spear4: 1 } } },
      { id: 'q41b', title: '성벽 위 궁병', kind: 'kill', cls: 'arc', n: 2, text: '적 궁병 2명 물리치기', reward: { gold: 800, items: { herb2: 2 } } },
    ],
    folk: { lines: [['villager', '강유 장군이 촉나라로 갔다니 놀랐어요.'], ['villager', '남안성의 하후무는 성 깊은 곳에 숨어 있대요.']], gift: { herb2: 2 } } },
  null,   // 42 기곡: 가정을 잃고 물러나는 길(조운 혼자, 마을 없음)
  null,   // 43 서성: 바로 이어짐(마을 없음)
  { name: '한중 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q44a', title: '성벽을 넘어라', kind: 'kill', key: 'any', n: 6, text: '적 6명 물리치기', reward: { gold: 900, items: { herb2: 2 } } },
      { id: 'q44b', title: '모두 무사히', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { jade: 1 } } },
    ],
    folk: { lines: [['soldier', '진창성 벽은 높아서 처음엔 들어갈 수 없습니다.'], ['soldier', '닷새쯤 지나면 성벽이 무너질 겁니다. 그때까지 화살을 조심하십시오.']], gift: { bean: 2 } } },
  { name: '진창', bg: 'castle',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['jade', 'horse'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q45a', title: '서량의 창', kind: 'use', key: 'madai', text: '마대를 출전시켜 이기기', reward: { gold: 800, items: { herb2: 2 } } },
      { id: 'q45b', title: '빨리 끝내라', kind: 'turns', n: 15, text: '15턴 안에 이기기', reward: { gold: 1000, items: {} } },
    ],
    folk: { lines: [['villager', '조진이라는 위나라 대도독이 몰려온대요.'], ['villager', '무도와 음평을 얻으면 북쪽 길이 넓어진대요.']], gift: { herb2: 2 } } },
  { name: '무도', bg: 'village',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['book', 'charm'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q46a', title: '추격병을 막아라', kind: 'kill', cls: 'cav', n: 3, text: '적 기병 3명 물리치기', reward: { gold: 900, items: { herb2: 3 } } },
      { id: 'q46b', title: '상산의 노장', kind: 'use', key: 'zhaoyun', text: '조운을 출전시켜 이기기', reward: { gold: 800, items: { bean: 2 } } },
    ],
    folk: { lines: [['villager', '장합이 촉군을 끝까지 쫓아온대요.'], ['villager', '목문도는 양쪽이 가파른 골짜기예요. 숨어 있기 좋지요.']], gift: { herb2: 2 } } },
  { name: '기산 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q47a', title: '골짜기 앞을 지켜라', kind: 'kill', key: 'any', n: 5, text: '적 5명 물리치기', reward: { gold: 900, items: { herb2: 2 } } },
      { id: 'q47b', title: '한 사람도 잃지 마라', kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 0, items: { charm: 1 } } },
    ],
    folk: { lines: [['soldier', '나무 소와 말이 군량을 나른답니다. 신기하지요.'], ['soldier', '골짜기 숲에 불이 붙으면 숲에 있지 마십시오. 비가 오면 불도 꺼질 겁니다.']], gift: { herb2: 2 } } },
  { name: '오장원 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['book', 'horse'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q48a', title: '진영을 굳게', kind: 'kill', key: 'any', n: 6, text: '적 6명 물리치기', reward: { gold: 900, items: { herb2: 3 } } },
      { id: 'q48b', title: '백약의 창', kind: 'use', key: 'jiangwei', text: '강유를 출전시켜 이기기', reward: { gold: 800, items: { bean: 2 } } },
    ],
    folk: { lines: [['soldier', '사마의는 아무리 불러도 싸우러 나오지 않습니다.'], ['soldier', '승상께서 요즘 많이 야위셨습니다…']], gift: { herb2: 2 } } },
  { name: '오장원 밤 진영', bg: 'camp',
    shop: [...BASE, 'sword4', 'spear4', 'bow4', 'armor5', 'tally', 'book'], peddler: ['armor5', 'jade'], recruit: [...VOL, CAR, SOR, { key: 'mifang', price: 800 }],
    quests: [
      { id: 'q49a', title: '승상의 뜻', kind: 'use', key: 'wangping', text: '왕평을 출전시켜 이기기', reward: { gold: 1000, items: { herb2: 3 } } },
      { id: 'q49b', title: '빨리 물러나라', kind: 'turns', n: 12, text: '12턴 안에 이기기', reward: { gold: 1200, items: {} } },
    ],
    folk: { lines: [['soldier', '승상께서… 돌아가셨습니다.'], ['soldier', '사마의는 조금만 다쳐도 겁을 먹고 달아날 겁니다. 강유 장군을 지키십시오.']], gift: { herb2: 3 } } },
];
// v1.9: 주막에서 맞아들이는 이름 있는 장수 — from 장(ch)부터 마을마다(이미 동료면 안 나옴). lv = 레벨 하한
export const RECRUITS = [
  { key: 'liaohua', from: 4, price: 1000, lv: 6 }, { key: 'maliang', from: 8, price: 1500, lv: 10 },
  { key: 'chendao', from: 12, price: 2000, lv: 14 }, { key: 'yanyan', from: 22, price: 3000, lv: 22 },
  { key: 'wuyi', from: 26, price: 3500, lv: 25 }, { key: 'dengzhi', from: 32, price: 4000, lv: 28 },
  { key: 'zhangyi', from: 36, price: 5000, lv: 30 }, { key: 'mazhong', from: 40, price: 5000, lv: 30 },
];
TOWNS.push(...WEI_TOWNS);   // v2.4 위나라 정벌 길(ch 50~57)
TOWNS.forEach((T, c) => { if (T) for (const r of RECRUITS) if (c >= r.from) T.recruit.push({ key: r.key, price: r.price, lv: r.lv }); });
// v2.0 명품: 24장 마을(ch 23)부터 행상인 목록에 하나씩 차례로(행상인은 마을마다 물건당 1개)
export const TREASURES = ['qinglong', 'zhangba', 'shuanggu', 'baodiao', 'chitu', 'taiping'];
{ let n = 0; TOWNS.forEach((T, c) => { if (T && c >= 23) { T.peddler = [...(T.peddler || []), TREASURES[n % TREASURES.length]]; n++; } }); }
export const questById = (id) => { for (const t of TOWNS) if (t) for (const q of t.quests) if (q.id === id) return q; return null; };
