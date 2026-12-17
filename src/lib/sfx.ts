// tiny web-audio blips for the phone UI (no assets needed)
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(freq: number, when: number, dur = 0.06, type: OscillatorType = "square", gain = 0.06) {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** coin-drop + rattling reel clicks, roughly `ms` long */
export function playSlotSpin(ms: number) {
  // coin drop
  blip(1180, 0, 0.07, "square", 0.05);
  blip(1560, 0.05, 0.09, "square", 0.05);
  blip(880, 0.12, 0.1, "triangle", 0.04);
  // reel clicks, slowing down
  let t = 0.2;
  let step = 0.045;
  const end = ms / 1000;
  while (t < end) {
    blip(320 + Math.random() * 120, t, 0.025, "square", 0.035);
    step *= 1.1;
    t += step;
  }
}

/** happy settle ding */
export function playDing() {
  blip(1318.5, 0, 0.16, "sine", 0.08);
  blip(1975.5, 0.08, 0.3, "sine", 0.07);
}

/** short plasticky clink for button presses */
export function playClick() {
  blip(1750, 0, 0.035, "square", 0.035);
  blip(2600, 0.02, 0.045, "triangle", 0.03);
}