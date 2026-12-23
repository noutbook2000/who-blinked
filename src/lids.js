// One person's eyelids. No camera and no page in here, so that it can be tested with plain numbers.
export const LIDS = { shut: 0.62, surely: 0.5, open: 0.76, wink: 0.4, memory: 5000, warmUp: 8 };

export class Lids {
  constructor(at = LIDS) { this.at = at; this.time = []; this.past = [[], []]; this.closed = null; this.maybe = null; this.winking = false; this.now = [1, 1]; }

  /** How open both eyes are: 1 is how this very person usually keeps them, 0 is closed. */
  get both() { return (this.now[0] + this.now[1]) / 2; }

  /** Takes one picture's measurement and returns what has just happened: 'shut', 'open', 'wink' or nothing. */
  feed(time, lids) {
    const { at } = this;
    this.time.push(time); lids.forEach((v, i) => this.past[i].push(v));
    while (this.time[0] < time - at.memory) { this.time.shift(); this.past.forEach((p) => p.shift()); }
    this.now = lids.map((v, i) => { const sorted = [...this.past[i]].sort((a, b) => a - b); return v / sorted[Math.floor((sorted.length - 1) * 0.75)]; });
    if (this.time.length < at.warmUp) return null;
    if (this.closed) {
      this.closed.deep = Math.min(this.closed.deep, this.both);
      if (this.both < at.open) return null;
      const done = { type: 'open', ...this.closed, to: time }; this.closed = null; return done;
    }
    if (Math.abs(this.now[0] - this.now[1]) > at.wink) { this.maybe = null; if (this.winking) return null; this.winking = true; return { type: 'wink', from: time }; }
    this.winking = false;
    if (this.both >= at.shut) { this.maybe = null; return null; }
    // One half-shut picture may be a mistake of the camera; nobody should be shot for that.
    if (this.both > at.surely && this.maybe === null) { this.maybe = time; return null; }
    this.closed = { from: this.maybe ?? time, deep: this.both }; this.maybe = null;
    return { type: 'shut', ...this.closed };
  }
}
