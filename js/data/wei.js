// v2.4 위나라 정벌 길(영걸전 4장 방식) — 맥성에서 관우를 살리고 오나라와 손잡으면 33장부터 이 8전투로. 지도·대사는 새로 만듦
const R = (key, x, y, lv, more = {}) => ({ key, side: 'e', x, y, lv, ...more });
const A = (key, x, y, lv, more = {}) => ({ key, side: 'a', x, y, lv, ...more });
const G = (x, y, r = 3) => ({ ai: 'guard', guard: { x, y, r } });
const VIL = (gift, line) => ({ id: 'vil', when: { village: true }, do: [{ talk: [['villager', line]] }, { give: gift }] });
const T1 = { turn: 1, side: 'p' };

export const WEI_BATTLES = [
  {
    id: 'w1', ver: 1, name: '양양', bg: 'pass',
    goal: '조인을 물리치세요', win: { type: 'boss', bosses: ['caoren_w1'] }, limit: 26,
    map: [
      '..#######g#####...',
      '..#ccccccccccc#.f.',
      '..#ccccccccccc#...',
      '..######g######...',
      '........r.........',
      'wwwwwwwwbwwwwwbwww',
      'wwwwwwwwbwwwwwbwww',
      '..ff....r.....r...',
      '.v......r..f..r.v.',
      '...f....rrrrrrr...',
      '........r.........',
    ],
    start: [[8, 9], [7, 9], [9, 10], [8, 10], [7, 10], [13, 9], [14, 10], [6, 10]],
    units: [
      R('caoren', 8, 1, 28, { uid: 'caoren_w1', boss: true, ...G(8, 2) }), R('lidian', 14, 4, 27, { uid: 'lidian_w1' }),
      R('inf', 8, 4, 27, G(8, 4, 2)), R('inf', 7, 4, 27), R('arc', 5, 4, 27, G(5, 4, 2)), R('arc', 11, 4, 27, G(11, 4, 2)),
      R('arc', 5, 2, 27), R('arc', 11, 2, 27), R('str', 9, 2, 27), R('cav', 16, 4, 27),
    ],
    events: [
      { id: 'w1a', when: T1, do: [{ talk: [['guanyu', '번성에서 다하지 못한 싸움, 오늘 끝을 보겠습니다.'], ['caoren', '관우가 살아 있었단 말이냐! 다리를 막아라!'], ['zhugeliang', '다리는 둘입니다. 동쪽 다리로 적의 옆을 찌르십시오.']] }] },
      { id: 'w1r', when: { turn: 4, side: 'a' }, do: [{ talk: [['huanggai', '강동의 황개가 약속을 지키러 왔습니다!']] }, { spawn: [A('handang', 1, 7, 27), A('arc', 0, 8, 26), A('inf', 2, 8, 26)] }] },
      VIL({ herb2: 2 }, '형주가 다시 하나가 된다니 꿈만 같습니다. 이것을 받으십시오.'),
    ],
    duels: [{ a: 'guanyu', b: 'caoren_w1', from: 3, say: [['caoren', '운장, 그대와는 끝까지 창을 맞대는구나.'], ['guanyu', '그대의 끈기는 인정한다. 허나 오늘은 길을 비켜라!']], end: '형님… 양양을 지키지 못했습니다…' },
      { a: 'zhangbao', b: 'lidian_w1', say: [['lidian', '어린 장수가 겁도 없이 앞장섰구나.'], ['zhangbao', '아버님의 장팔사모, 그 아들도 휘두를 줄 안다!']], end: '호랑이 새끼였구나…' }],
    reward: { gold: 3200, items: { herb2: 3 } }, pow: 1.95,
  },
  {
    id: 'w2', ver: 1, name: '신야 탈환', bg: 'field',
    goal: '하후돈을 물리치세요', win: { type: 'boss', bosses: ['xiahoudun_w2'] }, limit: 26,
    map: [
      'ffff......ffff..mm',
      'ff..rrrrrr..ff...m',
      'f..rr....rr....f..',
      '..rr..ff..rr..ff..',
      '.rr..ffff..rrrrrrr',
      '.r..ff##ff..r.....',
      '.r..f.cc.f..r..v..',
      '.rr..ffff..rr.....',
      '..rr..ff..rr...ff.',
      'v..rrrrrrrr...ffff',
    ],
    start: [[4, 9], [3, 9], [5, 9], [6, 9], [2, 8], [3, 8], [7, 9], [1, 7]],
    units: [
      R('xiahoudun', 16, 4, 28, { uid: 'xiahoudun_w2', boss: true, ...G(15, 4, 4) }), R('xiahoude', 9, 2, 27, { uid: 'xiahoude_w2' }),
      R('cav', 12, 4, 27), R('cav', 12, 6, 27), R('cav', 11, 8, 27), R('inf', 6, 6, 27, G(6, 6, 2)), R('arc', 7, 6, 27, G(7, 6, 2)),
      R('sor', 14, 4, 27), R('inf', 10, 3, 27), R('arc', 5, 1, 27),
    ],
    events: [
      { id: 'w2a', when: T1, do: [{ talk: [['liubei', '신야로구나. 선생을 처음 모시고 돌아온 곳이 이 성이었습니다.'], ['zhugeliang', '그때는 불로 지켰으나, 이번에는 되찾을 차례입니다.'], ['xiahoudun', '박망파의 불을 잊지 않았다! 숲에 들어가지 마라!']] }] },
      { id: 'w2r', when: { turn: 4, side: 'e' }, do: [{ talk: [['xiahoudun', '기병은 뒤로 돌아라! 제갈량의 수레를 노려라!']] }, { spawn: [R('cav', 0, 5, 27), R('cav', 0, 6, 27)] }] },
      VIL({ herb2: 1, bean: 1 }, '나리! 저희를 데리고 강을 건너 주셨던 그분이시군요!'),
    ],
    duels: [{ a: 'huangzhong', b: 'xiahoudun_w2', from: 3, say: [['xiahoudun', '묘재의 원수가 제 발로 왔구나!'], ['huangzhong', '한쪽 눈으로도 내 화살이 보이느냐!']], end: '묘재야… 형이 원수를 갚지 못했다…' },
      { a: 'yanyan', b: 'xiahoude_w2', say: [['xiahoude', '늙은이들만 데리고 왔느냐!'], ['yanyan', '늙은이에게 지면 더 부끄러울 텐데 괜찮겠느냐?']], end: '이런 노인이 다 있나…' },
      { a: 'zhangfei', b: 'xiahoudun_w2', from: 3, say: [['xiahoudun', '장비! 술은 아직도 못 끊었느냐!'], ['zhangfei', '네놈을 꺾고 한 동이 마실 참이다!']], end: '큭… 말을 돌려라!' }],
    reward: { gold: 3200, items: { herb2: 2, bean: 2 } }, pow: 1.6,
  },
  {
    id: 'w3', ver: 1, name: '완성', bg: 'night',
    goal: '서황을 물리치세요', win: { type: 'boss', bosses: ['xuhuang_w3'] }, limit: 26,
    map: [
      '...##########...',
      '...#cccccccc#...',
      '.f.#cc####cc#.f.',
      '...#cc#cc#cc#...',
      '...#cc#gg#cc#...',
      '...#cccccccc#...',
      '...####gg####...',
      '.ff....rr....ff.',
      '.......rr.......',
      '.v..rrrrrrrr..v.',
      '....r......r....',
    ],
    start: [[7, 9], [8, 9], [6, 9], [9, 9], [4, 10], [11, 10], [5, 9], [10, 9]],
    units: [
      R('xuhuang', 7, 3, 29, { uid: 'xuhuang_w3', boss: true, ...G(7, 4, 3) }), R('mengda', 5, 5, 27, { uid: 'mengda_w3', ...G(5, 5, 3) }),
      R('inf', 7, 5, 28, G(7, 5, 2)), R('inf', 8, 5, 28, G(8, 5, 2)), R('arc', 4, 5, 28), R('arc', 11, 5, 28), R('arc', 4, 1, 28), R('str', 8, 3, 28),
      R('cav', 2, 7, 28), R('cav', 13, 8, 28), R('str', 9, 8, 28),
    ],
    events: [
      { id: 'w3a', when: T1, do: [{ talk: [['soldier', '완성의 성벽은 두 겹입니다. 안쪽 문까지 뚫어야 합니다!'], ['xuhuang', '밤을 틈타 왔는가. 횃불을 올려라!'], ['guanyu', '공명, 오랜 벗이여. 싸움터에서 다시 만났구나.']] }] },
      { id: 'w3r', when: { turn: 5, side: 'e' }, do: [{ talk: [['soldier', '성 밖 숲에서 위군이 돌아옵니다!']] }, { spawn: [R('cav', 0, 8, 28), R('inf', 15, 8, 28)] }] },
      VIL({ herb2: 2 }, '밤길이 어둡습니다. 성벽 서쪽에는 궁병이 많다더군요.'),
    ],
    duels: [{ a: 'guanyu', b: 'xuhuang_w3', from: 3, say: [['xuhuang', '운장, 나랏일에 사사로운 정은 없네.'], ['guanyu', '그 말을 번성에서도 들었지. 이번에는 내가 이기겠네.']], end: '…과연 운장이로군. 물러가겠네.' }],
    persuade: [{ a: 'liubei', b: 'mengda_w3', say: [['liubei', '맹달, 운장을 구할 때 그대가 서쪽 문을 열었다 들었네.'], ['mengda', '그 일로 위나라에서도 저를 믿지 않습니다…'], ['liubei', '돌아오게. 지난 일은 묻지 않겠네.'], ['mengda', '주공…! 이 목숨, 다시 바치겠습니다!']] }],
    reward: { gold: 3400, items: { herb2: 3 } }, pow: 1.75,
  },
  {
    id: 'w4', ver: 1, name: '장안', bg: 'castle',
    goal: '장합을 물리치세요', win: { type: 'boss', bosses: ['zhanghe_w4'] }, limit: 28,
    map: [
      'mm..############..mm',
      'm...#cccccccccc#...m',
      '....#cccccccccc#....',
      '....gcccccccccc#....',
      '....#cccccccccc#....',
      '....#####gg#####....',
      '..f......rr......f..',
      '.ff......rr......ff.',
      'wwwwwwwbbrrwwwwbwwww',
      '.v......rrr....r....',
      '........rrrrrrrr..v.',
    ],
    start: [[9, 10], [8, 10], [10, 10], [8, 9], [10, 9], [14, 10], [15, 10], [7, 10]],
    units: [
      R('zhanghe', 10, 2, 29, { uid: 'zhanghe_w4', boss: true, ...G(10, 2, 4) }), R('jiangwei', 9, 6, 28, { uid: 'jiangwei_w4', ...G(9, 6, 4) }), R('haozhao', 6, 4, 28, { uid: 'haozhao_w4', ...G(6, 4, 3) }),
      R('inf', 9, 4, 28), R('inf', 10, 4, 28), R('arc', 12, 4, 28), R('arc', 7, 4, 28), R('str', 11, 2, 28), R('car', 13, 6, 28), R('cav', 4, 6, 28), R('cav', 16, 6, 28),
    ],
    events: [
      { id: 'w4a', when: T1, do: [{ talk: [['machao', '장안… 아버님과 일족의 원한이 서린 땅입니다.'], ['zhanghe', '마초와 유비가 함께 왔구나. 성문을 닫아라!'], ['zhugeliang', '성문 앞의 젊은 장수, 진을 펴는 솜씨가 예사롭지 않군요. 이야기를 나눠 보고 싶습니다.']] }] },
      { id: 'w4r', when: { turn: 5, side: 'a' }, do: [{ talk: [['madai', '서량의 기병이 서문으로 왔습니다! 형님, 함께 치십시다!']] }, { spawn: [A('cav', 1, 3, 28), A('cav', 1, 4, 28)] }] },
      VIL({ herb2: 2 }, '저 성은 고조 황제의 도읍이었지요. 다시 한나라 깃발을 보게 될 줄이야.'),
    ],
    duels: [{ a: 'zhangfei', b: 'zhanghe_w4', from: 4, say: [['zhanghe', '와구관의 빚을 오늘 갚아 주마!'], ['zhangfei', '하하! 빚을 더 늘려 주마!']], end: '또… 이 털보에게…' },
      { a: 'machao', b: 'zhanghe_w4', from: 4, say: [['zhanghe', '서량의 금마초가 유비의 개가 되었느냐!'], ['machao', '주인을 바로 찾았을 뿐이다. 창을 받아라!']], end: '서량의 창은… 여전하구나…' }],
    persuade: [{ a: 'zhugeliang', b: 'jiangwei_w4', say: [['zhugeliang', '그대의 진은 여덟 문 가운데 세 문을 비워 두었더군. 누구에게 배웠는가?'], ['jiangwei', '홀로 책을 읽어 익혔습니다. 허나 이곳에서는 아무도 제 말을 듣지 않습니다.'], ['zhugeliang', '내 평생 배운 것을 전할 사람을 찾고 있었네.'], ['jiangwei', '승상…! 저를 제자로 받아 주십시오!']] }],
    reward: { gold: 3600, items: { herb2: 3, armor5: 1 } }, pow: 1.5,
  },
  {
    id: 'w5', ver: 1, name: '낙양', bg: 'castle',
    goal: '조진과 사마의를 모두 물리치세요', win: { type: 'boss', bosses: ['caozhen_w5', 'simayi_w5'] }, limit: 30,
    map: [
      '######g#######g#####',
      '#cccccccc##cccccccc#',
      '#cccccccc##cccccccc#',
      '#ccccccccggcccccccc#',
      '#cccccccc##cccccccc#',
      '#####gg######gg#####',
      '.....rr..ff..rr.....',
      '.f...rr......rr...f.',
      '.....rrrrrrrrrr.....',
      '.v.......rr.......v.',
      '.........rr.........',
    ],
    start: [[9, 9], [10, 9], [9, 10], [10, 10], [8, 9], [11, 9], [6, 8], [13, 8]],
    units: [
      R('caozhen', 4, 2, 29, { uid: 'caozhen_w5', boss: true, ...G(4, 2, 4) }), R('simayi', 15, 2, 30, { uid: 'simayi_w5', boss: true, ...G(15, 2, 4) }), R('wangshuang', 6, 6, 29, { uid: 'wangshuang_w5' }),
      R('inf', 5, 4, 29, G(5, 4, 2)), R('inf', 14, 4, 29, G(14, 4, 2)), R('arc', 3, 4, 29), R('arc', 16, 4, 29), R('sor', 13, 2, 29), R('str', 6, 2, 29),
      R('cav', 13, 6, 29), R('cav', 17, 7, 29), R('cav', 2, 7, 29),
    ],
    events: [
      { id: 'w5a', when: T1, do: [{ talk: [['liubei', '불탄 도읍에 다시 궁궐이 섰구나… 한나라의 하늘을 되찾으리라.'], ['simayi', '서문과 동문을 나누어 막으십시오. 적이 갈라지면 그때 치면 됩니다.'], ['zhugeliang', '저 사람이 사마의입니다. 위나라에서 가장 조심할 상대입니다.']] }] },
      { id: 'w5l', when: { down: 'caozhen_w5' }, do: [{ talk: [['simayi', '조진이 무너졌는가. 물러날 길을 살펴라.']] }] },
      VIL({ herb2: 2, bean: 1 }, '동탁이 불태운 뒤로 우리는 기다렸습니다. 한나라 만세!'),
    ],
    duels: [{ a: 'weiyan', b: 'wangshuang_w5', say: [['wangshuang', '유성추에 머리가 깨지고 싶으냐!'], ['weiyan', '무거운 것만 휘두르는 놈은 뒤가 비는 법이지.']], end: '뒤에서… 비겁한…' },
      { a: 'zhaoyun', b: 'caozhen_w5', from: 4, say: [['caozhen', '장판의 조자룡이라더니 머리가 다 세었구나!'], ['zhaoyun', '머리는 세어도 창끝은 세지 않는다!']], end: '이… 이 늙은 호랑이가…' },
      { a: 'jiangwei', b: 'simayi_w5', from: 5, say: [['simayi', '제갈량의 새 제자인가. 스승보다 성급하구나.'], ['jiangwei', '승상의 가르침을 창으로 보여 드리겠다!']], end: '젊은 용이 하나 더 있었군…' }],
    reward: { gold: 3800, items: { herb2: 3, book: 1 } }, pow: 1.4,
  },
  {
    id: 'w6', ver: 1, name: '허창', bg: 'palace',
    goal: '허저를 물리치세요', win: { type: 'boss', bosses: ['xuchu_w6'] }, limit: 28,
    map: [
      '....############....',
      '.f..#cccccccccc#..f.',
      '....#cccccccccc#....',
      '....###cc##cc###....',
      '.v....#cc##cc#....v.',
      '......#gg##gg#......',
      '..ff...r....r...ff..',
      '.......r....r.......',
      '..rrrrrrrrrrrrrrrr..',
      '..r....f....f....r..',
      '..r..............r..',
    ],
    start: [[2, 9], [2, 10], [17, 9], [17, 10], [3, 8], [16, 8], [3, 10], [16, 10]],
    units: [
      R('xuchu', 9, 1, 30, { uid: 'xuchu_w6', boss: true, ...G(9, 2, 4) }), R('zhangliao', 9, 7, 30, { uid: 'zhangliao_w6', ...G(9, 7, 4) }), R('caopi', 11, 1, 29, { uid: 'caopi_w6', ...G(11, 1, 2) }),
      R('inf', 7, 4, 29, G(7, 4, 2)), R('inf', 12, 4, 29, G(12, 4, 2)), R('arc', 6, 2, 29), R('arc', 13, 2, 29), R('str', 10, 2, 29), R('car', 10, 7, 29),
      R('cav', 7, 8, 29), R('cav', 12, 8, 29), R('inf', 9, 9, 29),
    ],
    events: [
      { id: 'w6a', when: T1, do: [{ talk: [['liubei', '저 궁 안에 천자께서 갇혀 계신다. 옥대의 피눈물을 하루도 잊은 적이 없다!'], ['zhangliao', '운장… 이렇게 다시 만나는구나.'], ['guanyu', '문원, 그대는 의를 아는 사람이다. 이야기를 하자.']] }] },
      { id: 'w6r', when: { turn: 4, side: 'e' }, do: [{ talk: [['caopi', '궁궐 문을 지켜라! 천자를 업으로 모셔라!']] }, { spawn: [R('inf', 0, 6, 29), R('cav', 19, 6, 29)] }] },
      VIL({ herb2: 2 }, '천자께서 날마다 동쪽 누각에서 형주 쪽을 바라보신답니다.'),
    ],
    duels: [{ a: 'machao', b: 'xuchu_w6', from: 4, say: [['xuchu', '동관에서 못다 한 싸움, 갑옷 벗고 마저 하자!'], ['machao', '호치! 이번에는 말이 아니라 네가 쓰러진다!']], end: '하… 시원하게 졌다…' },
      { a: 'guanxing', b: 'caopi_w6', say: [['caopi', '글도 칼도 천하 으뜸인 나를 네가?'], ['guanxing', '아버님의 청룡도 앞에서 글자랑은 접어 두어라!']], end: '업으로… 업으로 가자!' }],
    persuade: [{ a: 'guanyu', b: 'zhangliao_w6', say: [['guanyu', '하비의 산 위에서, 그대는 내게 살아서 의를 지키라 하였네.'], ['zhangliao', '…기억하네. 그때 그대가 세 가지를 청했지.'], ['guanyu', '이번에는 내가 청하네. 한나라의 백성을 위해 함께 가세.'], ['zhangliao', '승상의 은혜는 여기까지일세. 운장, 그대와 함께 가겠네.']] }],
    reward: { gold: 4000, items: { herb2: 3, bean: 2 } }, pow: 1.55,
  },
  {
    id: 'w7', ver: 1, name: '업성 밖', bg: 'field',
    goal: '적을 모두 물리치세요', win: { type: 'rout' }, limit: 28,
    map: [
      '..####g####g####..',
      '......r....r......',
      '.ff...r....r...ff.',
      '......r....r......',
      'wwwwwwbwwwwbwwwwww',
      '......r....r......',
      '..v...r.ff.r...v..',
      '......r....r......',
      '.f..rrrrrrrrrr..f.',
      '....r...rr...r....',
      '........rr........',
    ],
    start: [[8, 9], [9, 9], [8, 10], [9, 10], [7, 8], [10, 8], [5, 8], [12, 8]],
    units: [
      R('xiahoumao', 6, 2, 29, { uid: 'xiahoumao_w7' }), R('hande', 11, 2, 29, { uid: 'hande_w7' }), R('caiyang', 13, 3, 29, { uid: 'caiyang_w7' }),
      R('inf', 6, 3, 29), R('inf', 11, 3, 29), R('arc', 4, 3, 29), R('arc', 13, 2, 29), R('sor', 8, 2, 29), R('cav', 2, 6, 29), R('cav', 15, 5, 29), R('car', 9, 3, 29),
    ],
    events: [
      { id: 'w7a', when: T1, do: [{ talk: [['soldier', '업성 앞 강가에 위나라의 남은 군사가 모두 모였습니다!'], ['zhangfei', '형님, 이 싸움만 지나면 끝이 보입니다!'], ['liubei', '모두 살아서 저 성문을 지나세.']] }] },
      { id: 'w7r', when: { turn: 4, side: 'a' }, do: [{ talk: [['sunquan', '유 황숙! 강동의 군사가 동쪽에서 함께 치겠습니다!']] }, { spawn: [A('zhuran', 17, 7, 28), A('luxun', 17, 6, 28), A('inf', 16, 7, 28)] }] },
      VIL({ herb2: 2 }, '강가의 안개가 걷히면 다리가 둘 보입니다.'),
    ],
    duels: [{ a: 'zhaoyun', b: 'hande_w7', say: [['hande', '서량의 큰 도끼를 받아 보아라!'], ['zhaoyun', '도끼가 크면 빈틈도 크다.']], end: '아들들아… 물러나라…' },
      { a: 'weiyan', b: 'xiahoumao_w7', say: [['xiahoumao', '나는 부마다! 감히 칼을 겨누느냐!'], ['weiyan', '부마의 말은 얼마나 빠른지 보자!']], end: '사, 살려 다오!' },
      { a: 'guanyu', b: 'caiyang_w7', say: [['caiyang', '조카의 원수, 관우! 이날만 기다렸다!'], ['guanyu', '북소리 세 번이면 충분하다.']], end: '한 번… 울리기도 전에…' }],
    reward: { gold: 4200, items: { herb2: 4 } }, pow: 1.4,
  },
  {
    id: 'w8', ver: 1, name: '업성', bg: 'palace',
    goal: '조조를 물리치세요', win: { type: 'boss', bosses: ['caocao_w8'] }, limit: 30,
    map: [
      '####################',
      '#ccccccc####ccccccc#',
      '#ccccccccccccccccc##',
      '#cc##cc######cc##cc#',
      '#cc##cc#cccc#cc##cc#',
      '#ccccccgccccgcccccc#',
      '#cc##cc#cccc#cc##cc#',
      '#cc##cc##gg##cc##cc#',
      '#cccccccccccccccccc#',
      '#########gg#########',
      '....f....rr....f....',
      '.v.......rr.......v.',
    ],
    start: [[9, 11], [10, 11], [9, 10], [10, 10], [8, 11], [11, 11], [8, 10], [11, 10]],
    units: [
      R('caocao', 9, 4, 30, { uid: 'caocao_w8', boss: true, ...G(9, 5, 3) }), R('simayi', 5, 2, 30, { uid: 'simayi_w8', ...G(5, 2, 4) }), R('xiahoudun', 14, 5, 30, { uid: 'xiahoudun_w8', ...G(14, 5, 4) }), R('xuhuang', 5, 5, 30, { uid: 'xuhuang_w8', ...G(5, 5, 4) }),
      R('inf', 9, 8, 30, G(9, 8, 2)), R('inf', 10, 8, 30, G(10, 8, 2)), R('arc', 6, 8, 30), R('arc', 13, 8, 30), R('str', 10, 4, 30), R('sor', 14, 2, 30), R('cav', 2, 8, 30), R('cav', 17, 8, 30),
    ],
    events: [
      { id: 'w8a', when: T1, do: [{ talk: [['caocao', '현덕… 매실주를 마시던 날, 내가 말하였지. 천하의 영웅은 그대와 나뿐이라고.'], ['liubei', '그날 젓가락을 떨어뜨린 것은 천둥 때문이 아니었네.'], ['caocao', '하하하! 이제야 털어놓는군. 오라, 끝을 보자!']] }] },
      { id: 'w8r', when: { turn: 5, side: 'e' }, do: [{ talk: [['simayi', '뒷문의 군사를 돌려라. 승상을 지켜라!']] }, { spawn: [R('inf', 9, 2, 30), R('cav', 10, 2, 30)] }] },
      VIL({ herb2: 3 }, '성안 백성은 싸움이 끝나기만을 빌고 있습니다.'),
    ],
    duels: [{ a: 'liubei', b: 'caocao_w8', from: 5, say: [['caocao', '그대는 늘 졌으나 한 번도 꺾이지 않았지. 그것이 두려웠다.'], ['liubei', '나를 일으킨 것은 언제나 백성과 형제들이었네. 이제 칼을 놓게!']], end: '…내가 졌다. 천하는… 그대의 것이다.' },
      { a: 'guanyu', b: 'xiahoudun_w8', say: [['xiahoudun', '오관의 원한, 아직 식지 않았다!'], ['guanyu', '길을 막는 자는 그때도 지금도 하나다.']], end: '맹덕… 먼저 물러나네…' },
      { a: 'zhangfei', b: 'xuhuang_w8', say: [['xuhuang', '장판의 고함, 이 귀로 한 번 더 듣는구나.'], ['zhangfei', '원하면 몇 번이고 질러 주마!']], end: '고막이… 물러서라!' }],
    reward: { gold: 8000, items: { herb2: 5 } }, pow: 1.5,
  },
];

