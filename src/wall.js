import { drawEyes } from './people.js';
import { Press } from './print.js';

const el = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });

/** The best runs of the day, one band each: the eyes that did it, how many people they have beaten, and how fast they shoot. */
export class Wall {
  /** Without `blackOut` nobody can touch it: that is for the second screen. */
  constructor(colour, paper, blackOut) {
    this.colour = colour; this.paper = paper; this.blackOut = blackOut; this.bands = []; this.press = new Press();
    this.el = document.createElement('div'); this.el.id = 'wall'; new ResizeObserver(() => this.paint()).observe(this.el);
  }
  /** `here` is the run of whoever is still sitting there; their eyes are live. A place that nobody has taken yet is null. */
  show(runs, here) {
    this.el.style.setProperty('--n', String(runs.length)); const free = runs.indexOf(null);
    this.bands = runs.map((run, i) => {
      const band = document.createElement('button'), canvas = document.createElement('canvas'); band.style.setProperty('--c', this.colour[run ? run.seat : 2]);
      if (!run) { band.className = 'free'; band.disabled = true; band.append(canvas, el('span', i === free ? (free ? 'This place is free' : 'All five places are free') : '')); return { run, canvas, band, i }; }
      const what = el('span'), fast = el('em', `${(run.reaction / 1000).toFixed(2)} s`); what.append(...[run.beaten > 1 ? 'in a row' : 'beaten', ...(run === here ? ['still here'] : []), 'shot in'].map((x) => el('i', x))); if (run === here) band.className = 'here';
      band.setAttribute('aria-label', `${run.beaten} beaten, fastest shot ${fast.textContent}${run === here ? ', still here' : ''}${run.eyes && this.blackOut ? '. Press to black these eyes out' : ''}`); band.disabled = !run.eyes || !this.blackOut; band.onclick = () => this.blackOut(run.id);
      band.append(canvas, el('b', run.beaten), what, fast); const it = { run, canvas, here: run === here };
      if (run.eyes) { it.picture = new Image(); it.picture.onload = () => this.band(it); it.picture.src = run.eyes; }
      return Object.assign(it, { band });
    });
    this.el.replaceChildren(...this.bands.map((x) => x.band)); this.paint();
  }
  paint() { this.bands.forEach((it) => it.run && this.band(it)); }
  /** The one who is sitting there keeps looking at the queue. */
  live(strip) { const it = this.bands.find((x) => x.here && x.run.eyes); if (it) this.band(it, strip); }
  /** Drawn people look out of the places that are still free. */
  idle(guests) { for (const { run, canvas, i } of this.bands) if (!run) { const { who, actor } = guests[i % guests.length]; this.press.stamp(canvas, this.paper[2], (s) => { drawEyes(s, who, actor.open, actor.look); s.pose.zoom = 1.3; }); } }
  band({ run, canvas, picture }, strip) {
    const g = this.press.stamp(canvas, this.paper[run.seat], (s) => {
      if (strip) { s.same(strip); s.pose.zoom = 1.3; } else if (run.eyes && picture?.complete && picture.naturalWidth) s.photo(picture); else { drawEyes(s, 'guest', [1, 1], 0); s.pose.zoom = 1.3; }
    }), { width, height } = canvas; if (!g) return;
    if (!run.eyes) { g.save(); g.translate(width / 2, height / 2); g.rotate(-0.012); g.fillStyle = '#120f10'; g.fillRect(-width * 0.43, -height * 0.3, width * 0.86, height * 0.6); g.restore(); }
  }
}
