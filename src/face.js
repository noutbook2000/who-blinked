// What an engraver knows about a face: where it comes forward, and how to draw an eye that a webcam only smears.
export const GRID = [56, 28];
// Points of the face around the eyes, from the forehead down to the middle of the cheeks.
export const FORM = [10, 151, 9, 8, 168, 6, 197, 195, 5, 67, 109, 108, 69, 104, 103, 54, 68, 297, 338, 337, 299, 333, 332, 284, 298, 70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276, 33, 133, 159, 145, 130, 243, 226, 113, 225, 224, 223, 222, 221, 263, 362, 386, 374, 359, 463, 446, 342, 445, 444, 443, 442, 441, 116, 117, 118, 119, 100, 47, 126, 217, 174, 188, 245, 345, 346, 347, 348, 329, 277, 355, 437, 399, 412, 465, 123, 50, 101, 36, 352, 280, 330, 266, 34, 127, 162, 21, 264, 356, 389, 251, 234, 454];

/** How far each spot of the picture stands out, in widths of the picture. `points` are [x, y, height], all in the same widths, 0 in the middle. */
export function relief(points, tall, old, out = new Float32Array(GRID[0] * GRID[1])) {
  const [w, h] = GRID; let sum = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / (w - 1) - 0.5, y = (j / (h - 1) - 0.5) * tall; let a = 0, b = 0;
    for (const [px, py, z] of points) { const k = 1 / ((px - x) ** 2 + (py - y) ** 2 + 0.0016) ** 2; a += z * k; b += k; } out[j * w + i] = a / b; sum += a / b;
  }
  const mean = sum / out.length; for (let i = 0; i < out.length; i++) { out[i] -= mean; out[i] = out[i] < 0 ? -0.1 * Math.tanh(-out[i] / 0.1) : 0.14 * Math.tanh(out[i] / 0.14); if (old) out[i] = old[i] + (out[i] - old[i]) * 0.3; } return out;
}
const bump = (x, s) => Math.exp(-((x / s) ** 2)), plain = new Map();
/** The same for somebody who was only drawn. */
export function carved(tall, ball) {
  const name = `${tall.toFixed(3)} ${ball.toFixed(3)}`; if (plain.has(name)) return plain.get(name); const [w, h] = GRID, out = new Float32Array(w * h), u = ball / 0.18;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.abs(i / (w - 1) - 0.5) / u, y = ((j / (h - 1) - 0.5) * tall) / u; out[j * w + i] = u * (0.1 * bump(x, 0.055) * (0.35 + 0.65 / (1 + Math.exp(-(y + 0.02) * 40))) + 0.04 * bump(y + 0.085, 0.045) * bump(x - 0.15, 0.15) - 0.035 * bump(x - 0.15, 0.08) * bump(y, 0.05) + 0.045 * bump(x - 0.2, 0.12) * bump(y - 0.14, 0.07) - 0.75 * x * x); }
  plain.set(name, out); return out;
}

const dice = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // the same lash in the same place in every picture
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const along = (pts, s) => { const x = Math.min(0.9999, Math.max(0, s)) * (pts.length - 1), i = Math.floor(x); return mix(pts[i], pts[i + 1], x - i); };
/** A line through the points without corners. */
function smooth(g, pts, go) { if (go) g.lineTo(...pts[0]); else g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const end = i === pts.length - 2 ? pts[i + 1] : mix(pts[i], pts[i + 1], 0.5); g.quadraticCurveTo(...pts[i], ...end); } }

/** Goes over a live pair of eyes with ink, so that open and shut can be told apart from across the room.
 *  `shut` is the referee's word: the drawing never shows open eyes to somebody who is about to be shot for a blink. */
