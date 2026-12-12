/* Tiny WebAudio sound effects, no assets */

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.1, when = 0) {
  const a = ac();
  if (!a || !enabled) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  good()  { tone(660, 0.09); tone(880, 0.14, "sine", 0.1, 0.09); },
  bad()   { tone(200, 0.22, "sawtooth", 0.06); tone(150, 0.28, "sawtooth", 0.06, 0.08); },
  tick()  { tone(1000, 0.03, "square", 0.03); },
  end(pct) {
    const base = pct >= 80 ? [523, 659, 784, 1047] : [523, 442];
    base.forEach((f, i) => tone(f, 0.16, "sine", 0.09, i * 0.13));
  }
};
