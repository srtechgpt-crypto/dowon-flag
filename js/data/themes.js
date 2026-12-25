// v2.5 계절·지역 땅빛 — 전투와 그 장 마을이 같이 씀(그림만 바뀌고 규칙·지형은 그대로)
// ''(봄·여름 초록) autumn(가을) snow(겨울) dry(마른 서북 땅) jungle(남만 밀림)
export const THEMES = ['', 'autumn', 'snow', 'dry', 'jungle'];
const SPAN = {
  autumn: [12, 13, 14, 15, 25, 26, 29, 30, 46, 48, 49, 52, 55],   // 박망파~강하(가을 208년), 정군산·한수, 번성 물난리, 목문도·오장원, 완성·허창
  snow: [7, 31, 42, 44, 56],                                          // 하비 겨울, 맥성, 기곡, 진창, 업성 밖
  dry: [2, 3, 10, 17, 22, 27, 34, 40, 41, 43, 47, 53],                // 사수관·호뢰관, 다섯 관문, 화용도, 가맹관, 양평관, 이릉 한여름, 천수·남안·서성·상방곡, 장안
  jungle: [36, 37, 38, 39],                                           // 남만
};
const BY = []; for (const [t, cs] of Object.entries(SPAN)) for (const c of cs) BY[c] = t;
export const themeOf = (ch) => BY[ch] || '';
