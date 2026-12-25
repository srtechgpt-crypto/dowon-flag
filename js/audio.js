// 도원의 깃발 — 짧은 효과음(코드로 합성) + 배경음악(v2.6, snd/*.ogg, tools/build_music.py로 직접 만든 곡)
let ac = null, master = null, on = true;
const lastPlay = {};

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = on ? 0.45 : 0; master.connect(ac.destination);
  music(want);
}
export function setSound(v) { on = !!v; if (master) master.gain.value = on ? 0.45 : 0; music(want); }
// 배경음악: 한 곡만 기억하고(메모리), 바뀔 때 서서히 줄였다 켬. 못 읽으면 조용히 넘어감
export const TRACKS = ['title', 'town', 'story', 'battle', 'boss', 'sad', 'end'];
let want = null, musicOn = true, now = null, cur = null, req = 0;   // now = 지금(또는 읽는 중인) 곡, cur = { src, g }
function fadeOut() { if (!cur) return; const c = cur, t = ac.currentTime; cur = null; c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, 0.25); c.src.stop(t + 1.2); }
export function setMusic(v) { musicOn = !!v; music(want); }
export function music(name) {
  want = name;
  if (!ac) return;
  const go = on && musicOn && TRACKS.includes(name) ? name : null;
  if (go === now) return;
  now = go; const my = ++req; fadeOut();
  if (!go) return;
  fetch(`snd/${go}.ogg`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((buf) => {
    if (my !== req) return;                                    // 읽는 사이 다른 곡으로 바뀜
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = buf; src.loop = true; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(0.55, ac.currentTime + 1.2);
    src.connect(g); g.connect(ac.destination); src.start(); cur = { src, g };
  }).catch(() => { if (my === req) now = null; });
}
export const musicState = () => ({ want, now, playing: !!cur });
export function suspendAudio() { if (ac && ac.state === 'running') ac.suspend(); }
export function resumeAudio() { if (ac && ac.state === 'suspended') ac.resume(); }

function tone(freq, dur, type = 'square', vol = 0.2, slide = 0, delay = 0) {
  if (!ac || !on) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.3, delay = 0, freq = 1800) {
  if (!ac || !on) return;
  const t = ac.currentTime + delay, len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = freq; s.buffer = buf; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
function gate(name, gap) { const now = performance.now(); if (lastPlay[name] && now - lastPlay[name] < gap) return false; lastPlay[name] = now; return true; }

export function sfx(name) {
  if (!ac || !on) return;
  switch (name) {
    case 'tap': if (gate(name, 40)) tone(680, 0.05, 'sine', 0.1); break;
    case 'hit': noise(0.18, 0.4, 0, 2400); tone(180, 0.18, 'square', 0.12, -90); break;
    case 'hit2': noise(0.14, 0.28, 0, 1600); tone(150, 0.14, 'square', 0.09, -60); break;
    case 'fire': noise(0.5, 0.35, 0, 900); tone(240, 0.4, 'sawtooth', 0.06, 200); break;
    case 'heal': [660, 880, 1100].forEach((f, k) => tone(f, 0.12, 'sine', 0.1, 0, k * 0.06)); break;
    case 'out': tone(300, 0.35, 'triangle', 0.14, -200); break;
    case 'lvup': [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.14, 'triangle', 0.15, 0, k * 0.08)); break;
    case 'phase': tone(196, 0.5, 'triangle', 0.16); tone(98, 0.6, 'sine', 0.18, 0, 0.02); break;   // 북소리 느낌
    case 'win': [392, 523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, 'triangle', 0.16, 0, k * 0.12)); break;
    case 'lose': [440, 349, 294, 220].forEach((f, k) => tone(f, 0.3, 'triangle', 0.15, 0, k * 0.2)); break;
    case 'buy': [988, 1319].forEach((f, k) => tone(f, 0.1, 'square', 0.08, 0, k * 0.06)); break;
    case 'page': tone(520, 0.04, 'sine', 0.06); break;
  }
}
