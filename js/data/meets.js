// v2.2 일기토·설득 자료(영걸전 방식). 전투 id → { ver, add: 새로 놓는 적 장수, duels, persuade, wait, ambush, win, goal }
// duels:    { a: 우리 장수 key, b: 적 uid, say: [[누가, 말]…], end: 적의 마지막 말 }
// persuade: { a: 우리 장수 key | 'any', b: 적 uid, say, keep: 승리 조건에 걸려 이미 동료여도 나와야 함 }
// 말은 모두 새로 씀(영걸전 대사를 옮기지 않음). 적장은 하게체·해라체, 우리 편 윗사람에게는 하십시오체
const E = (key, uid, x, y, lv, more = {}) => ({ key, side: 'e', uid, x, y, lv, ...more });
const G = (x, y, r = 3) => ({ ai: 'guard', guard: { x, y, r } });

export const MEETS = {
  b1: {
    duels: [
      { a: 'zhangfei', b: 'dengmao', say: [['dengmao', '수레나 끌던 놈들이 감히 칼을 들었느냐!'], ['zhangfei', '이 장팔사모가 처음 맛볼 피는 네놈 것이다!']], end: '이, 이런 괴물이…!' },
      { a: 'guanyu', b: 'chengyz', say: [['chengyz', '누런 하늘의 뜻을 막는 자는 벤다!'], ['guanyu', '백성을 해치는 하늘은 없다. 받아라!']], end: '무슨 칼이… 이리 무거우냐…' },
    ],
  },
  b2: {
    add: [E('liaohua', 'liaohua2', 10, 5, 4, G(10, 5))], drop: [[10, 5]],
    persuade: [{ a: 'liubei', b: 'liaohua2', say: [['liubei', '그대의 눈은 도적의 눈이 아니로군. 어찌하여 누런 두건을 둘렀는가?'], ['liaohua', '굶주린 식구를 먹이려다 여기까지 왔습니다…'], ['liubei', '나와 함께 백성을 지키세. 다시는 굶기지 않겠네.'], ['liaohua', '이 요화, 오늘 두건을 벗고 공을 따르겠습니다!']] }],
  },
  b3: { duels: [{ a: 'guanyu', b: 'huaxiong', say: [['huaxiong', '이름 없는 궁수 따위가 나를 상대하겠다고?'], ['guanyu', '술이 식기 전에 끝내겠다.']], end: '이 붉은 얼굴은… 대체 누구냐…' }] },
  b4: { duels: [
    { a: 'zhangfei', b: 'lubu', say: [['lubu', '털보 놈이 목숨이 여러 개인 모양이구나!'], ['zhangfei', '연인 장비가 네놈의 콧대를 꺾어 주마!']], end: '칫… 오늘은 물러가 주마!' },
    { a: 'guanyu', b: 'lubu', say: [['lubu', '제법 큰 칼이구나. 휘두를 줄은 아느냐?'], ['guanyu', '천하제일이라는 이름, 오늘 내려놓아라!']], end: '셋이서 덤비다니… 다음에는 끝을 보자!' },
  ] },
  b5: { duels: [{ a: 'guanyu', b: 'guanhai', say: [['guanhai', '북해의 곡식은 우리 것이다! 비켜라!'], ['guanyu', '굶주린 이를 이끌고 다시 백성을 굶기느냐. 용서할 수 없다!']], end: '내가… 한칼에…' }] },
  b6: {
    add: [E('yujin', 'yujin6', 10, 2, 9)], drop: [[9, 1]],
    duels: [{ a: 'guanyu', b: 'yujin6', say: [['yujin', '조 공의 명이다. 서주는 오늘 무너진다.'], ['guanyu', '죄 없는 백성까지 치는 명이 어디 있느냐!']], end: '이 칼솜씨는… 물러서라!' }],
  },
  b7: { duels: [{ a: 'zhangfei', b: 'jiling', say: [['jiling', '돗자리 장수의 아우가 감히 삼첨도 앞에 섰느냐!'], ['zhangfei', '그 칼, 무거워 보이는데 내려놓게 해 주마!']], end: '원술 공께… 아뢰어야…' }] },
  b8: {
    add: [E('zhangliao', 'zhangliao8', 9, 4, 11, { flee: 40 }), E('housheng', 'housheng8', 3, 5, 10, G(3, 5, 4)), E('weixu', 'weixu8', 6, 5, 10, G(6, 5, 3)), E('songxian', 'songxian8', 8, 4, 10, G(8, 4, 3))],
    drop: [[9, 4], [3, 5], [8, 5], [3, 4]],
    win: { type: 'any', list: [{ type: 'boss', bosses: ['lubu8'] }, { type: 'left', uids: ['housheng8', 'weixu8', 'songxian8'] }] },
    goal: '여포를 물리치거나, 유비가 후성·위속·송헌을 모두 설득하세요',
    duels: [
      { a: 'guanyu', b: 'zhangliao8', say: [['zhangliao', '관 공의 이름은 익히 들었다. 한 수 배우러 왔다!'], ['guanyu', '그대 같은 사람이 여포 곁에 있기는 아깝구나.']], end: '과연 관 공… 내가 졌다.' },
      { a: 'zhangfei', b: 'gaoshun', say: [['gaoshun', '함진영은 물러서지 않는다.'], ['zhangfei', '말수 적은 놈이 마음에 든다! 자, 붙어 보자!']], end: '…분하다.' },
    ],
    persuade: [
      { a: 'liubei', b: 'housheng8', say: [['housheng', '말 몇 필 잃었다고 매를 맞았습니다. 이제 여포에게 바칠 충성은 남지 않았습니다…'], ['liubei', '사람을 말보다 아끼지 않는 주인을 위해 죽지 마시게.'], ['housheng', '공의 말씀이 옳습니다. 이 후성, 창을 돌리겠습니다!']] },
      { a: 'liubei', b: 'weixu8', say: [['liubei', '성안의 군사들이 물에 잠겨 떨고 있네. 누구를 위한 싸움인가?'], ['weixu', '여포 장군은 술과 여인만 찾으십니다… 더는 군사를 죽일 수 없습니다.'], ['liubei', '그 마음이면 되었네. 함께 가세.']] },
      { a: 'liubei', b: 'songxian8', say: [['songxian', '유비 공은 적의 병사도 묻어 주신다 들었습니다. 참말입니까?'], ['liubei', '모두 누군가의 아들일세.'], ['songxian', '그 말씀 한마디면 족합니다. 송헌이 따르겠습니다!']] },
    ],
  },
  b9: { duels: [
    { a: 'zhangfei', b: 'liudai', say: [['liudai', '조 승상의 군사 앞에 무릎을 꿇어라!'], ['zhangfei', '승상은 허도에 있는데 큰소리는 네가 치는구나!']], end: '사, 살려 주십시오!' },
    { a: 'guanyu', b: 'wangzhong', say: [['wangzhong', '나, 나는 명을 받고 왔을 뿐이다!'], ['guanyu', '그렇다면 명을 거두고 돌아가라. 싫다면 칼을 들어라.']], end: '도, 돌아가겠습니다! 돌아가겠습니다!' },
  ] },
  b11: {
    add: [E('kongxiu', 'kongxiu11', 4, 4, 9, G(4, 4, 2)), E('qinqi', 'qinqi11', 12, 2, 11, G(12, 2, 2))], drop: [[4, 3], [11, 3]],
    duels: [
      { a: 'guanyu', b: 'kongxiu11', say: [['kongxiu', '통행증 없이는 동령관을 지날 수 없다!'], ['guanyu', '형님을 찾아가는 길이다. 비키지 않으면 베고 가겠다.']], end: '통행증도 없이…' },
      { a: 'guanyu', b: 'bianxi', say: [['bianxi', '에잇, 들켰으니 어쩔 수 없다! 유성추를 받아라!'], ['guanyu', '절간에 자객을 숨긴 죄, 부처도 용서치 않으리라.']], end: '어찌 알았느냐…' },
      { a: 'guanyu', b: 'qinqi11', say: [['qinqi', '황하 나루는 내가 지킨다! 다섯 관문을 뚫었어도 여기서 끝이다!'], ['guanyu', '안량과 문추도 막지 못한 길이다.']], end: '배를… 띄우지 마라…' },
    ],
  },
  b12: {
    add: [E('xuchu', 'xuchu12', 7, 3, 14, { flee: 40 }), E('caiyang', 'caiyang12', 3, 4, 13)], drop: [[3, 3], [9, 5]],
    duels: [
      { a: 'zhaoyun', b: 'xuchu12', say: [['xuchu', '네놈이 상산의 조자룡이냐! 허저가 왔다!'], ['zhaoyun', '힘만으로는 이 창을 막지 못할 것이다.']], end: '으으, 창끝이 보이질 않아!' },
      { a: 'guanyu', b: 'caiyang12', say: [['caiyang', '관우! 내 조카 진기를 벤 값을 치러라!'], ['guanyu', '북이 세 번 울리기 전에 끝내겠다.']], end: '조카야… 미안하구나…' },
    ],
  },
  b13: {
    add: [E('lidian', 'lidian13', 6, 5, 14, { flee: 40 })], drop: [[6, 3]],
    duels: [{ a: 'guanyu', b: 'lidian13', say: [['lidian', '길이 좁고 숲이 깊다 했거늘… 역시 함정이었나.'], ['guanyu', '눈치는 빠르나 이미 늦었다.']], end: '장군께 물러나시라 전하라!' }],
  },
  b14: {
    add: [E('yujin', 'yujin14', 8, 5, 15, { flee: 40 })], drop: [[8, 4]],
    duels: [{ a: 'zhangfei', b: 'yujin14', say: [['yujin', '불에 놀란 군사를 다시 모아라! 물러서지 마라!'], ['zhangfei', '서주에서 본 얼굴이구나! 이번에는 내 차례다!']], end: '이 불길에 저 괴물까지…!' }],
  },
  b15: {
    add: [E('xiahouen', 'xiahouen15', 10, 4, 16)], drop: [[11, 6]],
    duels: [{ a: 'zhaoyun', b: 'xiahouen15', say: [['xiahouen', '승상의 보검을 멘 이 몸을 모르느냐!'], ['zhaoyun', '칼은 주인을 잘못 만났구나. 내가 거두겠다!']], end: '승상의… 청홍검이…' }],
    events: [{ id: 'b15q', when: { down: 'xiahouen15' }, do: [{ talk: [['zhaoyun', '칼자루에 「청홍」 두 글자가 새겨져 있구나. 쇠를 진흙처럼 벤다는 그 검인가.']] }, { give: { sword3: 1 } }] }],
  },
  b16: {
    add: [E('zhangyun', 'zhangyun16', 13, 3, 16)], drop: [[12, 1]],
    duels: [{ a: 'zhaoyun', b: 'zhangyun16', say: [['zhangyun', '형주는 이미 승상의 것이다. 순순히 항복해라!'], ['zhaoyun', '주인을 판 자의 말은 듣지 않는다!']], end: '채모 장군… 원군을…' }],
  },
  b19: {
    add: [E('chenying', 'chenying19', 7, 4, 18), E('baolong', 'baolong19', 6, 2, 18, G(6, 2, 3))], drop: [[7, 3], [5, 2]],
    duels: [
      { a: 'zhaoyun', b: 'chenying19', say: [['chenying', '이 비차(飛叉)를 받아 보아라!'], ['zhaoyun', '날아오는 창도 임자가 있는 법. 돌려주마!']], end: '내 비차를 맨손으로…!' },
      { a: 'zhaoyun', b: 'baolong19', say: [['baolong', '호랑이 둘을 한꺼번에 잡은 포륭이다!'], ['zhaoyun', '그럼 오늘은 용을 만난 셈 치거라.']], end: '크윽… 호랑이보다 빠르다…' },
    ],
    persuade: [{ a: 'liubei', b: 'zhaofan19', keep: true, say: [['liubei', '조 태수, 고을 백성이 다치기 전에 성문을 여시게. 벼슬은 그대로 두겠네.'], ['zhaofan', '저, 정말입니까? 저는 본디 싸울 마음이 없었습니다!'], ['zhaofan', '계양의 인장을 바치고 유비 공을 모시겠습니다.']] }],
  },
  b20: { duels: [{ a: 'guanyu', b: 'huangzhong20', say: [['huangzhong', '관 장군, 내 활이 두 번 빗나간 것은 빚을 갚은 것일세.'], ['guanyu', '말에서 떨어진 노장군을 벨 수는 없었습니다. 다시 겨루시지요!']], end: '허허, 내가 졌네. 좋은 칼일세.' }] },
  b21: {
    add: [E('lengbao', 'lengbao21', 7, 6, 20), E('yanyan', 'yanyan21', 6, 2, 20, G(6, 2, 3))], drop: [[7, 5], [6, 1]],
    duels: [{ a: 'weiyan', b: 'lengbao21', say: [['lengbao', '형주 놈들이 익주 땅을 밟다니!'], ['weiyan', '첫 공은 이 위연의 것이다!']], end: '분하다… 낙성에 알려라…' }],
    persuade: [{ a: 'zhangfei', b: 'yanyan21', say: [['yanyan', '이 고장에 목 잘린 장수는 있어도 항복하는 장수는 없다!'], ['zhangfei', '하하! 노장군의 배짱이 마음에 듭니다. 묶은 줄을 풀어 드려라!'], ['zhangfei', '아까 한 거친 말은 잊어 주십시오. 진짜 장수를 몰라뵈었습니다.'], ['yanyan', '…이런 대접은 처음이로다. 이 늙은 몸을 써 주시게.']] }],
  },
  b23: { duels: [{ a: 'zhangfei', b: 'machao23', say: [['machao', '횃불을 밝혀라! 해가 져도 끝을 보겠다!'], ['zhangfei', '하하! 이런 싸움은 여포 이후로 처음이다!']], end: '…당신 같은 장수를 거느린 유비 공이 궁금해지는군.' }] },
  b24: {
    add: [E('wulan', 'wulan24', 4, 5, 23, G(4, 5, 4)), E('leitong', 'leitong24', 11, 6, 23, G(11, 6, 4)), E('liyan', 'liyan24', 7, 4, 23, G(7, 4, 3)), E('wuyi', 'wuyi24', 9, 4, 23, G(9, 4, 3))],
    drop: [[7, 3], [3, 5], [10, 6], [6, 4], [10, 7]],
    duels: [{ a: 'zhangfei', b: 'zhangren24', say: [['zhangren', '낙봉파의 화살이 아직 남아 있다!'], ['zhangfei', '숨어서 쏘던 놈이구나! 이 장비가 갚아 주마!']], end: '충신은… 두 주인을 섬기지 않는다…' }],
    persuade: [
      { a: 'liubei', b: 'wulan24', say: [['liubei', '오란 장군, 유장 공을 해치러 온 것이 아닐세. 길을 열어 주시게.'], ['wulan', '형주에서 베푸신 일을 들었습니다. 칼을 거두겠습니다.']] },
      { a: 'liubei', b: 'leitong24', say: [['leitong', '오란이 갔다면 저도 버틸 까닭이 없습니다.'], ['liubei', '고맙네. 그대들의 고향은 내가 지키겠네.']] },
      { a: 'liubei', b: 'liyan24', say: [['liyan', '유장 공은 어지시나 난세를 헤쳐 가실 분은 아닙니다.'], ['liubei', '정방(正方), 그대의 재주를 백성을 위해 써 주시게.'], ['liyan', '뜻을 받들겠습니다.']] },
      { a: 'liubei', b: 'wuyi24', say: [['wuyi', '누이를 유씨 집안에 보낸 몸으로 창을 겨누자니 괴롭습니다.'], ['liubei', '그렇다면 겨누지 마시게. 우리는 한집안일세.'], ['wuyi', '…군사를 돌리겠습니다.']] },
    ],
  },
  b25: {
    add: [E('huangquan', 'huangquan25', 6, 2, 24, G(6, 2, 4)), E('mengda', 'mengda25', 4, 5, 24, G(4, 5, 4))], drop: [[7, 2], [3, 5]],
    persuade: [
      { a: 'liubei', b: 'mengda25', say: [['mengda', '유비 공이 오시기를 기다렸습니다. 법정과 함께 뜻을 모은 맹달입니다.'], ['liubei', '성문 안팎에서 도와주니 피를 덜 흘리겠네.']] },
      { a: 'liubei', b: 'huangquan25', say: [['huangquan', '저는 공을 익주에 들이지 말라고 간한 사람입니다. 벌하십시오.'], ['liubei', '주인을 위해 바른말을 한 사람을 어찌 벌하겠는가. 곁에서 내게도 바른말을 해 주시게.'], ['huangquan', '…부끄럽습니다. 모시겠습니다.']] },
    ],
  },
  b26: {
    add: [E('xiahoude', 'xiahoude26', 10, 3, 24), E('wangping', 'wangping26', 12, 4, 24, { ai: 'guard', guard: { x: 11, y: 3, r: 5 } })], drop: [[10, 5], [14, 3]],
    duels: [
      { a: 'huangzhong', b: 'xiahouyuan26', say: [['xiahouyuan', '사흘에 오백 리, 엿새에 천 리를 달리는 하후연이다!'], ['huangzhong', '빠른 것과 센 것은 다르지. 늙은이의 칼을 받아 보게!']], end: '늙은이의 칼이… 어찌 이리 빠르냐…' },
      { a: 'yanyan', b: 'xiahoude26', say: [['xiahoude', '흰 수염을 휘날리며 어디를 가느냐!'], ['yanyan', '젊은 놈이 노인 공경부터 배워야겠구나!']], end: '형님… 산을… 지키십시오…' },
    ],
    persuade: [{ a: 'liubei', b: 'wangping26', say: [['wangping', '물을 등지고 진을 치면 안 된다 간하였으나 아무도 듣지 않았습니다.'], ['liubei', '글을 몰라도 싸움을 아는 장수라 들었네. 내 곁에서 그 눈을 빌려주시게.'], ['wangping', '왕평, 한중의 길을 모두 알려 드리겠습니다.']] }],
  },
  b27: { duels: [{ a: 'zhaoyun', b: 'zhanghe27', say: [['zhanghe', '한 사람이 진문을 막고 서 있다니… 간이 부었구나.'], ['zhaoyun', '들어오고 싶다면 이 창을 지나가라!']], end: '자룡은 온몸이 간덩이로구나! 물러서라!' }] },
  b28: {
    add: [E('pangde', 'pangde28', 8, 4, 25, { flee: 40 })], drop: [[8, 3]],
    duels: [{ a: 'machao', b: 'pangde28', say: [['pangde', '맹기 공… 어찌 적으로 만나게 되었습니까.'], ['machao', '영명, 묻지 말게. 서량의 창으로 이야기하세.']], end: '…다음에는 웃으며 뵙고 싶었습니다.' }],
  },
  b29: {
    add: [E('xuchu', 'xuchu29', 12, 4, 26)], drop: [[12, 5]],
    duels: [{ a: 'zhangfei', b: 'xuchu29', say: [['xuchu', '군량은 못 준다! 끅, 술맛 좋다…'], ['zhangfei', '하하! 술 마시고 싸우는 것은 내 특기다!']], end: '어깨가… 술이 확 깨는구나!' }],
  },
  b30: { duels: [{ a: 'guanyu', b: 'pangde30', say: [['pangde', '이 관에 누가 들어갈지 오늘 정하자!'], ['guanyu', '기개가 아깝구나. 허나 봐주지는 않겠다.']], end: '항복은… 하지 않는다…' }] },
  b33: {
    add: [E('liyi', 'liyi33', 6, 3, 28), E('xiejing', 'xiejing33', 10, 3, 28)], drop: [[7, 3], [9, 2]],
    duels: [
      { a: 'guanxing', b: 'liyi33', say: [['liyi', '애송이가 아비의 칼을 메고 왔구나!'], ['guanxing', '이 칼이 누구의 것인지 똑똑히 보아라!']], end: '관우가… 살아 돌아왔나…' },
      { a: 'zhangbao', b: 'xiejing33', say: [['xiejing', '장비의 아들이라고? 목소리만 닮았겠지!'], ['zhangbao', '창도 닮았는지 받아 보고 말해라!']], end: '창까지… 닮았구나…' },
    ],
  },
  b34: { duels: [
    { a: 'zhangbao', b: 'zhuran34', say: [['zhuran', '분에 못 이겨 숲 깊이 들어왔구나.'], ['zhangbao', '아버님의 원수가 이 숲에 있다면 끝까지 들어간다!']], end: '이 기세는… 막을 수 없다!' },
    { a: 'guanxing', b: 'handang34', say: [['handang', '손씨 삼대를 모신 이 한당이 네 상대다.'], ['guanxing', '노장이라도 물러서 주지 않겠다!']], end: '허허… 세월이 야속하구나.' },
  ] },
  b36: { duels: [{ a: 'zhaoyun', b: 'zhuran36', say: [['zhuran', '유비의 목만 얻으면 전쟁은 끝난다!'], ['zhaoyun', '강주에서 달려왔다. 주공께는 한 걸음도 못 간다!']], end: '조자룡이 여기까지…! 퇴각하라!' }] },
  b37: {
    add: [E('jinhuan', 'jinhuan37', 9, 3, 29)], drop: [[8, 3]],
    duels: [{ a: 'zhaoyun', b: 'jinhuan37', say: [['jinhuan', '금환삼결 원수님이시다! 북쪽 늙은이가 겁도 없구나!'], ['zhaoyun', '늙은 창이 더 아픈 법이다.']], end: '대왕님… 이 노인네 무섭습니다…' }],
  },
  b40: {
    duels: [{ a: 'zhaoyun', b: 'zhurong40', say: [['zhurong', '내 비도를 피한 장수는 없었다!'], ['zhaoyun', '그럼 오늘 처음 보게 될 것이다.']], end: '흥… 제법이구나!' }],
    persuade: [{ a: 'zhugeliang', b: 'menghuo40', keep: true, say: [['zhugeliang', '일곱 번째일세. 다시 놓아줄 테니 군사를 모아 오겠는가?'], ['menghuo', '…승상의 덕은 하늘과 같습니다. 남쪽 사람은 다시 배반하지 않겠습니다!'], ['menghuo', '이 맹획도 승상의 군사로 써 주십시오!']] }],
  },
  b41: {
    duels: [{ a: 'zhaoyun', b: 'jiangwei41', say: [['zhaoyun', '젊은이의 창법이 예사롭지 않구나. 이름이 무엇인가?'], ['jiangwei', '천수의 강유다! 노장군이라도 봐드리지 않습니다!']], end: '이 노장군… 과연 상산의 조자룡!' }],
    persuade: [{ a: 'zhugeliang', b: 'jiangwei41', keep: true, say: [['zhugeliang', '초가를 나온 뒤로 내 배운 것을 전할 사람을 찾았네. 오늘 그 사람을 만났구나.'], ['jiangwei', '성문은 닫히고 돌아갈 곳도 없는 저를… 그리 보아 주십니까.'], ['jiangwei', '강유, 평생 스승으로 모시겠습니다!']] }],
  },
  b42: {
    add: [E('hande', 'hande42', 9, 5, 30)], drop: [[9, 4]],
    duels: [{ a: 'zhaoyun', b: 'hande42', say: [['hande', '서량의 한덕이다! 내 아들들의 원수를 갚겠다!'], ['zhaoyun', '일흔이 되어도 창은 늙지 않는다. 오너라!']], end: '일흔 노인이… 이럴 수가…' }],
  },
  b45: { duels: [{ a: 'weiyan', b: 'haozhao45', say: [['haozhao', '진창성은 천 명으로도 십만을 막는다.'], ['weiyan', '성벽 뒤에만 숨지 말고 나와서 겨루자!']], end: '성은… 내주지 않으려 했건만…' }] },
  b46: {
    add: [E('wangshuang', 'wangshuang46', 7, 2, 30)], drop: [[7, 3]],
    duels: [{ a: 'weiyan', b: 'wangshuang46', say: [['wangshuang', '예순 근 칼을 견딜 놈이 있느냐!'], ['weiyan', '칼이 무거우면 휘두르기 전에 끝난다!']], end: '언제… 뒤로 돌아왔느냐…' }],
  },
};
// 이기면 바로 전투가 끝나는 일기토·설득은 이 턴부터(첫 턴에 끝나 버리지 않게)
export const FROM = { huaxiong: 3, machao23: 5, menghuo40: 4, jiangwei41: 5, zhaofan19: 4, zhangren24: 3, xiahouyuan26: 4, huangzhong20: 4 };
// 우리 장수 곁에서 튀어나오는 복병 사건(id → 노리는 장수)
export const AMBUSH = { b22r: 'lead', b32b: 'lead', b7r: 'lead' };

