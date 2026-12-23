import { drawEyes } from './people.js';
import { Press } from './print.js';

/** The best runs of the day, one band each: the eyes that did it, and how many people they have beaten. */
export class Wall {
  constructor(colour, paper, blackOut) {
    this.colour = colour; this.paper = paper; this.blackOut = blackOut; this.bands = []; this.press = new Press();
    this.el = document.createElement('div'); this.el.id = 'wall'; new ResizeObserver(() => this.paint()).observe(this.el);
  }
  /** `here` is the run of whoever is still sitting there; their eyes are live. */
  show(runs, here) {
    this.el.style.setProperty('--n', String(runs.length));
    this.bands = runs.map((run) => {
      const band = document.createElement('button'), canvas = document.createElement('canvas'), many = document.createElement('b'), what = document.createElement('span');
      band.style.setProperty('--c', this.colour[run.seat]); many.textContent = run.beaten; what.append(...[run.beaten > 1 ? 'in a row' : 'beaten', ' ', run === here ? 'still here' : `shot in ${(run.reaction / 1000).toFixed(2)} s`].map((x) => (x === ' ' ? x : Object.assign(document.createElement('i'), { textContent: x }))));
      band.setAttribute('aria-label', `${run.beaten} beaten: ${what.textContent}${run.eyes ? '. Press to black these eyes out' : ''}`); band.disabled = !run.eyes; band.onclick = () => this.blackOut(run.id);
      band.append(canvas, many, what); const it = { run, canvas, here: run === here };
      if (run.eyes) { it.picture = new Image(); it.picture.onload = () => this.band(it); it.picture.src = run.eyes; }
      return Object.assign(it, { band });
    });
    this.el.replaceChildren(...this.bands.map((x) => x.band)); this.paint();
  }
  paint() { this.bands.forEach((it) => this.band(it)); }
  /** The one who is sitting there keeps looking at the queue. */
  live(strip) { const it = this.bands.find((x) => x.here && x.run.eyes); if (it) this.band(it, strip); }
  band({ run, canvas, picture }, strip) {
    const g = this.press.stamp(canvas, this.paper[run.seat], (s) => {
      if (strip) { s.same(strip); s.pose.zoom = 1.3; } else if (run.eyes && picture?.complete && picture.naturalWidth) s.photo(picture); else { drawEyes(s, 'guest', [1, 1], 0); s.pose.zoom = 1.3; }
    }), { width, height } = canvas; if (!g) return;
    if (!run.eyes) { g.save(); g.translate(width / 2, height / 2); g.rotate(-0.012); g.fillStyle = '#120f10'; g.fillRect(-width * 0.43, -height * 0.3, width * 0.86, height * 0.6); g.restore(); }
  }
}