export function trace(g, f) {
  g.save(); g.lineCap = g.lineJoin = 'round';
  f.ink.forEach((e, n) => {
    const [O, I] = [e.up[0], e.up.at(-1)], L = Math.hypot(I[0] - O[0], I[1] - O[1]), ex = [(I[0] - O[0]) / L, (I[1] - O[1]) / L], turn = ex[0] < 0 ? -1 : 1, ey = [-ex[1] * turn, ex[0] * turn];
    const at = ([x, y], out, down) => [x - ex[0] * L * out + ey[0] * L * down, y - ex[1] * L * out + ey[1] * L * down]; // `out` is towards the temple
    const open = f.shut ? 0 : Math.min(1, Math.max(0, ((f.drawn ?? f.now)?.[n] ?? 1) - 0.42) / 0.25), hill = (s) => Math.sin(Math.PI * s);
    const fog = (c, r, tone, a) => { const s = g.createRadialGradient(...c, 0, ...c, r); s.addColorStop(0, `rgba(${tone},${tone},${tone},${a})`); s.addColorStop(1, `rgba(${tone},${tone},${tone},0)`); g.fillStyle = s; g.fillRect(c[0] - r, c[1] - r, r * 2, r * 2); };
    const fold = (pts, width, dark) => { g.strokeStyle = '#0c0c0c'; for (const [k, a] of [[4.5, 0.1], [2.4, 0.2], [1, 0.8]]) { g.globalAlpha = a * dark; g.lineWidth = L * width * k; g.beginPath(); smooth(g, pts); g.stroke(); } g.globalAlpha = 1; };
    /** A stroke that swells towards the temple, the way a lid does. */
    const lid = (pts, thin, thick, wing) => { const edge = pts.map((p, i) => at(p, 0, -(thin + (thick - thin) * (1 - i / (pts.length - 1)) ** 1.4) * (i === pts.length - 1 ? 0.2 : 1))), tip = at(pts[0], wing, -thick * 0.55); g.fillStyle = '#050505'; g.beginPath(); smooth(g, [tip, ...pts]); smooth(g, [...edge.reverse(), tip], true); g.closePath(); g.fill(); };
    const hairs = (pts, many, from, to, long, down, width) => { g.fillStyle = '#050505'; for (let k = 0; k < many; k++) { const s = from + ((to - from) * (k + dice(k + 3) * 0.5)) / many, p = along(pts, s), l = long * (1.2 - s * 0.7) * (0.8 + dice(k) * 0.4), out = 1 - s * 1.2, tip = at(p, l * out, l * down), w = width * (0.8 + dice(k + 9) * 0.4); g.beginPath(); g.moveTo(...at(p, w, 0)); g.quadraticCurveTo(...at(p, w * 0.8 + l * out * 0.3, l * 0.72 * down), ...tip); g.quadraticCurveTo(...at(p, l * out * 0.3 - w * 0.8, l * 0.72 * down), ...at(p, -w, 0)); g.fill(); } };
    const middle = along(e.up, 0.5);
    if (open > 0.05) {
      const slit = () => { g.beginPath(); smooth(g, e.up); smooth(g, [...e.low].reverse(), true); g.closePath(); }, [x, y] = e.iris, r = e.r * 1.04;
      g.save(); slit(); g.clip(); g.globalAlpha = 0.86 * open; g.fillStyle = '#f4f4f4'; g.fillRect(O[0] - L * 2, O[1] - L * 2, L * 4, L * 4); g.globalAlpha = 1; fog(O, L * 0.2, 30, 0.5); fog(I, L * 0.17, 30, 0.55);
      const tone = g.createRadialGradient(x, y, r * 0.35, x, y, r); tone.addColorStop(0, '#4c4c4c'); tone.addColorStop(0.66, '#2e2e2e'); tone.addColorStop(0.86, '#0a0a0a'); tone.addColorStop(1, '#050505'); g.fillStyle = tone; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      for (let k = 0; k < 44; k++) { const a = (k / 44) * 6.283 + dice(k) * 0.1, o = 0.6 + dice(k + 5) * 0.26; g.strokeStyle = k % 2 ? '#7d7d7d' : '#0a0a0a'; g.lineWidth = r * 0.04; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46); g.lineTo(x + Math.cos(a) * r * o, y + Math.sin(a) * r * o); g.stroke(); }
      g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r * 0.44, 0, 7); g.fill();
      g.strokeStyle = '#000'; for (const [k, a] of [[0.3, 0.2], [0.17, 0.3]]) { g.globalAlpha = a; g.lineWidth = L * k; g.beginPath(); smooth(g, e.up); g.stroke(); } g.globalAlpha = 1; // the shadow of the lid
      const shine = at([x, y], 0, 0); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(shine[0] + r * 0.36, shine[1] - r * 0.34, r * 0.25, r * 0.2, 0.5, 0, 7); g.fill(); g.globalAlpha = 0.75; g.beginPath(); g.arc(x - r * 0.34, y + r * 0.42, r * 0.09, 0, 7); g.fill(); g.globalAlpha = 1; g.restore();
      fold(e.up.map((p, i) => at(p, 0.05 * (1 - i / 8), -(0.07 + 0.13 * hill(i / 8)))), 0.022, 0.85);
      lid(e.up, 0.028, 0.085, 0.13); hairs(e.up.map((p) => at(p, 0.04, -0.05)), 7, 0, 0.42, 0.1, -1, 0.017); fold(e.low, 0.018, 0.75);
    } else { // shut: the round lid catches the light, the lashes lie on the cheek
      const line = e.up.map((p, i) => at(mix(p, e.low[i], 0.55), 0, 0.075 * hill(i / 8)));
      fog(at(middle, 0, -0.1), L * 0.36, 255, 0.55); fog(at(along(line, 0.5), 0, 0.12), L * 0.42, 10, 0.3); fold(line.map((p, i) => at(p, 0.04 * (1 - i / 8), -(0.1 + 0.27 * hill(i / 8)))), 0.02, 0.9);
      lid(line, 0.04, 0.09, 0.15); hairs(line, 15, 0, 0.86, 0.16, 1, 0.02);
    }
    // The brow, hair by hair, from the nose to the temple.
    const over = e.brow.slice(0, 5), under = e.brow.slice(5).reverse(); g.strokeStyle = g.fillStyle = '#080808'; g.globalAlpha = 0.16; g.beginPath(); smooth(g, over); smooth(g, [...under].reverse(), true); g.closePath(); g.fill();
    for (let k = 0; k < 46; k++) { const s = 1 - (k + dice(k)) / 46, lo = along(under, s), hi = along(over, s), from = mix(lo, hi, dice(k + 60) * 0.6), lean = 0.05 + 0.2 * (1 - s), up = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / L; g.globalAlpha = 0.6; g.lineWidth = L * (0.016 + dice(k + 30) * 0.016); g.beginPath(); g.moveTo(...from); g.quadraticCurveTo(...at(from, lean * 0.3, -up * 0.5), ...at(from, lean, -up * (0.25 + 0.6 * s))); g.stroke(); }
    g.globalAlpha = 1;
  });
  g.restore();
}
