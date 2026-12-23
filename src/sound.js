// Everything you hear is made here out of noise, sine waves and one plucked string, so there is nothing to load and nothing to license.
// `side` is where a sound comes from: -1 is the left seat, 1 is the right one.
const NOTE = { D2: 73.4, A2: 110, D3: 146.8, F3: 174.6, A3: 220, D4: 293.7, F4: 349.2, 'F#4': 370, A4: 440, D5: 587.3, E5: 659.3, F5: 698.5 };

export class Sounds {
  constructor(ctx) {
    this.ctx = ctx; this.strings = {}; const rate = ctx.sampleRate, make = (long, fill, wide = 1) => { const b = ctx.createBuffer(wide, Math.round(rate * long), rate); for (let c = 0; c < wide; c++) fill(b.getChannelData(c)); return b; };
    this.noise = make(3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    // The last thing before the loudspeaker holds a shot down, so that it is loud and never crackles.
    this.out = ctx.createGain(); const press = ctx.createDynamicsCompressor(), last = ctx.createWaveShaper(); for (const [k, v] of [['threshold', -9], ['knee', 6], ['ratio', 5], ['attack', 0.006], ['release', 0.2]]) press[k].value = v;
    last.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) * 0.8); last.oversample = '2x'; this.out.connect(press).connect(last).connect(ctx.destination);
    // A canyon: two seconds of noise that dies away and gets duller.
    const far = ctx.createConvolver(), send = ctx.createGain(); let dull = 0; far.buffer = make(2.4, (d) => { dull = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; dull += ((Math.random() * 2 - 1) - dull) * (0.5 - 0.42 * k); d[i] = dull * (1 - k) ** 3.2; } }, 2); send.gain.value = 0.55; this.canyon = send; send.connect(far).connect(this.out);
  }
  /** Loudness over time: up in `rise`, then away. */
  shape(node, t, long, loud, side, { rise = 0.002, far = 0 } = {}) {
    const v = this.ctx.createGain(), p = this.ctx.createStereoPanner(); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud), t + rise); v.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(long, rise + 0.01)); p.pan.value = side * 0.75; node.connect(v).connect(p).connect(this.out);
    if (far) { const s = this.ctx.createGain(); s.gain.value = far; p.connect(s).connect(this.canyon); } return p;
  }
  tone(t, from, to, long, loud, side = 0, more = {}) { const o = this.ctx.createOscillator(); o.type = more.type ?? 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + (more.slide ?? long)); const p = this.shape(o, t, long, loud, side, more); o.start(t); o.stop(t + long + 0.02); return [o, p]; }
  hiss(t, long, loud, side = 0, more = {}) { const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(); s.buffer = this.noise; f.type = more.type ?? 'lowpass'; f.Q.value = more.q ?? 0.7; f.frequency.setValueAtTime(more.from, t); f.frequency.exponentialRampToValueAtTime(more.to ?? more.from, t + long); this.shape(s.connect(f), t, long, loud, side, more); s.start(t, Math.random() * 2, long + 0.05); }
  /** A small piece of steel hitting another one. */
  metal(t, pitch, loud, side) { [[1, 1, 0.05], [1.51, 0.6, 0.038], [2.63, 0.4, 0.026]].forEach(([k, v, long]) => this.tone(t, pitch * k, pitch * k * 0.985, long, loud * v, side, { type: 'triangle', rise: 0.001 })); this.hiss(t, 0.02, loud * 1.4, side, { type: 'bandpass', from: pitch * 1.6, q: 1.2 }); }
  thud(t, pitch, loud, side) { this.tone(t, pitch, pitch * 0.55, 0.09, loud, side); this.hiss(t, 0.035, loud * 0.5, side, { type: 'bandpass', from: 700, q: 0.8 }); }
  /** A plucked string: a burst of noise that runs round a loop and loses its edge on every lap. */
  string(t, note, loud, side = 0) {
    const f = NOTE[note], rate = this.ctx.sampleRate; this.strings[note] ??= (() => { const b = this.ctx.createBuffer(1, Math.round(rate * 2.4), rate), d = b.getChannelData(0), n = Math.round(rate / f - 0.5); let soft = 0; for (let i = 0; i < n; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.55; d[i] = soft; } for (let i = n; i < d.length; i++) d[i] = 0.4985 * (d[i - n] + (d[i - n - 1] ?? 0)); return b; })();
    const s = this.ctx.createBufferSource(), body = this.ctx.createBiquadFilter(); s.buffer = this.strings[note]; body.type = 'peaking'; body.frequency.value = 240; body.gain.value = 6; this.shape(s.connect(body), t, 2.3, loud, side, { far: 0.35 }); s.start(t);
  }

  // ---------- the revolver ----------
  shot(side = 0, t = this.ctx.currentTime) {
    this.hiss(t, 0.11, 1.9, side, { type: 'highpass', from: 2200, to: 1100, rise: 0.0008 }); this.hiss(t, 1.0, 2.6, side, { from: 5200, to: 110, rise: 0.001, far: 0.9 }); this.hiss(t + 0.008, 0.34, 2.2, side, { type: 'bandpass', from: 1000, to: 330 });
    this.tone(t, 175, 34, 0.6, 1.7, side * 0.5, { slide: 0.24 }); [[0.36, 0.5, -0.9], [0.68, 0.26, 0.7], [1.07, 0.12, -0.5]].forEach(([d, v, k]) => this.hiss(t + d, 0.5, v, k * (side || 1), { from: 900, to: 110, rise: 0.02, far: 0.6 }));
  }
  /** Past the head and off a rock. */
  miss(side = 0, t = this.ctx.currentTime) {
    this.shot(side, t); for (const [k, v] of [[1, 0.34], [1.498, 0.13]]) { const [, p] = this.tone(t + 0.07, 3300 * k, 980 * k, 0.62, v, side, { type: 'triangle', rise: 0.012, far: 0.7 }); p.pan.setValueAtTime(side * 0.4, t + 0.07); p.pan.linearRampToValueAtTime(-(side || 1), t + 0.6); }
  }
  empty(side = 0, t = this.ctx.currentTime) { this.metal(t, 2300, 0.42, side); this.thud(t + 0.012, 260, 0.36, side); }
  cock(side = 0, t = this.ctx.currentTime) { this.metal(t, 1450, 0.2, side); this.metal(t + 0.085, 1080, 0.24, side); this.thud(t + 0.09, 210, 0.15, side); }
  /** Round number `n` of six goes in; after the last one the drum spins and snaps shut. */
  load(n, side = 0, t = this.ctx.currentTime) {
    this.metal(t, 1500 + n * 140, 0.17, side); this.thud(t + 0.035, 190 + n * 12, 0.3, side); if (n < 6) return;
    let at = t + 0.2; for (let k = 0; k < 11; k++) { this.metal(at, 2500 - k * 40, 0.09 + k * 0.004, side); at += 0.026 + k * 0.0055; } this.metal(at + 0.05, 1180, 0.26, side); this.thud(at + 0.055, 170, 0.34, side);
  }

  // ---------- the town ----------
  bell(t = this.ctx.currentTime) { [[0.5, 0.07, 2.6], [1, 0.1, 2.2], [1.19, 0.055, 1.6], [1.5, 0.035, 1.2], [2, 0.06, 1.1], [2.74, 0.032, 0.7], [3.76, 0.02, 0.4]].forEach(([k, v, long]) => this.tone(t, 294 * k, 293 * k, long, v, 0, { rise: 0.004, far: 0.5 })); this.metal(t, 900, 0.05, 0); }
  /** Four notes, whistled by somebody who is in no hurry. */
  whistle(t = this.ctx.currentTime) {
    let at = t + 0.12; for (const [note, long] of [['D5', 0.3], ['F5', 0.17], ['E5', 0.17], ['A4', 0.95]]) {
      const f = NOTE[note] * 2, [o] = this.tone(at, f * 0.975, f, long + 0.06, 0.085, 0, { rise: 0.035, slide: 0.05, far: 0.9 }), wave = this.ctx.createOscillator(), deep = this.ctx.createGain(); wave.frequency.value = 5.6; deep.gain.setValueAtTime(0, at); deep.gain.linearRampToValueAtTime(long > 0.5 ? 17 : 5, at + long); wave.connect(deep).connect(o.frequency); wave.start(at); wave.stop(at + long + 0.1);
      this.hiss(at, long, 0.05, 0, { type: 'bandpass', from: f, q: 14, rise: 0.03, far: 0.5 }); at += long;
    }
  }
  heart(t = this.ctx.currentTime) { for (const [d, v] of [[0, 0.34], [0.17, 0.22]]) { this.tone(t + d, 78, 40, 0.17, v, 0, { rise: 0.012 }); this.tone(t + d, 156, 82, 0.07, v * 0.25, 0, { rise: 0.008 }); } }
  /** Wind and a low note under the duel. `level` 0 is silence, 1 is as tense as it gets. */
  air(level, slow = 1.2, t = this.ctx.currentTime) {
    if (!this.wind) {
      if (!level) return; const { ctx } = this, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), sway = ctx.createOscillator(), deep = ctx.createGain(), wind = ctx.createGain(), low = ctx.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 430; f.Q.value = 2.2; sway.frequency.value = 0.19; deep.gain.value = 210; sway.connect(deep).connect(f.frequency); wind.gain.value = low.gain.value = 0; s.connect(f).connect(wind).connect(this.out);
      for (const [hz, v] of [[73.4, 0.5], [73.9, 0.5], [110.2, 0.32], [146.9, 0.12]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.value = v; o.connect(g).connect(low); o.start(t); } low.connect(this.out); s.start(t); sway.start(t); this.wind = { wind, low };
    }
    this.wind.wind.gain.setTargetAtTime(level ? 0.06 + level * 0.08 : 0, t, slow); this.wind.low.gain.setTargetAtTime(Math.max(0, level - 0.3) * 0.075, t, slow);
  }

  // ---------- paper, chairs and film ----------
  slap(t = this.ctx.currentTime) { this.hiss(t, 0.16, 1.5, 0, { type: 'bandpass', from: 1500, to: 480, q: 0.6, far: 0.25 }); this.tone(t, 125, 52, 0.16, 0.8); this.hiss(t + 0.03, 0.22, 0.1, 0, { type: 'highpass', from: 3200 }); }
  /** Paper comes apart: many small cracks in a hurry. */
  rip(t = this.ctx.currentTime) { this.hiss(t, 0.5, 0.5, 0, { type: 'bandpass', from: 1300, to: 3400, q: 0.8, rise: 0.03, far: 0.2 }); for (let k = 0, d = 0; k < 34; k++) { this.hiss(t + d, 0.02 + Math.random() * 0.02, 0.35 + Math.random() * 0.5, -0.4 + k / 42, { type: 'bandpass', from: 1500 + k * 60 + Math.random() * 900, q: 1.4, rise: 0.001 }); d += 0.007 + Math.random() * 0.014; } this.hiss(t + 0.45, 0.4, 0.16, 0, { type: 'bandpass', from: 900, to: 300, rise: 0.08 }); }
  lids(t = this.ctx.currentTime) { this.hiss(t, 0.3, 0.5, 0, { type: 'bandpass', from: 260, to: 900, q: 0.7, rise: 0.05 }); }
  frame(t = this.ctx.currentTime) { this.hiss(t, 0.05, 1, 0, { type: 'bandpass', from: 2300, q: 1.2 }); this.tone(t, 430, 260, 0.06, 0.42); this.metal(t + 0.03, 3100, 0.12, 0); }
  nail(side = 0, t = this.ctx.currentTime) { [[0, 0.34], [0.19, 0.46]].forEach(([d, v]) => { this.metal(t + d, 760, v * 0.3, side); this.thud(t + d, 230, v * 0.7, side); }); }
  /** Spurs: somebody has come up to a chair. */
  spurs(side = 0, t = this.ctx.currentTime) { [0, 0.07, 0.19, 0.42, 0.5, 0.6].forEach((d, k) => this.tone(t + d, 4100 + ((k * 370) % 900), 4080 + ((k * 370) % 900), 0.13, 0.055 - k * 0.003, side, { far: 0.2 })); [0, 0.42].forEach((d) => this.thud(t + d, 150, 0.2, side)); }
  tap(t = this.ctx.currentTime) { this.thud(t, 300, 0.4, 0); }
  win(side = 0, t = this.ctx.currentTime) { ['D3', 'A3', 'D4', 'F#4', 'A4'].forEach((n, k) => this.string(t + k * 0.034, n, 0.17, side * 0.4)); ['D2', 'D3', 'A3', 'D4', 'F#4', 'A4'].forEach((n, k) => this.string(t + 0.44 + k * 0.018, n, 0.2, side * 0.4)); }
  lose(t = this.ctx.currentTime) { ['A3', 'F3', 'D3', 'A2', 'D2'].forEach((n, k) => this.string(t + k * 0.21, n, 0.26)); }
}

let live = null, quiet = false; export const heard = []; // what was played, for the robot that checks the game
/** A browser lets a page make sounds only after somebody has pressed something. */
export function wake() { try { live ??= new Sounds(new AudioContext({ latencyHint: 'interactive' })); live.out.gain.value = quiet ? 0 : 1; live.ctx.resume().catch(() => { /* the duel goes on without sound */ }); } catch { live = null; } }
export function play(name, ...how) { heard.push(name); if (heard.length > 200) heard.shift(); if (live?.ctx.state === 'running') live[name](...how); }
export function mute(on) { quiet = on; live?.out.gain.setTargetAtTime(on ? 0 : 1, live.ctx.currentTime, 0.02); }
export const rest = (on) => { if (live) (on ? live.ctx.suspend() : live.ctx.resume()).catch(() => { /* nothing to pause */ }); };
