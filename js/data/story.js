// 이야기 대사 — 『삼국지연의』 줄거리를 바탕으로 새로 씀(게임 대사를 옮기지 않음)
export const STORY = {
  // 도원결의 · 의병 모집 · 탁현 출진
  intro: [
    { bg: 'village', lines: [
      { who: 'narr', text: '한나라 말기, 천하는 어지러웠다.' },
      { who: 'narr', text: '누런 두건을 두른 황건적이 들불처럼 일어나 천하를 휩쓸었다.' },
      { who: 'narr', text: '탁현의 작은 마을에 돗자리를 짜며 살아가는 한 사내가 있었다.' },
      { who: 'liubei', text: '나라가 이 꼴인데, 나는 손 놓고 있을 뿐이구나…' },
      { who: 'zhangfei', text: '여보게! 사내대장부가 어찌 한숨만 쉬고 있는가!' },
      { who: 'liubei', text: '뉘십니까? 목소리가 천둥 같습니다.' },
      { who: 'zhangfei', text: '나는 장비라 하네! 고기 팔고 술 파는 장비일세! 하하하!' },
      { who: 'guanyu', text: '나는 관우라 합니다. 의병에 들고자 길을 가던 참입니다.' },
      { who: 'liubei', text: '나는 유비라 합니다. 백성을 지키고 싶은 마음뿐입니다.' },
    ] },
    { bg: 'village', lines: [
      { who: 'narr', text: '세 사람은 장비의 복숭아밭에 모였다. 꽃이 만발하였다.' },
      { who: 'zhangfei', text: '오늘부터 우리 셋은 형제일세! 어떤가!' },
      { who: 'guanyu', text: '난 날은 달라도, 한마음으로 살기를 맹세하네.' },
      { who: 'liubei', text: '힘을 합쳐 도탄에 빠진 백성을 구하세.' },
      { who: 'narr', text: '나이에 따라 유비가 맏형, 관우가 둘째, 장비가 막내가 되었다.' },
      { who: 'zhangfei', text: '형님들! 마을 사람들을 모아 의병을 일으키시지요!' },
    ] },
    { bg: 'field', lines: [
      { who: 'villager', text: '유비 나리를 따르겠습니다! 마을을 지켜 주십시오!' },
      { who: 'liubei', text: '고맙네. 모두 몸을 아끼며 싸우세.' },
      { who: 'narr', text: '삼백여 의병이 탁현을 향해 길을 나섰다.' },
    ] },
  ],

  pre: [
    // 0. 탁현 황건적
    [
      { bg: 'field', lines: [
        { who: 'soldier', text: '큰일났습니다! 황건적이 대흥산 아래까지 몰려왔습니다!' },
        { who: 'soldier', text: '적의 두목은 정원지와 등무라 하옵니다!' },
        { who: 'liubei', text: '기어이 왔구나. 마을로 들이게 둘 수는 없다.' },
        { who: 'zhangfei', text: '하하! 기다리던 바입니다! 제 창이 근질근질합니다!' },
        { who: 'guanyu', text: '아우, 서두르지 말게. 적의 수가 많네.' },
        { who: 'zhangfei', text: '많을수록 신나는 법입니다, 작은형님!' },
        { who: 'liubei', text: '우리는 첫 싸움에 나선 군사다. 서로 곁을 지키세.' },
        { who: 'guanyu', text: '형님 말씀대로, 한 놈씩 차근차근 베어 나가겠습니다.' },
        { who: 'liubei', text: '황건적을 모두 물리쳐야 마을이 편안해질 것일세.' },
        { who: 'zhangfei', text: '좋습니다! 이놈들, 한 놈도 남김없이 쓸어 버리겠다!' },
      ] },
    ],
    // 1. 청주 구원
    [
      { bg: 'camp', lines: [
        { who: 'soldier', text: '청주에서 급보입니다! 성이 포위되었다 하옵니다!' },
        { who: 'liubei', text: '청주 백성이 위태롭구나. 곧장 가세.' },
        { who: 'jianyong', text: '현덕! 이게 얼마 만인가! 나 간옹일세!' },
        { who: 'liubei', text: '간옹! 어릴 적 탁현에서 함께 뛰놀던 그 간옹이로군!' },
        { who: 'jianyong', text: '자네가 의병을 이끈다기에 한달음에 달려왔네.' },
        { who: 'zhangfei', text: '형님의 벗이시라니 반갑습니다! 헌데 싸움은 좀 하십니까?' },
        { who: 'jianyong', text: '창은 서툴러도 말재주와 꾀는 자신 있다네, 허허.' },
        { who: 'guanyu', text: '지혜로운 분이 곁에 계시니 든든합니다.' },
        { who: 'jianyong', text: '황건적은 두령만 꺾으면 금세 흩어질 걸세.' },
        { who: 'liubei', text: '좋다. 황건 두령을 노려 청주를 구하세!' },
      ] },
    ],
    // 2. 사수관
    [
      { bg: 'camp', lines: [
        { who: 'narr', text: '이때 역적 동탁이 황제를 손아귀에 쥐고 권세를 휘둘렀다.' },
        { who: 'narr', text: '각지의 제후들이 동탁을 치고자 연합군을 일으켰다.' },
        { who: 'gongsun', text: '현덕, 잘 왔네. 나와 함께 연합군에 드세.' },
        { who: 'liubei', text: '공손찬 공, 기꺼이 힘을 보태겠습니다.' },
        { who: 'soldier', text: '아뢰옵니다! 사수관의 화웅에게 또 장수가 당하였습니다!' },
        { who: 'gongsun', text: '벌써 몇 명째인가… 화웅이 그토록 강하단 말인가.' },
        { who: 'huaxiong', text: '연합군이라더니 겁쟁이뿐이로구나! 또 누가 나오겠느냐!' },
        { who: 'guanyu', text: '형님, 제가 나가 화웅의 목을 베어 오겠습니다.' },
        { who: 'zhangfei', text: '작은형님 혼자 다 하시면 섭섭합니다! 저도 가겠습니다!' },
        { who: 'liubei', text: '좋다, 다 함께 가세. 화웅만 꺾으면 길이 열리네.' },
        { who: 'guanyu', text: '데워 둔 술이 식기 전에 돌아오겠습니다.' },
      ] },
    ],
    // 3. 호뢰관
    [
      { bg: 'pass', lines: [
        { who: 'soldier', text: '호뢰관에서 여포가 나왔습니다! 당할 자가 없습니다!' },
        { who: 'gongsun', text: '여포는 천하제일의 장수일세. 조심하게.' },
        { who: 'lubu', text: '하하하! 목숨이 아깝지 않은 자는 얼마든지 나와라!' },
        { who: 'zhangfei', text: '저놈이 여포입니까? 제가 저놈의 콧대를 꺾어 놓겠습니다!' },
        { who: 'guanyu', text: '익덕, 혼자서는 버겁네. 내가 곁에서 돕겠네.' },
        { who: 'liubei', text: '여포는 너무 강하다. 이기려 말고 버티세.' },
        { who: 'liubei', text: '여덟 차례만 버티면 연합군이 몰려와 도울 것일세.' },
        { who: 'guanyu', text: '형님은 저희 뒤에 계십시오. 앞은 저희가 막겠습니다.' },
        { who: 'zhangfei', text: '옳습니다! 큰형님이 다치시면 우리 셋은 끝장입니다!' },
        { who: 'liubei', text: '알겠네. 셋이 힘을 합치면 여포라도 두렵지 않다.' },
      ] },
    ],
    // 4. 북해 구원
    [
      { bg: 'camp', lines: [
        { who: 'narr', text: '평원에서 백성을 돌보던 유비에게 한 장수가 달려왔다.' },
        { who: 'taishici', text: '저는 태사자라 합니다. 포위를 뚫고 간신히 왔습니다.' },
        { who: 'taishici', text: '북해의 공융 공께서 황건 잔당 관해에게 갇혀 계십니다.' },
        { who: 'liubei', text: '공융 공께서 나를 찾으셨다니, 크나큰 영광일세.' },
        { who: 'zhangfei', text: '홀로 포위를 뚫다니, 배짱 한번 대단하네!' },
        { who: 'taishici', text: '어머님께서 공융 공의 은혜를 갚으라 하셨습니다.' },
        { who: 'guanyu', text: '효심 깊은 장수로군. 함께 싸우세.' },
        { who: 'kongrong', text: '현덕 공, 와 주셨으니 백성들이 살았습니다.' },
        { who: 'guanhai', text: '누가 오든 소용없다! 북해는 내 것이다!' },
        { who: 'liubei', text: '관해만 물리치면 북해에 다시 평화가 올 것이다.' },
      ] },
    ],
    // 5. 서주 구원
    [
      { bg: 'camp', lines: [
        { who: 'soldier', text: '서주에서 구원을 청해 왔습니다! 조조가 쳐들어왔습니다!' },
        { who: 'taoqian', text: '유비 공, 이 늙은이와 서주 백성을 구해 주십시오.' },
        { who: 'liubei', text: '도겸 공, 염려 마십시오. 힘닿는 데까지 돕겠습니다.' },
        { who: 'gongsun', text: '현덕, 군사가 모자라겠지. 내 장수 하나를 빌려주겠네.' },
        { who: 'zhaoyun', text: '상산의 조자룡입니다. 유비 공과 함께 싸우겠습니다.' },
        { who: 'liubei', text: '자룡, 그대를 다시 만나니 참으로 기쁘네.' },
        { who: 'zhangfei', text: '자룡이 왔으니 백 명이 온 거나 다름없습니다!' },
        { who: 'caocao', text: '유비 따위가 서주를 돕겠다고? 감히 나를 막겠느냐.' },
        { who: 'guanyu', text: '형님, 조조군은 수가 많습니다. 정면으로 맞서기는 어렵습니다.' },
        { who: 'liubei', text: '여덟 차례만 버티세. 조조도 오래 머물 수는 없네.' },
      ] },
    ],
    // 6. 소패
    [
      { bg: 'castle', lines: [
        { who: 'narr', text: '도겸은 세상을 떠나며 서주를 유비에게 맡겼다.' },
        { who: 'narr', text: '그러나 여포가 서주를 빼앗았고, 유비는 소패로 물러났다.' },
        { who: 'mizhu', text: '주공, 서주 사람 미축이 끝까지 모시겠습니다.' },
        { who: 'sunqian', text: '손건도 함께하겠습니다. 무슨 일이든 맡겨 주십시오.' },
        { who: 'liubei', text: '그대들이 곁에 있으니 마음이 한결 든든하네.' },
        { who: 'soldier', text: '큰일났습니다! 원술의 장수 기령이 대군을 몰고 옵니다!' },
        { who: 'jiling', text: '소패 같은 작은 성은 단숨에 짓밟아 주마!' },
        { who: 'zhangfei', text: '뭐라? 작은 성이라 얕보느냐! 이놈, 혼쭐을 내 주마!' },
        { who: 'sunqian', text: '여포에게 도움을 청해 두었습니다. 조금만 버티십시오.' },
        { who: 'liubei', text: '좋네. 여덟 차례만 성을 지켜 내세.' },
      ] },
    ],
    // 7. 하비
    [
      { bg: 'castle', lines: [
        { who: 'narr', text: '여포에게 다시 쫓겨난 유비는 조조와 손을 잡았다.' },
        { who: 'caocao', text: '현덕, 함께 하비성을 에워싸세. 여포를 끝낼 때일세.' },
        { who: 'liubei', text: '알겠습니다. 백성이 더는 고통받지 않게 해야 합니다.' },
        { who: 'xiahoudun', text: '하후돈이 앞장서겠습니다. 성문을 단단히 틀어막겠습니다.' },
        { who: 'chengyz', text: '하비는 물길에 둘러싸였으니 오래 버티지 못할 것입니다.' },
        { who: 'chengong', text: '장군, 성에만 틀어박혀서는 아니 됩니다. 나가 싸우십시오.' },
        { who: 'lubu', text: '흥, 걱정 마라. 이 여포가 있는 한 아무도 못 들어온다.' },
        { who: 'gaoshun', text: '제 군사들이 성문 앞을 굳게 지키겠습니다.' },
        { who: 'guanyu', text: '형님, 진궁과 고순도 만만한 자들이 아닙니다.' },
        { who: 'zhangfei', text: '이번에는 놓치지 않겠습니다! 여포 놈을 꼭 사로잡겠습니다!' },
        { who: 'liubei', text: '여포를 꺾으면 이 싸움은 끝난다. 모두 힘을 내세!' },
      ] },
    ],
    // 8. 서주 거병
    [
      { bg: 'palace', lines: [
        { who: 'narr', text: '유비는 조조를 따라 도읍에 머물렀으나, 마음은 편치 않았다.' },
        { who: 'liubei', text: '조조 곁에 오래 있으면 내 뜻을 펼 수 없겠구나.' },
        { who: 'guanyu', text: '형님, 원술을 막으러 간다 하시고 서주로 떠나십시오.' },
        { who: 'narr', text: '유비는 군사를 이끌고 나가 서주를 되찾았다.' },
        { who: 'caocao', text: '유비가 나를 등졌다고? 유대, 왕충! 당장 잡아 오너라!' },
      ] },
      { bg: 'field', lines: [
        { who: 'liudai', text: '유비는 들어라! 승상께 돌아가 용서를 빌어라!' },
        { who: 'wangzhong', text: '순순히 따르면 아무도 다치지 않을 것이다!' },
        { who: 'zhangfei', text: '흥, 둘이서 온 걸 보니 겁은 났나 보구나!' },
        { who: 'guanyu', text: '형님, 둘 다 사로잡아 오겠습니다.' },
        { who: 'liubei', text: '유대와 왕충, 두 장수를 모두 물리치세!' },
      ] },
    ],
    // 9. 서주 함락
    [
      { bg: 'night', lines: [
        { who: 'soldier', text: '큰일났습니다! 조조가 몸소 대군을 이끌고 왔습니다!' },
        { who: 'caocao', text: '이번엔 내가 직접 왔다, 현덕. 어디로 달아나겠느냐.' },
        { who: 'zhangfei', text: '형님, 밤에 몰래 적진을 들이치면 어떻겠습니까?' },
        { who: 'liubei', text: '좋다. 헌데 조조가 눈치챈 듯하구나…' },
        { who: 'soldier', text: '사방이 조조군입니다! 우리 군이 흩어지고 있습니다!' },
        { who: 'guanyu', text: '형님! 저는 하비에서 형수님들을 지키겠습니다!' },
        { who: 'liubei', text: '운장, 부탁하네! 익덕은 어디 있느냐!' },
        { who: 'jianyong', text: '현덕, 지금은 살고 봐야 하네. 어서 피하게!' },
        { who: 'sunqian', text: '왼쪽 위 깃발 쪽으로 빠지시면 길이 있습니다!' },
        { who: 'liubei', text: '알겠네. 반드시 살아서 아우들을 다시 만나리라!' },
      ] },
    ],
  ],

  post: [
    // 0
    [
      { bg: 'field', lines: [
        { who: 'narr', text: '정원지와 등무의 무리는 모두 달아났다.' },
        { who: 'villager', text: '고맙습니다! 이제 마음 놓고 밭을 갈 수 있습니다!' },
        { who: 'zhangfei', text: '하하! 첫 싸움치고 아주 시원하였습니다!' },
        { who: 'liubei', text: '모두 무사하니 다행일세. 이제 시작일 뿐이네.' },
      ] },
    ],
    // 1
    [
      { bg: 'castle', lines: [
        { who: 'narr', text: '두령이 꺾이자 황건적은 뿔뿔이 흩어졌다.' },
        { who: 'villager', text: '청주가 살았습니다! 유비 나리 만세!' },
        { who: 'jianyong', text: '거 보게, 내 말이 맞지 않았는가? 허허.' },
        { who: 'liubei', text: '간옹, 앞으로도 곁에서 도와주게.' },
      ] },
    ],
    // 2
    [
      { bg: 'camp', lines: [
        { who: 'narr', text: '화웅은 관우에게 꺾이고, 사수관의 길이 열렸다.' },
        { who: 'guanyu', text: '형님, 돌아왔습니다. 술이 아직 따뜻합니다.' },
        { who: 'gongsun', text: '세상에, 눈 깜짝할 사이였네! 실로 놀라운 장수로다!' },
        { who: 'zhangfei', text: '역시 작은형님이십니다! 다음은 제 차례입니다!' },
      ] },
    ],
    // 3
    [
      { bg: 'pass', lines: [
        { who: 'lubu', text: '흥, 셋이서 덤비다니… 오늘은 이만 물러나 주마!' },
        { who: 'narr', text: '여포는 호뢰관 안으로 물러갔다. 세 형제가 해낸 것이었다.' },
        { who: 'zhangfei', text: '헉헉… 저놈, 세기는 정말 셉니다.' },
        { who: 'liubei', text: '다친 데는 없느냐? 아우들이 자랑스럽네.' },
      ] },
    ],
    // 4
    [
      { bg: 'castle', lines: [
        { who: 'narr', text: '관해의 무리가 물러가고, 북해의 포위가 풀렸다.' },
        { who: 'kongrong', text: '현덕 공의 이름을 길이 기억하겠습니다.' },
        { who: 'taishici', text: '은혜를 갚았으니 이제 어머님께 돌아가겠습니다.' },
        { who: 'liubei', text: '태사자, 그대 같은 장수를 언젠가 다시 만나고 싶네.' },
      ] },
    ],
    // 5
    [
      { bg: 'camp', lines: [
        { who: 'soldier', text: '조조군이 물러갑니다! 여포가 조조의 연주를 쳤다 하옵니다!' },
        { who: 'caocao', text: '근거지가 위태로우니 어쩔 수 없군. 서주는 훗날 보자.' },
        { who: 'taoqian', text: '유비 공 덕분에 서주가 무사합니다. 고맙습니다.' },
        { who: 'zhaoyun', text: '유비 공, 언젠가 꼭 다시 모시고 싶습니다.' },
        { who: 'liubei', text: '자룡, 그날을 기다리겠네. 부디 몸조심하게.' },
      ] },
    ],
    // 6
    [
      { bg: 'camp', lines: [
        { who: 'lubu', text: '둘 다 멈춰라! 저 군문 끝에 세운 내 창을 보아라.' },
        { who: 'lubu', text: '화살 한 대로 창끝 작은 날을 맞히면 싸움을 거둬라!' },
        { who: 'narr', text: '여포가 쏜 화살은 멀리 선 창끝에 정확히 꽂혔다.' },
        { who: 'jiling', text: '세, 세상에… 약속은 약속이니 물러가겠다.' },
        { who: 'zhangfei', text: '활 솜씨 하나는 인정해야겠구먼…' },
        { who: 'liubei', text: '덕분에 피 한 방울 흘리지 않고 끝났구나.' },
      ] },
    ],
    // 7
    [
      { bg: 'castle', lines: [
        { who: 'narr', text: '하비성의 문이 열리고, 여포는 사로잡혔다.' },
        { who: 'chengong', text: '내 계책을 따랐다면 결과가 달랐을 것을…' },
        { who: 'narr', text: '천하무적 여포의 시대는 그렇게 막을 내렸다.' },
        { who: 'liubei', text: '아무리 강해도 믿음을 저버리면 홀로 남는 법이구나.' },
      ] },
    ],
    // 8
    [
      { bg: 'field', lines: [
        { who: 'narr', text: '관우와 장비가 유대와 왕충을 사로잡아 왔다.' },
        { who: 'zhangfei', text: '형님, 이 둘을 어찌하시겠습니까? 따끔하게 혼쭐을 내 주겠습니다!' },
        { who: 'liubei', text: '아니다. 두 장수는 명을 따랐을 뿐이네. 풀어 드리게.' },
        { who: 'liudai', text: '이토록 너그러우실 줄이야… 이 은혜는 잊지 않겠습니다.' },
        { who: 'wangzhong', text: '승상께 돌아가 유비 공의 뜻을 잘 전하겠습니다.' },
      ] },
    ],
    // 9
    [
      { bg: 'palace', lines: [
        { who: 'narr', text: '유비는 가까스로 몸을 빼어 북쪽의 원소에게 의탁하였다.' },
        { who: 'liubei', text: '원소 공, 잠시 몸을 의탁하러 왔습니다.' },
        { who: 'narr', text: '관우는 하비에 남아 형수들을 끝까지 지켰다.' },
        { who: 'guanyu', text: '형님, 어디에 계시든 반드시 찾아가겠습니다.' },
      ] },
    ],
  ],

  end: [
    { bg: 'night', lines: [
      { who: 'narr', text: '원소의 성에서 맞은 밤, 유비는 잠을 이루지 못하였다.' },
      { who: 'liubei', text: '운장은 형수님들을 지키느라 하비에 남았지…' },
      { who: 'liubei', text: '익덕은 어디로 갔을까. 끼니는 거르지 않는지.' },
      { who: 'jianyong', text: '현덕, 그 장비가 어디서 굶을 사람인가. 걱정 말게.' },
      { who: 'liubei', text: '하하, 그렇겠지. 어디선가 큰소리치고 있을 걸세.' },
      { who: 'sunqian', text: '두 장군 모두 주공을 찾아 반드시 돌아올 것입니다.' },
      { who: 'liubei', text: '복숭아꽃 아래서 한 맹세를 잊지 않았네.' },
      { who: 'liubei', text: '우리 셋은 반드시 다시 만난다. 기필코 그리될 것이다.' },
      { who: 'narr', text: '흩어진 세 형제는 과연 다시 만날 수 있을 것인가.' },
      { who: 'narr', text: '유비의 이야기는 2부에서 이어진다.' },
    ] },
  ],
};
