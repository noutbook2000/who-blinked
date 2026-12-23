// What happens to paper: it is shot through, it is torn, and it is never printed perfectly.
const INK = '#120f10';
const p2 = (a, r, x = 0, y = 0) => `${(Math.cos(a) * r + x).toFixed(1)} ${(Math.sin(a) * r + y).toFixed(1)}`;

/** A shot through paper around 0, 0, as [path, colour] from the bottom up: tears, the shadow, the torn edge bent towards us, its creases, the hole.
 *  Even flaps all round read as the petals of a flower, so the edge is thin, its flaps are uneven, and it is torn out to one side. */
export function hole(size, dice = Math.random) {
  const big = size >= 46, many = big ? 9 : 6, wild = [...Array(many)].map(() => 0.35 + dice() * 1.4), all = wild.reduce((a, b) => a + b), rim = [], side = dice() * 6.283, pull = (x) => 0.34 * Math.max(0, Math.cos(x - side)) ** 2; let a = dice() * 7;
  for (const w of wild) { const next = a + (w / all) * 6.283, tip = a + (next - a) * (0.25 + dice() * 0.5); rim.push({ valley: a, low: size * (0.72 + pull(a) + dice() * 0.08), tip, high: size * (0.84 + pull(tip) * 1.5 + dice() * 0.1), next }); a = next; }
  const edge = (grow, dx = 0, dy = 0) => `M${rim.map((r) => [p2(r.valley, r.low * grow, dx, dy), p2((r.valley + r.tip) / 2 + 0.05, (r.low + r.high) * 0.48 * grow, dx, dy), p2(r.tip, r.high * grow, dx, dy), p2(r.tip + 0.09, r.high * 0.9 * grow, dx, dy)].join('L')).join('L')}Z`;
  const inside = [...Array(big ? 17 : 11)].map((_, i, { length }) => { const x = (i / length) * 6.283; return [x, size * (0.5 + pull(x) * 0.7 + dice() * 0.13)]; }), core = `M${inside.map(([x, r]) => p2(x, r)).join('L')}Z`, W = big ? 1.1 : 1.7;
  const tears = rim.filter(() => dice() < 0.55).map((r) => { const l = size * (1.35 + dice() * 1.1), bend = r.valley + (dice() - 0.5) * 0.24; return `M${p2(r.valley - 0.12 * W, size * 0.6)}L${p2(bend - 0.02 * W, l * 0.6)}L${p2(r.valley + (dice() - 0.5) * 0.16, l)}L${p2(bend + 0.035 * W, l * 0.57)}L${p2(r.valley + 0.1 * W, size * 0.6)}Z`; }).join('');
  const creases = big ? rim.map((r) => { const k = 0.8 + dice() * 0.12, x = r.valley + (dice() - 0.5) * 0.1; return `M${p2(x - 0.045, size * 0.5)}L${p2(x + 0.02, r.low * k)}L${p2(x + 0.05, size * 0.5)}Z`; }).join('') + rim.filter((r) => r.next - r.valley > 0.75).map((r) => `M${p2(r.tip + 0.1, r.high * 0.8)}L${p2(r.tip + 0.16, r.high * 0.84)}L${p2(r.next - 0.16, r.low * 0.93)}L${p2(r.next - 0.12, r.low * 0.87)}Z`).join('') : '';
  return [[tears, INK], [edge(big ? 1.05 : 1.08, size * 0.05, size * 0.08), INK], [edge(1), '#fff'], [creases, INK], [core, INK]];
}
export const holeSvg = (parts) => parts.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('');
export const drawHole = (g, parts) => { for (const [d, c] of parts) { g.fillStyle = c; g.fill(new Path2D(d)); } };