// 이야기: [앞, 뒤] — 한 전투에 [배경, [[누가, 말]…]] 장면들. if = 방통이 살아 있을 때만('tong')/없을 때만('!tong')
const S = (bg, lines) => ({ bg, lines: lines.map(([who, text, cond]) => (cond ? { who, text, if: cond } : { who, text })) });
export const WEI_STORY = [
  [[S('palace', [
    ['narr', '맥성에서 살아 돌아온 관우는 유비 앞에 무릎을 꿇었다.'], ['guanyu', '형님, 형주를 잃은 죄를 물어 주십시오.'], ['liubei', '운장! 자네가 살아 왔는데 형주가 무슨 대수인가!'], ['zhangfei', '작은형님! 다시는 혼자 두지 않겠습니다! 으하하, 술을 가져와라!'],
    ['zhugeliang', '천운입니다. 이제 손권과 다시 손을 잡고 북쪽을 보실 때입니다.'], ['pangtong', '공명의 말이 옳습니다. 동쪽의 문을 닫아야 북쪽의 문이 열립니다.', 'tong']]),
  S('camp', [
    ['narr', '제갈량은 배를 타고 강동으로 건너갔다.'], ['lusu', '두 집안이 싸우면 웃는 것은 조조뿐입니다. 저는 처음부터 그리 말씀드렸습니다.'], ['sunquan', '좋습니다. 형주 남쪽은 우리가, 양양부터 북쪽은 유 황숙께서 맡으십시오. 조조를 함께 칩시다.'],
    ['guanxing', '아버님! 저도 이제 함께 싸우겠습니다!'], ['zhangbao', '아버님의 창 곁은 제 자리입니다!'], ['liubei', '좋다. 첫걸음은 양양이다. 나아가세!']])],
  [S('castle', [['narr', '양양의 성문에 유비의 깃발이 올랐다. 관우는 오래도록 번성 쪽을 바라보았다.'], ['guanyu', '우금의 군사가 잠겼던 물도 이제 다 빠졌구나.'], ['liubei', '다음은 신야일세. 우리가 처음 뿌리를 내린 곳이지.']])]],
  [[S('field', [['narr', '신야는 오래전 유비가 작은 성 하나로 버티던 곳이었다. 지금은 하후돈이 지키고 있었다.'], ['villager', '유비 나리가 오신다! 강을 함께 건넜던 나리가 돌아오신다!'], ['zhangfei', '하후돈 그 애꾸눈이 또 왔답니다! 이번에도 불이면 되겠습니까, 군사?'], ['zhugeliang', '불에 덴 사람은 불부터 살핍니다. 이번에는 길로 몰아붙이십시오.'], ['pangtong', '숲에 연기만 조금 피우시지요. 겁먹은 적은 스스로 길로 나옵니다.', 'tong']])],
  [S('village', [['narr', '신야의 백성들은 길가에 나와 술과 밥을 내놓았다.'], ['liubei', '그때 끝까지 지켜 드리지 못했습니다. 늦어서 미안합니다.'], ['villager', '돌아와 주셨으니 되었습니다, 나리.']])]],
  [[S('camp', [['narr', '완성은 허도로 가는 남쪽 문이었다. 서황이 두 겹 성벽 안에서 기다렸다.'], ['zhaoyun', '정면은 화살이 빗발칩니다. 밤에 치는 것이 좋겠습니다.'], ['liubei', '성안에 맹달이 있다 들었네. 운장을 살린 사람일세. 되도록 말로 풀어 보세.'], ['fazheng', '맹달은 제 오랜 벗입니다. 마음이 약할 뿐, 나쁜 사람은 아닙니다.']])],
  [S('night', [['narr', '새벽이 오기 전에 완성의 불이 꺼졌다. 서황은 군사를 거두어 북쪽으로 물러났다.'], ['zhugeliang', '이제 길은 둘입니다. 먼저 서쪽의 장안을 얻어 뒤를 든든히 하십시오.']])]],
  [[S('pass', [['narr', '유비의 군사는 관중으로 들어섰다. 마초의 이름을 들은 서량의 부족들이 앞다투어 모였다.'], ['machao', '강족의 기병 삼천이 함께하겠다 합니다. 장안은 제가 길을 압니다.'], ['madai', '형님, 이번에는 이기고 돌아가 제사를 올리십시다.'], ['wangping', '저도 이 땅에서 자랐습니다. 샛길을 안내하겠습니다.']])],
  [S('castle', [['narr', '장안의 성문이 열렸다. 유비는 가장 먼저 한나라 황제들의 능을 찾아 절을 올렸다.'], ['liubei', '사백 년 한나라의 자손 유비, 이제야 왔습니다.'], ['machao', '아버님… 원수의 성에 우리 깃발이 섰습니다. 편히 쉬십시오.']])]],
  [[S('camp', [['narr', '낙양에는 조진과 사마의가 십만 군사를 거느리고 있었다.'], ['zhugeliang', '사마의는 이길 수 없으면 싸우지 않는 사람입니다. 싸우러 나왔다면 이길 셈이 있다는 뜻이지요.'], ['pangtong', '그렇다면 셈을 어그러뜨리면 됩니다. 두 문을 한꺼번에 치시지요.', 'tong'], ['weiyan', '서문은 제가 부수겠습니다!'], ['liubei', '낙양은 한나라의 도읍일세. 불은 쓰지 말게.']])],
  [S('palace', [['narr', '유비는 불타지 않은 낙양의 거리를 걸었다. 동탁이 떠난 지 서른 해 만이었다.'], ['zhangfei', '형님, 호뢰관에서 여포와 싸울 때가 엊그제 같습니다.'], ['guanyu', '그때 우리는 이름도 없는 궁수와 보졸이었지.'], ['liubei', '이름은 없었어도 마음은 지금과 같았네.']])]],
  [[S('palace', [['narr', '허창에는 천자가 있었다. 조조는 천자의 이름으로 천하를 호령해 왔다.'], ['liubei', '옥대에 피로 쓴 글을 받은 날부터 스무 해가 흘렀구나.'], ['guanyu', '성 앞은 장문원이 지킨다 합니다. 그 사람과는 제가 이야기하겠습니다.'], ['jianyong', '현덕, 이러다 정말 끝까지 가겠구먼. 돗자리 짜던 자네가 말일세.'], ['liubei', '하하, 자네가 옆에 있어 여기까지 왔네.']])],
  [S('palace', [['narr', '천자는 궁궐 계단을 내려와 유비의 손을 잡았다.'], ['liubei', '신 유비, 너무 늦었습니다. 이제 한나라는 폐하께 돌아왔습니다.'], ['narr', '그러나 조조는 업성에서 마지막 군사를 모으고 있었다.']])]],
  [[S('field', [['narr', '업성은 조조가 평생 쌓아 올린 성이었다. 성 앞 강가를 위나라의 남은 군사가 메웠다.'], ['sunquan', '유 황숙, 약속대로 합비를 넘어 왔습니다. 동쪽은 맡겨 주십시오.'], ['huangzhong', '이 늙은이, 천하가 하나 되는 것을 보기 전에는 못 죽습니다!'], ['zhugeliang', '다리는 둘입니다. 한쪽을 지키며 다른 쪽을 뚫으십시오.']])],
  [S('camp', [['narr', '강가의 싸움이 끝나고, 업성의 문만이 남았다.'], ['zhaoyun', '주공, 이제 저 문 하나입니다.'], ['liubei', '오늘 밤은 모두 푹 쉬게. 내일이면 끝나네.']])]],
  [[S('night', [['narr', '마지막 밤, 세 형제는 술 한 병을 나누어 마셨다.'], ['zhangfei', '형님, 이 싸움이 끝나면 탁현에 갑시다. 복숭아밭이 아직 있을 겁니다.'], ['guanyu', '꽃 필 때에 맞춰 가면 좋겠군.'], ['liubei', '그래, 셋이서 가세. 꼭 셋이서.'], ['caocao', '들어오너라, 현덕. 기다리고 있었다.']])],
  [S('palace', [['narr', '조조는 칼을 내려놓고 빈 궁궐을 둘러보았다.'], ['caocao', '젊어서는 한나라의 장군으로 묘비에 이름을 남기고 싶었지. 어디서부터 길이 갈렸을까.'], ['liubei', '…맹덕, 술 한잔하겠는가. 매실이 익을 때가 되었네.'], ['caocao', '하하… 그대는 끝까지 그대로구나.'], ['narr', '조조는 모든 자리를 내려놓고 물러났다. 삼십 년의 싸움이 끝났다.']])]],
];
export const WEI_END = [
  S('palace', [['narr', '한나라는 다시 하나가 되었다. 천자는 유비를 승상으로 삼아 나라를 맡겼다.'], ['zhugeliang', '융중에서 드린 말씀이 꿈이 아니었습니다. 주공, 이제 저는 밭을 갈러 돌아가도 되겠습니까?'], ['liubei', '선생, 농사는 제가 지을 테니 나라를 맡아 주십시오.'], ['pangtong', '와룡과 봉추를 다 얻고도 천하를 못 얻었다면, 그것이 더 이상한 일이었을 것입니다.', 'tong'], ['narr', '제갈량은 낙봉파에 술을 올렸다. 봉추가 그린 길을 따라 여기까지 왔다고, 바람에게 말하였다.', '!tong'],
    ['zhaoyun', '저는 군사들과 함께 밭을 일구겠습니다. 창은 헛간에 걸어 두지요.'], ['machao', '서량으로 돌아가겠습니다. 부르시면 언제든 달려오겠습니다.'], ['sunquan', '강동과 중원이 다시 배로 이어졌습니다. 좋은 이웃이 됩시다.']]),
  S('village', [['narr', '이듬해 봄, 탁현의 복숭아밭에 꽃이 만발하였다.'], ['zhangfei', '으하하! 그대로다! 술도 고기도 그대로다!'], ['guanyu', '난 날은 달라도 한마음으로 살자 하였지. 그 맹세를 지켰군.'], ['liubei', '한날한시에 죽자고도 하였네. 허나 아우들, 오래오래 살아 주게.'], ['narr', '세 사람의 웃음소리가 꽃잎 사이로 흩어졌다.'], ['narr', '「도원의 깃발」 — 한나라의 봄. 이야기는 여기서 막을 내린다.']]),
];

