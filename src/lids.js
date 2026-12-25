// One person's eyelids. No camera and no page in here, so that it can be tested with plain numbers.
export const LIDS = { shut: 0.62, surely: 0.5, open: 0.76, memory: 5000, warmUp: 8, wide: 0.55, apart: 0.42, wink: 0.26, still: 0.35, same: 0.18 };

/** How different two little pictures of an eye are, whatever the light: 0 is the same picture. */
export function odd(a, b) {
  let ma = 0, mb = 0, ab = 0, aa = 0, bb = 0; const n = a.length; for (let i = 0; i < n; i++) { ma += a[i] / n; mb += b[i] / n; }
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; ab += x * y; aa += x * x; bb += y * y; } return 1 - ab / Math.sqrt(aa * bb + 1e-6);
}

export class Lids {
  constructor(at = LIDS) { this.at = at; this.time = []; this.past = [[], []]; this.closed = null; this.maybe = null; this.winking = false; this.now = [1, 1]; this.usual = [null, null]; }

  /** How open both eyes are: 1 is how this very person usually keeps them, 0 is closed. */
  get both() { return (this.now[0] + this.now[1]) / 2; }
  /** A wink or a pair of eyes that are half shut, but not closed. */
  get bluffing() { return !this.closed && (this.winking || this.both < this.at.open); }
  /** The same for whoever draws the eyes: a winking eye is shut, however shy the camera is about it. */
  get drawn() { if (this.closed) return [0, 0]; if (!this.winking) return this.now; const n = this.low; return this.now.map((v, i) => (i === n ? 0 : Math.max(v, this.at.open))); }

  /** The library thinks that two eyes move together, so of a wink it says "both are half shut". The picture knows better:
   *  one eye looks quite unlike itself a moment ago, and the other one does not. */
  winks(looks) {
    const { at, now } = this, n = now[0] < now[1] ? 0 : 1, gap = now[1 - n] - now[n], wide = now[1 - n] >= at.wide;
    if (wide && gap > at.apart) { this.low = n; return true; } if (!looks || !this.usual[0] || !this.usual[1]) return false;
    const o = looks.map((x, i) => odd(x, this.usual[i])), held = this.winking ? 0.6 : 1;
    if (!wide) { const k = o[0] > o[1] ? 0 : 1; if (now[1 - k] < 0.2 || o[1 - k] > at.same || o[k] - o[1 - k] < at.apart * held) return false; this.low = k; return true; } // both read as half shut, but one of them looks exactly as it did
    if (o[1 - n] > at.still || Math.min(gap * 2, o[n] - o[1 - n]) < at.wink * held) return false; this.low = n; return true;
  }

  /** Takes one picture's measurement and returns what has just happened: 'shut', 'open', 'wink' or nothing. `looks` are little pictures of both eyes. */
  feed(time, lids, looks) {
    const { at } = this;
    this.time.push(time); lids.forEach((v, i) => this.past[i].push(v));
    while (this.time[0] < time - at.memory) { this.time.shift(); this.past.forEach((p) => p.shift()); }
    this.now = lids.map((v, i) => { const sorted = [...this.past[i]].sort((a, b) => a - b); return v / sorted[Math.floor((sorted.length - 1) * 0.75)]; });
    if (this.time.length < at.warmUp) { this.learn(looks); return null; }
    const before = this.winking; this.winking = this.winks(looks); if (!this.winking && !this.closed) this.learn(looks);
    if (this.closed) {
      this.closed.deep = Math.min(this.closed.deep, this.both);
      if (this.both < at.open && !(this.winking && Math.max(...this.now) >= at.open)) return null;
      const done = { type: 'open', ...this.closed, to: time }; this.closed = null; return done;
    }
    if (this.winking) { this.maybe = null; return before ? null : { type: 'wink', from: time }; }
    if (this.both >= at.shut) { this.maybe = null; return null; }
    // One half-shut picture may be a mistake of the camera; nobody should be shot for that.
    if (this.both > at.surely && this.maybe === null) { this.maybe = time; return null; }
    this.closed = { from: this.maybe ?? time, deep: this.both }; this.maybe = null;
    return { type: 'shut', ...this.closed };
  }
  /** What an open eye of this person looks like, in this light and from this side. */
  learn(looks) { looks?.forEach((x, i) => { if (this.now[i] < 0.85) return; const u = this.usual[i]; if (!u) this.usual[i] = Float32Array.from(x); else for (let k = 0; k < x.length; k++) u[k] += (x[k] - u[k]) * 0.12; }); }
}
