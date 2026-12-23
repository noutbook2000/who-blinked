// Drawn eyes. Grey on purpose: the engraving in print.js turns them into ink on paper.
import { EYE } from './print.js';

export const PEOPLE = {
  gunman: { hat: true, brow: 'heavy', tall: 0.86, feet: 1, old: 1 },
  rival: { brow: 'thin', tall: 1.12, lashes: 1, mole: true },
  guest: { brow: 'raised', tall: 1.42, freckles: true, lashes: 0.4 },
  fan: { brow: 'soft', tall: 0.72, bags: true, old: 0.5 },
  host: { brow: 'thin', tall: 1.22, lashes: 1, ring: true },
  clerk: { brow: 'soft', tall: 1, glasses: true },
};
// Every brow as [upper edge, lower edge], each a curve from the nose to the temple.
const BROWS = {
  heavy: [[[-64, -20], [-14, -56], [92, -42]], [[-62, 2], [-6, -30], [84, -34]]],
  raised: [[[-58, -50], [2, -92], [84, -44]], [[-56, -36], [4, -72], [80, -42]]],
  thin: [[[-60, -38], [16, -74], [88, -30]], [[-58, -29], [16, -60], [84, -28]]],
  soft: [[[-62, -42], [-6, -64], [82, -36]], [[-60, -26], [0, -48], [78, -32]]],
};
const dice = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // the same hair in the same place every time
const curve = ([a, m, b], k) => { const q = 1 - k; return [0, 1].map((i) => q * q * a[i] + 2 * q * k * m[i] + k * k * b[i]); };
const fog = (g, x, y, r, tone, a) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${tone},${tone},${tone},${a})`); s.addColorStop(1, `rgba(${tone},${tone},${tone},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** A fold of skin: a dark line that melts into its own shadow. */
const fold = (g, c, width, dark) => { g.strokeStyle = '#101010'; for (const [k, a] of [[5, 0.1], [2.6, 0.18], [1, 0.75]]) { g.globalAlpha = a * dark; g.lineWidth = width * k; g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.stroke(); } g.globalAlpha = 1; };

/** open is [left, right], from 0 to 1; look is from -1 (left) to 1 (right). */
export function drawEyes(strip, who, open, look) {
  const g = strip.g, { width: W, height: H } = strip.src, it = PEOPLE[who], u = W / 640, away = 640 * EYE, z = 1.04, top = -H / 2 / u, tall = H / u;
  strip.live = true; strip.form = null; strip.level = [0.03, 0.88]; strip.ball = EYE; strip.reach = 1; g.save(); g.translate(W / 2, H / 2); g.scale(u, u); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#c2c2c2'; g.fillRect(-320, top, 640, tall);
  for (const s of [-1, 1]) { fog(g, s * 350, 10, 190, 8, 0.9); fog(g, s * 38, -14, 48, 14, 0.62); fog(g, s * 34, 44, 34, 20, 0.35); fog(g, s * 140, 92, 86, 255, 0.55); fog(g, s * 110, -112, 90, 255, 0.4); }
  fog(g, 0, 16, 34, 255, 0.8); fog(g, 0, 70, 40, 255, 0.5); if (it.old) { fold(g, [[-9, -50], [-13, -30], [-8, -8]], 3, it.old); fold(g, [[10, -46], [14, -28], [8, -6]], 3, it.old); }
  if (it.freckles) { g.fillStyle = '#3c3c3c'; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; g.beginPath(); g.arc(s * (34 + dice(i) * 116), 44 + dice(i + 40) * 34, 1.6 + dice(i + 80) * 1.5, 0, 7); g.fill(); } }
  if (it.mole) { g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(172, 48, 4.4, 0, 7); g.fill(); }
  [-1, 1].forEach((side, i) => { g.save(); g.translate(side * away, 0); g.scale(side * z, z); eye(g, it, Math.max(0, open[i]), look * side); g.restore(); });
  if (it.glasses) glasses(g, away, z);
  if (it.hat) { // the brim, and what it does to the light
    const s = g.createLinearGradient(0, -66, 0, -8); s.addColorStop(0, 'rgba(0,0,0,.9)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(-320, -66, 640, 58);
    g.fillStyle = '#000'; g.beginPath(); g.moveTo(-320, top - 9); g.lineTo(-320, -34); g.quadraticCurveTo(0, -86, 320, -34); g.lineTo(320, top - 9); g.fill();
  }
  g.restore();
}
function glasses(g, away, z) {
  const w = 88 * z, h = 50 * z; g.strokeStyle = '#050505'; g.lineWidth = 9;
  for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * away - w, -h + 2, w * 2, h * 2, 34); g.stroke(); g.beginPath(); g.moveTo(s * (away + w), -12); g.lineTo(s * 330, -24); g.stroke(); g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(s * away - 52, -10); g.lineTo(s * away - 30, -32); g.stroke(); g.restore(); }
  g.beginPath(); g.moveTo(-away + w, -8); g.quadraticCurveTo(0, -26, away - w, -8); g.stroke();
}
/** One eye, the nose on the left of it and the temple on the right. */
function eye(g, it, o, look) {
  const w = 62, shut = 1 - o, top = -24 * o * it.tall + 16 * shut, low = 14 + 2 * shut, up = [[-w - 2, 8], [-8, top * 2 - 4], [w + 6, 0]], down = [[-w, 8], [4, low * 2 + 3], [w + 2, 1]];
  fog(g, 6, -20, 112, 8, 0.6); fog(g, -w + 4, -12, 44, 8, 0.5); fog(g, w + 4, -14, 50, 8, 0.45); fog(g, 0, 26, 60, 20, 0.28);
  const shape = () => { g.beginPath(); g.moveTo(...up[0]); g.quadraticCurveTo(...up[1], ...up[2]); g.quadraticCurveTo(...down[1], ...down[0]); g.closePath(); };
  if (o > 0.06) {
    g.save(); shape(); g.clip(); g.fillStyle = '#efefef'; g.fillRect(-w - 9, -80, w * 2 + 20, 140); fog(g, -w, 6, 26, 40, 0.5); fog(g, w, 0, 30, 40, 0.5);
    const x = look * 17, y = -5, R = 25, tone = g.createRadialGradient(x, y, 8, x, y, R); tone.addColorStop(0, '#5a5a5a'); tone.addColorStop(0.7, '#2c2c2c'); tone.addColorStop(1, '#070707'); g.fillStyle = tone; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.5; for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.283, l = 12 + dice(k + 7) * 8; g.beginPath(); g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.fill();
    if (it.ring) { g.strokeStyle = '#fff'; g.lineWidth = 3.6; g.beginPath(); g.arc(x, y, 8.4, 0, 7); g.stroke(); } else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 9, y - 9, 6.4, 5.2, -0.6, 0, 7); g.fill(); g.globalAlpha = 0.7; g.beginPath(); g.arc(x + 8, y + 9, 2.2, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.strokeStyle = '#000'; for (const [k, a] of [[26, 0.16], [15, 0.24]]) { g.globalAlpha = a; g.lineWidth = k; g.beginPath(); g.moveTo(...up[0]); g.quadraticCurveTo(...up[1], ...up[2]); g.stroke(); } g.globalAlpha = 1; g.restore();
  } else { fog(g, 4, -6, 46, 255, 0.85); }
  // The lid, thicker towards the temple, and the fold above it.
  g.fillStyle = '#060606'; g.beginPath(); g.moveTo(-w - 5, 10); g.quadraticCurveTo(-8, top * 2 - 15, w + 17, -6); g.quadraticCurveTo(-2, top * 2 + 5, -w - 5, 10); g.fill();
  if (it.brow !== 'heavy') fold(g, [[-w + 4, -8 + 2 * shut], [-4, -36 * o * it.tall - 32 - 16 * shut], it.lashes ? [w - 4, -27 + 6 * shut] : [w + 16, -16]], 3, 0.9); else fold(g, [[-w - 4, -8], [6, top * 1.2 - 26 - 30 * shut], [w + 22, 2 - 8 * shut]], 6, 1);
  fold(g, down, 2.6, 0.85); if (o > 0.06) { g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-w + 14, 16); g.quadraticCurveTo(6, low * 2 + 12, w - 8, 9); g.stroke(); g.globalAlpha = 1; }
  // Lashes: open, they sweep out past the corner of the eye; shut, they hang from the whole lid and turn up at the ends. Shut eyes show them whoever they belong to.
  const closed = o < 0.3, hair = Math.max(it.lashes ?? 0, closed ? 0.62 : 0), many = closed ? 12 : 8; g.fillStyle = '#060606';
  if (hair && !closed) { fog(g, w - 2, -26, 34, 255, 0.5 * hair); g.fillStyle = '#060606'; } // clean skin behind them, or they drown in the engraving
  if (hair) for (let k = 0; k < many; k++) {
    const a = closed ? 0.1 + (k / (many - 1)) * 0.86 : 0.5 + (k / (many - 1)) * 0.48, [x, y] = curve(up, a), l = (closed ? 13 + 10 * a : 12 + 28 * (a - 0.42)) * hair * (0.86 + dice(k) * 0.28), out = closed ? (a - 0.32) * 1.25 : 0.35 + (a - 0.5) * 1.7, t = closed ? 1 : -1, n = closed ? 2.4 : 3.2;
    const tip = [x + l * out, y + l * (closed ? 0.95 : -0.95 + (a - 0.5) * 0.9)], bend = [x + l * out * (closed ? 0.2 : 0.75), y + l * (closed ? 0.8 : -0.25)]; g.beginPath(); g.moveTo(x - n, y - t); g.quadraticCurveTo(bend[0] - n * 0.8, bend[1], ...tip); g.quadraticCurveTo(bend[0] + n * 0.8, bend[1], x + n, y - t); g.closePath(); g.fill();
  }
  if (it.feet) for (const [y, dx, dy] of [[-10, 38, -14], [-1, 46, 2], [8, 40, 18], [16, 28, 26]]) fold(g, [[w + 16, y], [w + 24 + dx * 0.4, y + dy * 0.3], [w + 18 + dx, y + dy]], 2.4, 0.9);
  if (it.bags || it.old > 0.5) { fold(g, [[-w + 2, 24], [2, 50], [w - 2, 20]], it.bags ? 5 : 3, 0.9); if (it.bags) { fold(g, [[-w + 12, 38], [6, 66], [w - 8, 34]], 3.4, 0.8); fog(g, 0, 32, 42, 30, 0.35); } }
  brow(g, BROWS[it.brow], it.brow === 'heavy' ? 1.35 : it.brow === 'thin' ? 0.62 : 1);
}
function brow(g, [over, under], thick) {
  g.fillStyle = 'rgba(8,8,8,.8)'; g.beginPath(); g.moveTo(...over[0]); g.quadraticCurveTo(...over[1], ...over[2]); g.lineTo(...under[2]); g.quadraticCurveTo(...under[1], ...under[0]); g.fill(); g.strokeStyle = '#060606';
  for (let k = 0; k < 64; k++) { const a = k / 63, r = dice(k + 3), [x, y] = curve(under, a), [X, Y] = curve(over, Math.min(1, a + 0.07)), s = r * 0.5, e = 0.75 + dice(k + 90) * 0.5; g.lineWidth = (1.8 + r * 1.6) * Math.sqrt(thick); g.beginPath(); g.moveTo(x + (X - x) * s, y + (Y - y) * s); g.lineTo(x + (X - x) * e + 7 * a, y + (Y - y) * e); g.stroke(); }
}

/** Somebody drawn who blinks, winks and squints by himself. */
export class Actor {
  constructor(hold) { this.hold = hold; this.kind = null; this.from = 0; this.open = [0.92, 0.92]; this.look = 0; }
  act(kind, time) { this.kind = kind; this.from = time; }
  live(time, look = Math.sin(time / 1700) * 0.5) {
    const a = time - this.from, lid = (long, low) => 0.92 * (a < 70 ? 1 - (1 - low) * (a / 70) : a < long ? low : Math.min(1, low + ((1 - low) * (a - long)) / 120));
    this.open = [0.92, 0.92];
    if (this.kind === 'blink') this.open = Array(2).fill(lid(this.hold, 0)); else if (this.kind === 'wink') this.open = [0.92, lid(420, 0)]; else if (this.kind === 'squint') this.open = Array(2).fill(lid(500, 0.42));
    if (this.kind && a > this.hold + 200) this.kind = null;
    this.look += (look - this.look) * 0.08;
  }
}