// 마을(33장~40장 위나라 정벌) — 모양은 towns.js와 같음. mk로 줄여 씀
const VOL = [{ key: 'vol_inf', price: 300 }, { key: 'vol_arc', price: 400 }, { key: 'vol_cav', price: 500 }, { key: 'vol_car', price: 600 }, { key: 'vol_sor', price: 600 }];
const SHOP = ['herb', 'herb2', 'bean', 'sword4', 'spear4', 'bow4', 'armor5', 'seal', 'tally', 'book'];
const mk = (n, name, bg, peddler, qs, folk, gift) => ({ name, bg, shop: SHOP.slice(), peddler, recruit: VOL.map((r) => ({ ...r })),
  quests: qs.map((q, i) => ({ id: `qw${n}${'ab'[i]}`, ...q })), folk: { lines: folk, gift } });
const kill = (n, title, gold, items = { herb2: 2 }) => ({ title, kind: 'kill', key: 'any', n, text: `적 ${n}명 물리치기`, reward: { gold, items } });
const killC = (cls, nm, n, title, gold) => ({ title, kind: 'kill', cls, n, text: `적 ${nm} ${n}명 물리치기`, reward: { gold, items: { bean: 2 } } });
const useQ = (key, nm, title, gold) => ({ title, kind: 'use', key, text: `${nm} 출전시켜 이기기`, reward: { gold, items: { herb2: 2 } } });
const noDown = (title) => ({ title, kind: 'noDown', text: '아무도 물러나지 않고 이기기', reward: { gold: 1500, items: { book: 1 } } });
export const WEI_TOWNS = [
  mk(1, '강릉', 'castle', ['horse', 'jade'], [useQ('guanyu', '관우를', '돌아온 관 장군', 1000), killC('arc', '궁병', 2, '강가의 화살을 막아라', 900)], [['villager', '관우 장군님이 살아 계시다니, 온 성이 울었습니다.'], ['soldier', '양양 앞 다리는 둘입니다. 동쪽 다리가 허술합니다.']], { herb2: 2 }),
  mk(2, '양양', 'castle', ['armor5'], [killC('cav', '기병', 3, '하후돈의 기병', 1000), noDown('모두 무사히')], [['simahui', '와룡이 하늘로 올랐구나. 늙은이가 오래 산 보람이 있네.'], ['simahui', '하후돈은 숲을 두려워하네. 길 위에서 싸우려 들 걸세.']], { bean: 2 }),
  mk(3, '신야', 'village', ['book', 'horse'], [kill(6, '성벽의 적을 줄여라', 1000), useQ('zhaoyun', '조운을', '밤눈이 밝은 장수', 900)], [['villager', '완성은 성벽이 두 겹이랍니다. 가운데 문이 가장 가깝지요.'], ['villager', '맹달이라는 장수는 밤마다 서쪽을 보며 한숨을 쉰대요.']], { herb2: 2 }),
  mk(4, '무관 진영', 'camp', ['jade'], [useQ('machao', '마초를', '서량으로 가는 길', 1100), kill(7, '관중을 되찾자', 1100)], [['soldier', '장안 성문 앞에 강유라는 젊은 장수가 있습니다.'], ['soldier', '승상께서 직접 말을 걸어 보시겠답니다. 제갈량 님을 꼭 모시고 가십시오.']], { herb2: 2 }),
  mk(5, '장안', 'castle', ['armor5', 'book'], [killC('inf', '보병', 3, '성문 지기', 1100), noDown('도읍을 다치지 않게')], [['villager', '낙양 성은 가운데가 벽으로 나뉘어 있습니다. 안쪽에 문이 하나 있지요.'], ['villager', '사마의는 불리하면 숨는답니다. 서두르지 마세요.']], { herb2: 3 }),
  mk(6, '낙양', 'castle', ['horse', 'jade'], [useQ('guanyu', '관우를', '옛 벗에게', 1200), kill(8, '궁궐로 가는 길', 1200)], [['villager', '장료 장군은 하비에서 관우 장군님을 살려 준 분이라지요.'], ['villager', '말이 통할지도 모릅니다.']], { bean: 3 }),
  mk(7, '허창', 'castle', ['book'], [kill(9, '마지막 강', 1300), killC('cav', '기병', 2, '강가의 기병', 1200)], [['soldier', '업성 앞에 남은 위군이 모두 모였습니다.'], ['soldier', '강동의 군사가 나흘째 되는 날 닿는다고 합니다. 그때까지 버티십시오.']], { herb2: 3 }),
  mk(8, '업성 앞 진영', 'camp', ['armor5', 'jade'], [useQ('zhangfei', '장비를', '셋이서 함께', 1500), kill(8, '삼십 년의 끝', 1500)], [['soldier', '내일이면 집에 갈 수 있을까요…'], ['soldier', '조조는 궁궐 한가운데서 움직이지 않습니다. 옆문이 둘 있습니다.']], { herb2: 4 }),
];
const OLD = { key: 'oldman', name: '노인', face: 'villager' }, WOMAN = { key: 'woman', name: '아낙', face: 'villager' }, YOUTH = { key: 'youth', name: '젊은이', face: 'villager' }, SOL = { key: 'inf', name: '병사', face: 'soldier' };
const tk = (a, b, c, d, guard, officers) => ({ people: [{ ...OLD, lines: [a], wander: true }, { ...WOMAN, lines: [b] }, { ...YOUTH, lines: [c], wander: true }], patrons: [{ ...SOL, lines: [d] }], guard: [guard], officers });
export const WEI_TALK = [
  tk('형주에 다시 유 황숙의 깃발이 섰구먼.', '강동 사람들과 싸우지 않게 되어 다행이에요.', '저도 의병이 되고 싶습니다!', '양양의 조인은 버티는 데 이골이 난 장수입니다.', '의뢰를 마치면 관청에서 상을 내립니다.', { guanyu: ['몸은 다 나았습니다, 형님. 앞장서게 해 주십시오.'], zhangfei: ['작은형님 곁은 제가 지킵니다! 걱정 마십시오!'], guanxing: ['아버님과 나란히 싸우는 날이 올 줄은 몰랐습니다.'] }),
  tk('방덕공께서 살아 계셨으면 기뻐하셨을 텐데.', '수경 선생님이 마을에 나오셨대요.', '융중의 초가가 아직 그대로 있어요.', '하후돈은 박망파 이야기만 나오면 화를 낸답니다.', '신야까지는 하루 길입니다.', { zhugeliang: ['융중을 지나왔습니다. 심어 둔 뽕나무가 많이 자랐더군요.'], huangzhong: ['하후돈이라면 제가 상대하겠습니다. 정군산의 인연이 있지요.'] }),
  tk('나리, 신야를 잊지 않으셨군요.', '강을 건널 때 업혀 갔던 아이가 이 아이예요.', '저도 그때 강을 건넜습니다. 이제는 창을 들 수 있어요!', '서황의 도끼는 천천히 움직이는데 피할 수가 없답니다.', '완성은 밤에 치는 것이 좋다고 합니다.', { zhaoyun: ['신야의 우물물 맛이 그대로입니다, 주공.'], fazheng: ['맹달에게는 제가 편지를 보내 두었습니다. 주공께서 직접 말씀해 보십시오.'] }),
  tk('이 관문은 고조 황제가 지나신 길이라오.', '서량 말이 잔뜩 지나갔어요. 땅이 울리더군요.', '마초 장군을 봤어요! 정말 투구가 비단처럼 빛나요!', '장합은 땅을 잘 읽는 장수입니다. 조심하십시오.', '장안에는 서쪽 문도 있습니다.', { machao: ['장안… 이 이름을 하루도 잊은 적이 없습니다.'], zhugeliang: ['천수 사람 강유를 만나 보고 싶군요. 저를 꼭 데려가 주십시오.'] }),
  tk('한나라 황제의 능에 다시 향이 피었소.', '성문이 부서지지 않아 다행이에요.', '낙양에 가면 정말 궁궐이 있나요?', '왕쌍이라는 장수는 쇠구슬을 던진답니다.', '낙양은 군사 둘로 나누어 쳐야 합니다.', { weiyan: ['서문이든 동문이든 맡겨만 주십시오!'], jiangwei: ['승상께 배운 진법을 써 보고 싶습니다.'] }),
  tk('동탁이 불을 지르던 날을 아직도 기억하오.', '궁궐 연못에 다시 물고기를 풀었대요.', '허창에는 천자께서 계신대요!', '허저는 별명이 「호치」랍니다. 힘으로는 당할 자가 없지요.', '천자를 구할 날이 머지않았습니다.', { guanyu: ['문원과는 싸우고 싶지 않습니다. 제가 먼저 다가가 말해 보겠습니다.'], zhangfei: ['호뢰관이 바로 저 앞입니다. 여포 놈, 하늘에서 보고 있겠지요!'] }),
  tk('천자께서 백성 앞에 나오셨다네. 스무 해 만일세.', '이제 세금이 줄어들까요?', '조조가 무섭긴 해도 똑똑하긴 했대요.', '업성 앞 강에는 다리가 둘 있습니다.', '강동의 군사도 업으로 오고 있답니다.', { liubei: ['천자를 뵈었네. 이제 하나 남았군.'], zhaoyun: ['끝이 보일수록 조심해야 합니다, 주공.'] }),
  tk('늙어서 천하가 하나 되는 걸 보게 될 줄이야.', '싸움이 끝나면 아들이 돌아올 거예요.', '내일이 마지막 싸움이래요!', '조조 곁은 하후돈과 서황이 지킨다고 합니다.', '승리를 빕니다.', { zhangfei: ['형님, 끝나면 탁현입니다. 잊지 마십시오!'], guanyu: ['처음 칼을 들던 날처럼 마음이 고요합니다.'], zhugeliang: ['조조는 정면만 볼 것입니다. 옆문을 함께 치십시오.'] }),
];
