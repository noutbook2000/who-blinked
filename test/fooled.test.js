import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Duel, RULES } from '../src/duel.js';
import { Lids } from '../src/lids.js';

test('a shot at a wink is counted as being fooled', () => {
  const d = new Duel(); d.begin(0); for (let t = 2000; t <= 2400; t += 33) d.bluff(1, t);
  const r = d.shoot(0, 2450); assert.equal(r.type, 'miss'); assert.equal(r.fooled, true); assert.deepEqual(d.fooled, [1, 0]);
});
test('a shot at eyes that did nothing is only a miss', () => {
  const d = new Duel(); d.begin(0); assert.equal(d.shoot(0, 2000).fooled, false); assert.deepEqual(d.fooled, [0, 0]);
});
test('a bluff that is long over fooled nobody', () => {
  const d = new Duel(); d.begin(0); d.bluff(1, 2000); assert.equal(d.shoot(0, 2000 + RULES.bluff + 1).fooled, false);
});
test('a shot that comes too late for a real blink is not blamed on a bluff', () => {
  const d = new Duel(); d.begin(0); d.bluff(1, 1970); d.blink(1, 2000); d.open(1, 2120);
  const r = d.shoot(0, 2000 + RULES.hold + 1); assert.equal(r.type, 'miss'); assert.equal(r.fooled, false);
});
test('clicking while the gun is empty does not count twice', () => {
  const d = new Duel(); d.begin(0); d.bluff(1, 2000); d.shoot(0, 2100); d.bluff(1, 2200); assert.equal(d.shoot(0, 2250).type, 'empty'); assert.deepEqual(d.fooled, [1, 0]);
});
test('who was fooled is remembered for the whole match, a new match starts from nothing', () => {
  const d = new Duel(); d.begin(0); d.bluff(0, 2000); d.shoot(1, 2100); d.begin(9000); d.bluff(0, 11000); d.shoot(1, 11100);
  assert.deepEqual(d.fooled, [0, 2]); assert.deepEqual(new Duel().fooled, [0, 0]);
});
test('a bluff can still turn into a blink, and then it kills', () => {
  const d = new Duel(); d.begin(0); d.bluff(1, 2000); d.blink(1, 2050); assert.equal(d.shoot(0, 2300).type, 'hit'); assert.deepEqual(d.fooled, [0, 0]);
});
test('a wink and a squint are bluffs, open and shut eyes are not', () => {
  const feed = (pair) => { const l = new Lids(); for (let i = 0; i < 30; i++) l.feed(i * 33, [0.3, 0.3]); for (let i = 30; i < 34; i++) l.feed(i * 33, pair); return l.bluffing; };
  assert.equal(feed([0.3, 0.05]), true); assert.equal(feed([0.21, 0.21]), true); assert.equal(feed([0.3, 0.3]), false); assert.equal(feed([0.03, 0.03]), false);
});