// v2.8에서 다시 맞춤(올릴 때는 +0.15까지)
// 적의 기세(v2.2 난이도): 그 전투 적의 체력·공격·지력 배수. 시험 봇(tests/calibrate.mjs)으로 「보통」 첫 시도 승률 60~75%에 맞춤, 쉬움은 이 값의 EASY_POW배(rules.js powOf)
export const POW = {b1: 1.3, b2: 1.35, b3: 1.3, b4: 2, b5: 2.2, b6: 0.9, b7: 1.1, b8: 0.85, b9: 1.35, b10: 1.25, b11: 1.7, b12: 1.7, b13: 1.35, b14: 1.65, b15: 1, b16: 1.85, b17: 1.6, b18: 1.6, b19: 1.3, b20: 1.55, b21: 1.45, b22: 1.1, b23: 2.05, b24: 0.65, b25: 1.05, b26: 1.35, b27: 1.55, b28: 1.65, b29: 1.55, b30: 1.7, b31: 1, b32: 1.3, b33: 1.55, b34: 1.5, b35: 1.05, b36: 1.55, b37: 1.55, b38: 1.05, b39: 1.2, b40: 1.65, b41: 1.95, b42: 1.75, b43: 1.3, b44: 1.15, b45: 1.4, b46: 1.25, b47: 1.4, b48: 1.5, b49: 1.25, b50: 2.2};

