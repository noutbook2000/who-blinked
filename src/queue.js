// A queue at a booth: the winner keeps the chair and the next one sits down opposite.
// Nobody types a name. People are known by their eyes, and only if they want to be.
export const CHAIR = {
  empty: 1200,  // no face for this long: somebody has stood up, not just turned away
  taken: 900,   // a face for this long: somebody has sat down, not just walked past
  away: 5000,   // the winner may look round at friends, but not go for a coffee
};
export const ROWS = 5;

/** Notices who has stood up and who has sat down, from nothing but faces being there or not. */
export class Chairs {
  constructor() { this.here = [false, false]; this.since = [0, 0]; this.left = [false, false]; }
  feed(time, here) {
    here.forEach((h, i) => { if (h !== this.here[i]) { this.here[i] = h; this.since[i] = time; } if (!h && time - this.since[i] >= CHAIR.empty) this.left[i] = true; });
  }
  /** From now on only somebody new counts as the next one. */
  forget() { this.left = [false, false]; }
  sits(i, time) { return this.here[i] && time - this.since[i] >= CHAIR.taken; }
  changed(i, time) { return this.left[i] && this.sits(i, time); }
  away(i, time, long = CHAIR.away) { return !this.here[i] && time - this.since[i] >= long; }
}

/** The one who stays, and the wall with the best runs of the day. */
export class Queue {
  constructor(rows = []) { this.rows = rows; this.champion = null; this.count = rows.reduce((n, r) => Math.max(n, r.id), 0); }
  /** Seat 0 or 1 has won a match: either the run goes on, or a new one begins with the winner's head. */
  win(seat, reaction) {
    if (this.champion?.seat !== seat) { this.leave(); this.champion = { id: ++this.count, seat, beaten: 0, reaction, eyes: null }; this.rows.push(this.champion); }
    const c = this.champion; c.beaten++; c.reaction = Math.min(c.reaction, reaction); this.sort(); return c;
  }
  sort() { this.rows.sort((a, b) => b.beaten - a.beaten || a.reaction - b.reaction || a.id - b.id); }
  /** The chair is empty, so the run is over. Only the best stay on the wall. */
  leave() { this.champion = null; this.rows = this.rows.slice(0, ROWS); }
  /** What the wall shows: the best five, and the one who is still sitting there even if they are not among them. */
  wall() { const top = this.rows.slice(0, ROWS), c = this.champion; return c && !top.includes(c) ? [...top.slice(0, ROWS - 1), c] : top; }
  hang(eyes) { if (this.champion) this.champion.eyes = eyes; }
  blackOut(id) { const r = this.rows.find((x) => x.id === id); if (r) r.eyes = null; }
}
