// 도원의 깃발 — 오프라인 저장. 배포마다 CACHE 이름(=js/ui.js VERSION)을 꼭 올린다.
// 새 버전은 받아 두고 첫 화면일 때만 새로고침(전투 중엔 안 바뀜). 지우는 캐시는 이 앱 경로의 srsg- 것만.
const PREFIX = 'srsg-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '2.9.0';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/ui.js', 'js/core.js', 'js/rules.js', 'js/field.js', 'js/ai.js',
  'js/battle.js', 'js/view.js', 'js/look.js', 'js/audio.js', 'js/data/units.js',
  'js/data/items.js', 'js/data/battles.js', 'js/data/meets.js', 'js/data/story.js', 'js/data/themes.js', 'js/data/weather.js', 'js/data/story2.js', 'js/data/wei.js', 'js/data/towns.js', 'js/townwalk.js', 'js/townview.js', 'js/data/towntalk.js',
  'img/bg_camp.jpg', 'img/bg_castle.jpg', 'img/bg_field.jpg', 'img/bg_night.jpg', 'img/bg_palace.jpg',
  'img/bg_pass.jpg', 'img/bg_title.jpg', 'img/bg_village.jpg', 'img/f_caocao.png', 'img/f_chengong.png',
  'img/f_chengyz.png', 'img/f_dengmao.png', 'img/f_gaoshun.png', 'img/f_gongsun.png', 'img/f_guanhai.png',
  'img/f_guanyu.png', 'img/f_huaxiong.png', 'img/f_jianyong.png', 'img/f_jiling.png', 'img/f_kongrong.png',
  'img/f_liubei.png', 'img/f_liudai.png', 'img/f_lubu.png', 'img/f_mizhu.png', 'img/f_rebelboss.png',
  'img/f_soldier.png', 'img/f_sunqian.png', 'img/f_taishici.png', 'img/f_taoqian.png', 'img/f_villager.png',
  'img/f_wangzhong.png', 'img/f_xiahoudun.png', 'img/f_zhangfei.png', 'img/f_zhaoyun.png',
  'img/f_mifang.png', 'img/f_vol_inf.png', 'img/f_vol_arc.png', 'img/f_vol_cav.png', 'img/f_vol_car.png', 'img/f_vol_sor.png',
  // 전투 도트 그림(앱 파일과 같이 꼭 받아야 설치됨)
  'img/p_arc.png', 'img/p_arc2.png', 'img/p_caocao.png', 'img/p_cav.png', 'img/p_cav2.png',
  'img/p_chengong.png', 'img/p_gaoshun.png', 'img/p_gongsun.png', 'img/p_guanhai.png', 'img/p_guanyu.png',
  'img/p_huaxiong.png', 'img/p_inf.png', 'img/p_inf2.png', 'img/p_jianyong.png', 'img/p_jiling.png',
  'img/p_liubei.png', 'img/p_liudai.png', 'img/p_lord2.png', 'img/p_lubu.png', 'img/p_mizhu.png',
  'img/p_rebel.png', 'img/p_rebelA.png', 'img/p_rebelboss.png', 'img/p_str.png', 'img/p_sunqian.png',
  'img/p_taishici.png', 'img/p_wangzhong.png', 'img/p_xiahoudun.png', 'img/p_zhangfei.png', 'img/p_zhaoyun.png',
  'img/p_mifang.png', 'img/p_villager.png', 'img/p_peddler.png', 'img/b_shop.png', 'img/b_inn.png', 'img/b_board.png', 'img/b_cart.png', 'img/b_gate.png', 'img/p_shopkeeper.png', 'img/p_innkeeper.png', 'img/p_clerk.png', 'img/p_oldman.png', 'img/p_woman.png', 'img/p_youth.png', 'img/o_counter.png', 'img/o_rack.png', 'img/o_table.png', 'img/o_jars.png', 'img/o_desk.png', 'img/o_board.png', 'img/p_vol_inf.png', 'img/p_vol_arc.png', 'img/p_vol_cav.png',
  'img/p_inf3.png', 'img/p_cav3.png', 'img/p_arc3.png', 'img/p_lord3.png', 'img/p_car.png', 'img/p_car2.png', 'img/p_car3.png', 'img/p_sor.png', 'img/p_sor2.png', 'img/p_sor3.png', 'img/p_str2.png', 'img/p_str3.png', 'img/p_vol_car.png', 'img/p_vol_sor.png',
  // 물건 그림(v1.1)
  'img/i_sword1.png', 'img/i_sword2.png', 'img/i_spear1.png', 'img/i_spear2.png', 'img/i_bow1.png', 'img/i_bow2.png', 'img/i_armor1.png', 'img/i_armor2.png', 'img/i_armor3.png', 'img/i_horse.png', 'img/i_book.png', 'img/i_charm.png', 'img/i_jade.png', 'img/i_herb.png', 'img/i_herb2.png', 'img/i_bean.png', 'img/i_seal.png', 'img/i_tally.png',
  'img/t_bridge.png', 'img/t_dirt.png', 'img/t_forest1.png', 'img/t_forest2.png', 'img/t_gate.png',
  'img/t_grass.png', 'img/t_mount1.png', 'img/t_mount2.png',
  'img/t_stone.png', 'img/t_village1.png', 'img/t_village2.png', 'img/t_wall.png', 'img/t_water.png',
  // v1.5 2부: 배 타일·새 장수 도트·얼굴·물건
  'img/t_ship.png', 'img/p_zhugeliang.png', 'img/p_huangzhong.png', 'img/p_weiyan.png', 'img/p_bianxi.png', 'img/p_caoren.png', 'img/p_zhangliao.png', 'img/p_zhaofan.png', 'img/p_hanxuan.png',
  'img/f_zhugeliang.png', 'img/f_huangzhong.png', 'img/f_weiyan.png', 'img/f_bianxi.png', 'img/f_caoren.png', 'img/f_zhangliao.png', 'img/f_zhaofan.png', 'img/f_hanxuan.png', 'img/f_zhouyu.png', 'img/f_simahui.png',
  'img/i_sword3.png', 'img/i_spear3.png', 'img/i_bow3.png', 'img/i_armor4.png',
  // v2.9 동작 그림판·이음 땅
  'img/m_liubei.png', 'img/m_caopi.png', 'img/m_lord2.png', 'img/m_guanyu.png', 'img/m_zhangfei.png', 'img/m_jianyong.png', 'img/m_zhaoyun.png', 'img/m_taishici.png',
  'img/m_sunqian.png', 'img/m_mizhu.png', 'img/m_gongsun.png', 'img/m_caocao.png', 'img/m_rebelboss.png', 'img/m_huaxiong.png', 'img/m_lubu.png', 'img/m_guanhai.png',
  'img/m_jiling.png', 'img/m_chengong.png', 'img/m_gaoshun.png', 'img/m_liudai.png', 'img/m_wangzhong.png', 'img/m_xiahoudun.png', 'img/m_rebel.png', 'img/m_rebelA.png',
  'img/m_inf.png', 'img/m_inf2.png', 'img/m_cav.png', 'img/m_cav2.png', 'img/m_arc.png', 'img/m_arc2.png', 'img/m_str.png', 'img/m_mifang.png',
  'img/m_vol_inf.png', 'img/m_vol_arc.png', 'img/m_vol_cav.png', 'img/m_inf3.png', 'img/m_cav3.png', 'img/m_arc3.png', 'img/m_lord3.png', 'img/m_car.png',
  'img/m_car2.png', 'img/m_car3.png', 'img/m_sor.png', 'img/m_sor2.png', 'img/m_sor3.png', 'img/m_str2.png', 'img/m_str3.png', 'img/m_vol_car.png',
  'img/m_vol_sor.png', 'img/m_zhugeliang.png', 'img/m_huangzhong.png', 'img/m_weiyan.png', 'img/m_bianxi.png', 'img/m_caoren.png', 'img/m_zhangliao.png', 'img/m_zhaofan.png',
  'img/m_hanxuan.png', 'img/m_pangtong.png', 'img/m_machao.png', 'img/m_fazheng.png', 'img/m_zhangren.png', 'img/m_xiahouyuan.png', 'img/m_zhanghe.png', 'img/m_yujin.png',
  'img/m_pangde.png', 'img/m_guanxing.png', 'img/m_zhangbao.png', 'img/m_xuhuang.png', 'img/m_lvmeng.png', 'img/m_zhuran.png', 'img/m_handang.png', 'img/m_luxun.png',
  'img/m_menghuo.png', 'img/m_zhurong.png', 'img/m_wutugu.png', 'img/m_tengjia.png', 'img/m_manbing.png', 'img/m_jiangwei.png', 'img/m_wangping.png', 'img/m_madai.png',
  'img/m_simayi.png', 'img/m_xiahoumao.png', 'img/m_haozhao.png', 'img/m_caozhen.png', 'img/m_guanping.png', 'img/m_zhoucang.png', 'img/m_liaohua.png', 'img/m_maliang.png',
  'img/m_chendao.png', 'img/m_yanyan.png', 'img/m_wuyi.png', 'img/m_dengzhi.png', 'img/m_zhangyi.png', 'img/m_mazhong.png', 'img/m_housheng.png', 'img/m_weixu.png',
  'img/m_songxian.png', 'img/m_kongxiu.png', 'img/m_qinqi.png', 'img/m_xuchu.png', 'img/m_caiyang.png', 'img/m_lidian.png', 'img/m_xiahouen.png', 'img/m_zhangyun.png',
  'img/m_chenying.png', 'img/m_baolong.png', 'img/m_lengbao.png', 'img/m_wulan.png', 'img/m_leitong.png', 'img/m_liyan.png', 'img/m_huangquan.png', 'img/m_mengda.png',
  'img/m_xiahoude.png', 'img/m_liyi.png', 'img/m_xiejing.png', 'img/m_jinhuan.png', 'img/m_hande.png', 'img/m_wangshuang.png', 'img/l_grass.png', 'img/l_road.png',
  'img/l_forest.png', 'img/l_village1.png', 'img/l_village2.png', 'img/l_mount1.png', 'img/l_mount2.png', 'img/l_water.png', 'img/l_stone.png', 'img/l_swamp.png',
  'img/l_grass_autumn.png', 'img/l_road_autumn.png', 'img/l_forest_autumn.png', 'img/l_village1_autumn.png', 'img/l_village2_autumn.png', 'img/l_mount1_autumn.png', 'img/l_mount2_autumn.png', 'img/l_water_autumn.png',
  'img/l_stone_autumn.png', 'img/l_grass_snow.png', 'img/l_road_snow.png', 'img/l_forest_snow.png', 'img/l_village1_snow.png', 'img/l_village2_snow.png', 'img/l_mount1_snow.png', 'img/l_mount2_snow.png',
  'img/l_water_snow.png', 'img/l_stone_snow.png', 'img/l_grass_dry.png', 'img/l_road_dry.png', 'img/l_forest_dry.png', 'img/l_village1_dry.png', 'img/l_village2_dry.png', 'img/l_mount1_dry.png',
  'img/l_mount2_dry.png', 'img/l_water_dry.png', 'img/l_stone_dry.png', 'img/l_grass_jungle.png', 'img/l_road_jungle.png', 'img/l_forest_jungle.png', 'img/l_village1_jungle.png', 'img/l_village2_jungle.png',
  'img/l_mount1_jungle.png', 'img/l_mount2_jungle.png', 'img/l_water_jungle.png', 'img/l_stone_jungle.png', 'img/l_swamp_jungle.png',
  // v1.6 3부
  'img/p_pangtong.png', 'img/p_machao.png', 'img/p_fazheng.png', 'img/p_zhangren.png', 'img/p_xiahouyuan.png', 'img/p_zhanghe.png', 'img/p_yujin.png', 'img/p_pangde.png',
  'img/f_pangtong.png', 'img/f_machao.png', 'img/f_fazheng.png', 'img/f_zhangren.png', 'img/f_xiahouyuan.png', 'img/f_zhanghe.png', 'img/f_yujin.png', 'img/f_pangde.png', 'img/f_liuzhang.png', 'img/f_yangxiu.png',
  // v1.7 4부
  'img/o_keg.png', 'img/t_fire.png', 'img/t_swamp.png', 'img/p_guanxing.png', 'img/p_zhangbao.png', 'img/p_xuhuang.png', 'img/p_lvmeng.png', 'img/p_zhuran.png', 'img/p_handang.png', 'img/p_luxun.png', 'img/p_menghuo.png', 'img/p_zhurong.png', 'img/p_wutugu.png', 'img/p_tengjia.png', 'img/p_manbing.png',
  'img/f_guanxing.png', 'img/f_zhangbao.png', 'img/f_xuhuang.png', 'img/f_lvmeng.png', 'img/f_zhuran.png', 'img/f_handang.png', 'img/f_luxun.png', 'img/f_menghuo.png', 'img/f_zhurong.png', 'img/f_wutugu.png',
  // v1.8 5부
  'img/p_jiangwei.png', 'img/p_wangping.png', 'img/p_madai.png', 'img/p_simayi.png', 'img/p_xiahoumao.png', 'img/p_haozhao.png', 'img/p_caozhen.png',
  'img/f_jiangwei.png', 'img/f_wangping.png', 'img/f_madai.png', 'img/f_simayi.png', 'img/f_xiahoumao.png', 'img/f_haozhao.png', 'img/f_caozhen.png', 'img/f_masu.png',
  // v1.9 주막 명장·관평·주창
  'img/p_guanping.png', 'img/p_zhoucang.png', 'img/p_liaohua.png', 'img/p_maliang.png', 'img/p_chendao.png', 'img/p_yanyan.png', 'img/p_wuyi.png', 'img/p_dengzhi.png', 'img/p_zhangyi.png', 'img/p_mazhong.png',
  'img/f_guanping.png', 'img/f_zhoucang.png', 'img/f_liaohua.png', 'img/f_maliang.png', 'img/f_chendao.png', 'img/f_yanyan.png', 'img/f_wuyi.png', 'img/f_dengzhi.png', 'img/f_zhangyi.png', 'img/f_mazhong.png',
  'img/t_grass_autumn.png', 'img/t_grass2_autumn.png', 'img/t_grass3_autumn.png', 'img/t_forest1_autumn.png', 'img/t_forest2_autumn.png', 'img/t_mount1_autumn.png', 'img/t_mount2_autumn.png', 'img/t_village1_autumn.png', 'img/t_village2_autumn.png', 'img/t_grass_snow.png', 'img/t_grass2_snow.png', 'img/t_grass3_snow.png', 'img/t_forest1_snow.png', 'img/t_forest2_snow.png', 'img/t_mount1_snow.png', 'img/t_mount2_snow.png', 'img/t_village1_snow.png', 'img/t_village2_snow.png', 'img/t_grass_dry.png',
  'img/t_grass2_dry.png', 'img/t_grass3_dry.png', 'img/t_forest1_dry.png', 'img/t_forest2_dry.png', 'img/t_mount1_dry.png', 'img/t_mount2_dry.png', 'img/t_village1_dry.png', 'img/t_village2_dry.png', 'img/t_grass_jungle.png', 'img/t_grass2_jungle.png', 'img/t_grass3_jungle.png', 'img/t_forest1_jungle.png', 'img/t_forest2_jungle.png', 'img/t_mount1_jungle.png', 'img/t_mount2_jungle.png', 'img/t_village1_jungle.png', 'img/t_village2_jungle.png', 'img/t_grass2.png', 'img/t_grass3.png',
  'img/b_shop_camp.png', 'img/b_inn_camp.png', 'img/b_board_camp.png', 'img/b_shop_village.png', 'img/b_inn_village.png', 'img/b_board_village.png', 'img/b_well.png', 'img/b_peach.png', 'img/b_maple.png', 'img/b_pine.png', 'img/b_palm.png', 'img/b_hay.png', 'img/b_fire.png', 'img/b_dummy.png', 'img/b_lion.png',
  'img/p_caopi.png', 'img/p_housheng.png', 'img/p_weixu.png', 'img/p_songxian.png', 'img/p_kongxiu.png', 'img/p_qinqi.png', 'img/p_xuchu.png', 'img/p_caiyang.png', 'img/p_lidian.png', 'img/p_xiahouen.png', 'img/p_zhangyun.png', 'img/p_chenying.png', 'img/p_baolong.png', 'img/p_lengbao.png', 'img/p_wulan.png', 'img/p_leitong.png', 'img/p_liyan.png', 'img/p_huangquan.png', 'img/p_mengda.png', 'img/p_xiahoude.png', 'img/p_liyi.png', 'img/p_xiejing.png', 'img/p_jinhuan.png', 'img/p_hande.png', 'img/p_wangshuang.png',
  'img/f_huanggai.png', 'img/f_sunquan.png', 'img/f_lusu.png', 'img/f_caopi.png', 'img/f_housheng.png', 'img/f_weixu.png', 'img/f_songxian.png', 'img/f_kongxiu.png', 'img/f_qinqi.png', 'img/f_xuchu.png', 'img/f_caiyang.png', 'img/f_lidian.png', 'img/f_xiahouen.png', 'img/f_zhangyun.png', 'img/f_chenying.png', 'img/f_baolong.png', 'img/f_lengbao.png', 'img/f_wulan.png', 'img/f_leitong.png', 'img/f_liyan.png', 'img/f_huangquan.png', 'img/f_mengda.png', 'img/f_xiahoude.png', 'img/f_liyi.png', 'img/f_xiejing.png', 'img/f_jinhuan.png', 'img/f_hande.png', 'img/f_wangshuang.png',
  'img/i_sword4.png', 'img/i_spear4.png', 'img/i_bow4.png', 'img/i_armor5.png',
  'snd/title.ogg', 'snd/town.ogg', 'snd/story.ogg', 'snd/battle.ogg', 'snd/boss.ogg', 'snd/sad.ogg', 'snd/end.ogg',   // v2.6
  'img/i_qinglong.png', 'img/i_zhangba.png', 'img/i_shuanggu.png', 'img/i_baodiao.png', 'img/i_chitu.png', 'img/i_taiping.png',
];
// 앱 파일·도트 그림(p_·t_)은 하나라도 못 받으면 설치 실패(옛 버전 유지). 얼굴·배경(f_·bg_)은 못 받아도 설치(그 그림만 대신)
self.addEventListener('install', (e) => {
  const soft = (f) => f.startsWith('img/f_') || f.startsWith('img/bg_') || f.startsWith('snd/');
  const core = FILES.filter((f) => !soft(f));
  const art = FILES.filter(soft);
  // 브라우저가 기억해 둔 옛 파일이 섞이지 않게 늘 서버에서 새로 받음(v1.3.1)
  const fresh = (f) => new Request(f, { cache: 'reload' });
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(core.map(fresh)).then(() => Promise.all(art.map((f) => c.add(fresh(f)).catch(() => null))))));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
