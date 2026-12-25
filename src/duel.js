// The rules of a match between player 0 (left, red) and player 1 (right, blue). Time comes from outside.
export const RULES = {
  hold: 650,     // a blink stays on the screen this long: a real one is over before anybody can react
  reload: 1300,  // the price of a shot into open eyes
  grace: 700,    // nobody is shot for the blink that was already on its way when the round began
  bluff: 600,    // a wink or squint can fool somebody for this long
  toWin: 2,
};

export class Duel {
  constructor(rules = RULES) { this.rules = rules; this.score = [0, 0]; this.fooled = [0, 0]; this.rounds = []; this.begin(0); this.live = false; }
  begin(time) { this.began = time; this.shutAt = [-Infinity, -Infinity]; this.bluffAt = [-Infinity, -Infinity]; this.closed = [false, false]; this.readyAt = [0, 0]; this.live = true; }
  /** A wink or a squint, told on every picture while it lasts. Eyes that are still coming back from a blink are not a bluff. */
  bluff(who, time) { if (this.live && !this.closed[who] && !this.isShut(who, time)) this.bluffAt[who] = time; }
  /** The eyes have closed. Once they open again, a short blink still stays on the screen for a while. */
  blink(who, time) { if (!this.live || this.closed[who]) return; this.bluffAt[who] = -Infinity; const held = this.isShut(who, time); this.closed[who] = true; if (!held) this.shutAt[who] = Math.max(time, this.began + this.rules.grace); }
  open(who, time) { if (time < this.began + this.rules.grace) this.shutAt[who] = -Infinity; this.closed[who] = false; }
  isShut(who, time) { return time >= this.shutAt[who] && (this.closed[who] || time - this.shutAt[who] < this.rules.hold); }

  /** 'empty' while reloading, 'miss' into open eyes, 'hit' ends the round. */
  shoot(who, time) {
    if (!this.live) return { type: 'late' };
    if (time < this.readyAt[who]) return { type: 'empty' };
    const foe = 1 - who;
    if (!this.isShut(foe, time)) {
      const fooled = time >= this.bluffAt[foe] && time - this.bluffAt[foe] <= this.rules.bluff;
      this.readyAt[who] = time + this.rules.reload; if (fooled) this.fooled[who]++;
      return { type: 'miss', fooled };
    }
    this.live = false; this.score[who]++;
    const round = { type: 'hit', winner: who, loser: foe, stare: this.shutAt[foe] - this.began, reaction: time - this.shutAt[foe], over: this.score[who] >= this.rules.toWin };
    this.rounds.push(round); return round;
  }
}
