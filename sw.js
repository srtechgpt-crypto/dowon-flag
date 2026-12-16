// 도원의 깃발 — 오프라인 저장. 배포마다 CACHE 이름(=js/ui.js VERSION)을 꼭 올린다.
// 새 버전은 받아 두고 첫 화면일 때만 새로고침(전투 중엔 안 바뀜). 지우는 캐시는 이 앱 경로의 srsg- 것만.
const PREFIX = 'srsg-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '1.0.3';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/ui.js', 'js/core.js', 'js/rules.js', 'js/ai.js',
  'js/battle.js', 'js/view.js', 'js/audio.js', 'js/data/units.js',
  'js/data/items.js', 'js/data/battles.js', 'js/data/story.js',
  'img/bg_camp.jpg', 'img/bg_castle.jpg', 'img/bg_field.jpg', 'img/bg_night.jpg', 'img/bg_palace.jpg',
  'img/bg_pass.jpg', 'img/bg_title.jpg', 'img/bg_village.jpg', 'img/f_caocao.png', 'img/f_chengong.png',
  'img/f_chengyz.png', 'img/f_dengmao.png', 'img/f_gaoshun.png', 'img/f_gongsun.png', 'img/f_guanhai.png',
  'img/f_guanyu.png', 'img/f_huaxiong.png', 'img/f_jianyong.png', 'img/f_jiling.png', 'img/f_kongrong.png',
  'img/f_liubei.png', 'img/f_liudai.png', 'img/f_lubu.png', 'img/f_mizhu.png', 'img/f_rebelboss.png',
  'img/f_soldier.png', 'img/f_sunqian.png', 'img/f_taishici.png', 'img/f_taoqian.png', 'img/f_villager.png',
  'img/f_wangzhong.png', 'img/f_xiahoudun.png', 'img/f_zhangfei.png', 'img/f_zhaoyun.png',
  // 전투 도트 그림(앱 파일과 같이 꼭 받아야 설치됨)
  'img/p_arc.png', 'img/p_arc2.png', 'img/p_caocao.png', 'img/p_cav.png', 'img/p_cav2.png',
  'img/p_chengong.png', 'img/p_gaoshun.png', 'img/p_gongsun.png', 'img/p_guanhai.png', 'img/p_guanyu.png',
  'img/p_huaxiong.png', 'img/p_inf.png', 'img/p_inf2.png', 'img/p_jianyong.png', 'img/p_jiling.png',
  'img/p_liubei.png', 'img/p_liudai.png', 'img/p_lord2.png', 'img/p_lubu.png', 'img/p_mizhu.png',
  'img/p_rebel.png', 'img/p_rebelA.png', 'img/p_rebelboss.png', 'img/p_str.png', 'img/p_sunqian.png',
  'img/p_taishici.png', 'img/p_wangzhong.png', 'img/p_xiahoudun.png', 'img/p_zhangfei.png', 'img/p_zhaoyun.png',
  'img/t_bridge.png', 'img/t_dirt.png', 'img/t_forest1.png', 'img/t_forest2.png', 'img/t_gate.png',
  'img/t_grass.png', 'img/t_mount1.png', 'img/t_mount2.png',
  'img/t_stone.png', 'img/t_village1.png', 'img/t_village2.png', 'img/t_wall.png', 'img/t_water.png',
];
// 앱 파일·도트 그림(p_·t_)은 하나라도 못 받으면 설치 실패(옛 버전 유지). 얼굴·배경(f_·bg_)은 못 받아도 설치(그 그림만 대신)
self.addEventListener('install', (e) => {
  const soft = (f) => f.startsWith('img/f_') || f.startsWith('img/bg_');
  const core = FILES.filter((f) => !soft(f));
  const art = FILES.filter(soft);
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(core).then(() => Promise.all(art.map((f) => c.add(f).catch(() => null))))));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