/** A half of the sheet comes apart where it was shot, and both pieces fall. `holes` are { x, y, parts } in the pixels of the page. */
export function rip(layer, box, picture, holes) {
  const r = box.getBoundingClientRect(), on = layer.getBoundingClientRect(), { width, height } = picture, k = width / r.width, last = holes.at(-1) ?? { x: r.width / 2, y: r.height / 2 };
  const canvas = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; return [c, c.getContext('2d')]; };
  const [sheet, s] = canvas(); s.drawImage(picture, 0, 0); s.scale(k, k); for (const h of holes) { s.save(); s.translate(h.x, h.y); drawHole(s, h.parts); s.restore(); }
  const way = (dir) => { const out = []; let { x, y } = last, lean = (Math.random() - 0.5) * 0.7; while (y > -20 && y < r.height + 20) { y += dir * (5 + Math.random() * 11); if (Math.random() < 0.12) lean = (Math.random() - 0.5) * 0.9; x += lean * 10 + (Math.random() - 0.5) * 9; out.push([x, y]); } return out; };
  const edge = [...way(-1).reverse(), [last.x, last.y], ...way(1)];
  for (const dir of [-1, 1]) {
    const [c, g] = canvas(), far = dir < 0 ? -50 : r.width + 50; g.scale(k, k); g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(far, r.height + 50); g.lineTo(far, -50); g.closePath(); g.clip(); g.drawImage(sheet, 0, 0, r.width, r.height);
    g.lineJoin = 'round'; for (const [wide, tone] of [[dir < 0 ? 30 : 13, INK], [dir < 0 ? 26 : 9, '#fff']]) { g.strokeStyle = tone; g.lineWidth = wide; g.beginPath(); edge.forEach(([x, y], i) => { const a = x + Math.sin(i * 1.7) * 2.6 + Math.sin(i * 0.6) * 2.4; if (i) g.lineTo(a, y); else g.moveTo(a, y); }); g.stroke(); }
    Object.assign(c.style, { position: 'absolute', zIndex: 4, left: `${r.left - on.left}px`, top: `${r.top - on.top}px`, width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none', transformOrigin: dir < 0 ? '30% 100%' : '70% 100%' }); layer.append(c);
    c.animate([{ transform: 'none', easing: 'cubic-bezier(.2, .8, .4, 1)' }, { transform: `translate(${dir * 1.6}%, 1%) rotate(${dir * 1.6}deg)`, offset: 0.24, easing: 'cubic-bezier(.55, .05, .85, .5)' }, { transform: `translate(${dir * 14}%, 135vh) rotate(${dir * (dir < 0 ? 30 : 22)}deg)` }], { duration: 1050, fill: 'both' }).onfinish = () => c.remove();
  }
}

/** Two small tiles for the whole page: `grain` lies over everything like the fibres of cheap paper, `wear` is where the wooden type took no ink. */
export function texture() {
  const tile = (size, fill) => { const c = document.createElement('canvas'); c.width = c.height = size; fill(c.getContext('2d'), size); return c; }, any = (n) => Math.random() * n;
  const wrapped = (g, size, x, y, fn) => { for (const dx of [0, -size]) for (const dy of [0, -size]) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } };
  const grain = tile(512, (g, n) => {
    const d = g.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 0 : 255; d.data[i + 3] = Math.abs(v - 0.5) ** 2 * 80; } g.putImageData(d, 0, 0); g.lineCap = 'round';
    for (let i = 0; i < 80; i++) { const a = any(7), l = 6 + any(26), bend = any(8) - 4, light = i % 3; g.strokeStyle = light ? `rgba(255,255,255,${0.05 + any(0.09)})` : `rgba(18,15,16,${0.06 + any(0.1)})`; g.lineWidth = 0.6 + any(0.9); wrapped(g, n, any(n), any(n), () => { g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, bend, l, 0); g.stroke(); }); }
  });
  const wear = tile(1024, (g, n) => {
    g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out'; const worn = [...Array(16)].map(() => [any(n), any(n), 50 + any(130)]);
    for (let i = 0; i < 5200; i++) { const [cx, cy, r] = worn[i % worn.length], near = i % 5, a = any(7), far = Math.sqrt(Math.random()) * r, x = near ? cx + Math.cos(a) * far : any(n), y = near ? cy + Math.sin(a) * far : any(n), s = near ? 0.5 + Math.random() ** 3 * 2.6 : 0.4 + any(1.1); g.globalAlpha = 0.55 + any(0.45); wrapped(g, n, (x + n) % n, (y + n) % n, () => { g.rotate(a * 3); g.beginPath(); g.ellipse(0, 0, s, s * (0.4 + (i % 7) / 11), 0, 0, 7); g.fill(); }); }
  });
  return { grain, wear };
}
/** The same wear for something that is drawn and not laid out. */
export function rub(g, wear, w, h) { g.save(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = g.createPattern(wear, 'repeat'); g.fillRect(0, 0, w, h); g.restore(); }