// 전투 자료에 합치기: 새 장수 놓기(그 자리의 병사는 뺌) · 일기토 · 설득 · 승리 조건 · 기다리는 적
export function applyMeets(B) {
  const M = MEETS[B.id] || (B.id[0] === 'w' ? { duels: B.duels, persuade: B.persuade } : {});   // v2.4 위나라 정벌 길은 자료(wei.js)에 함께 있음
  if (M.drop) B.units = B.units.filter((u) => !(u.side === 'e' && !u.uid && M.drop.some(([x, y]) => u.x === x && u.y === y)));
  if (M.add) B.units.push(...M.add);
  if (M.events) B.events = [...(B.events || []), ...M.events];
  if (M.win) B.win = M.win;
  if (M.goal) B.goal = M.goal;
  B.duels = M.duels || [];
  B.persuade = M.persuade || [];
  for (const d of [...B.duels, ...B.persuade]) if (FROM[d.b]) d.from = FROM[d.b];
  for (const e of B.events || []) if (AMBUSH[e.id]) for (const a of e.do) if (a.spawn) for (const o of a.spawn) o.near = AMBUSH[e.id];
  // 두 번째 무리: 적진 깊은 쪽 병사 절반은 가까이 오거나 4턴이 될 때까지 기다렸다가 함께 나옴(버티기·탈출 전투는 처음부터 몰려옴)
  if (['boss', 'rout', 'left'].includes(B.win.type) || B.id === 'b8') {
    const [sx, sy] = B.start[0], far = (u) => Math.abs(u.x - sx) + Math.abs(u.y - sy);
    const mob = B.units.filter((u) => u.side === 'e' && !u.ai && !u.uid && !u.boss).sort((a, b) => far(b) - far(a));
    for (const u of mob.slice(0, Math.floor(mob.length / 2))) { u.ai = 'wait'; u.wake = 4; }
  }
  B.pow = POW[B.id] || B.pow || 1;
  B.ver += 1;
  return B;
}
