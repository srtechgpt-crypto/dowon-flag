// 도원의 깃발 — 오프라인 저장. 배포마다 CACHE 이름(=js/ui.js VERSION)을 꼭 올린다.
// 새 버전은 받아 두고 첫 화면일 때만 새로고침(전투 중엔 안 바뀜). 지우는 캐시는 이 앱 경로의 srsg- 것만.
const PREFIX = 'srsg-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '1.0.2';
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
  'img/f_wangzhong.png', 'img/f_xiahoudun.png', 'img/f_zhangfei.png', 'img/f_zhaoyun.png', 'img/u_arc.png',
  'img/u_arc2.png', 'img/u_caocao.png', 'img/u_cav.png', 'img/u_cav2.png', 'img/u_chengong.png',
  'img/u_gaoshun.png', 'img/u_gongsun.png', 'img/u_guanhai.png', 'img/u_guanyu.png', 'img/u_huaxiong.png',
  'img/u_inf.png', 'img/u_inf2.png', 'img/u_jianyong.png', 'img/u_jiling.png', 'img/u_liubei.png',
  'img/u_liudai.png', 'img/u_lord2.png', 'img/u_lubu.png', 'img/u_mizhu.png', 'img/u_rebel.png',
  'img/u_rebelA.png', 'img/u_rebelboss.png', 'img/u_str.png', 'img/u_sunqian.png', 'img/u_taishici.png',
  'img/u_wangzhong.png', 'img/u_xiahoudun.png', 'img/u_zhangfei.png', 'img/u_zhaoyun.png',
];
// 앱 파일은 하나라도 못 받으면 설치 실패(옛 버전 유지). 그림은 못 받아도 설치(그 그림만 글자로 대신)
self.addEventListener('install', (e) => {
  const core = FILES.filter((f) => !f.startsWith('img/'));
  const art = FILES.filter((f) => f.startsWith('img/'));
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
