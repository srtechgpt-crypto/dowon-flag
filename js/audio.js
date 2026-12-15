// 도원의 깃발 — 짧은 효과음(코드로 합성, 파일·음악 없음, ⑤ #12)
let ac = null, master = null, on = true;
const lastPlay = {};

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = on ? 0.45 : 0; master.connect(ac.destination);
}
export function setSound(v) { on = !!v; if (master) master.gain.value = on ? 0.45 : 0; }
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
