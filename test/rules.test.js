import test from 'node:test';
import assert from 'node:assert/strict';
import { Duel, RULES } from '../src/duel.js';
import { Lids } from '../src/lids.js';

const stare = (lids, from, n, value = [0.3, 0.3]) => { const got = []; for (let i = 0; i < n; i++) { const e = lids.feed(from + i * 33, value); if (e) got.push(e.type); } return got; };

test('a shot into open eyes misses and costs a reload', () => {
  const d = new Duel(); d.begin(1000);
  assert.equal(d.shoot(0, 2000).type, 'miss'); assert.equal(d.shoot(0, 2100).type, 'empty');
  assert.equal(d.shoot(0, 2000 + RULES.reload).type, 'miss');
});
test('a blink can be shot only while it stays on the screen', () => {
  const d = new Duel(); d.begin(0); d.blink(1, 5000); d.open(1, 5150);
  assert.equal(d.shoot(0, 5000 + RULES.hold).type, 'miss');
  d.blink(1, 9000); const r = d.shoot(0, 9300); assert.deepEqual([r.type, r.winner, r.stare, r.reaction, r.over], ['hit', 0, 9000, 300, false]);
});
test('nothing counts between the rounds, and two rounds win', () => {
  const d = new Duel(); d.begin(0); d.blink(0, 1100); d.shoot(1, 1200); d.blink(0, 1250); assert.equal(d.shoot(1, 1300).type, 'late');
  d.begin(2000); assert.equal(d.isShut(0, 2001), false); d.blink(0, 3100); assert.equal(d.shoot(1, 3200).over, true); assert.deepEqual(d.score, [0, 2]);
});
test('both can blink at once: the faster one wins', () => {
  const d = new Duel(); d.begin(0); d.blink(0, 1100); d.blink(1, 1110); assert.equal(d.shoot(1, 1400).winner, 1); assert.equal(d.shoot(0, 1401).type, 'late');
});
test('a blink is seen once and ends once', () => {
  const l = new Lids(); assert.deepEqual(stare(l, 0, 30), []); assert.deepEqual(stare(l, 990, 4, [0.05, 0.05]), ['shut']); assert.deepEqual(stare(l, 1122, 10), ['open']);
});
test('narrow eyes are not shut eyes: everybody has a level of their own', () => {
  const l = new Lids(); assert.deepEqual(stare(l, 0, 40, [0.12, 0.12]), []); assert.deepEqual(stare(l, 1320, 3, [0.02, 0.02]), ['shut']);
});
test('a wink is a bluff and not a blink', () => {
  const l = new Lids(); stare(l, 0, 30); assert.deepEqual(stare(l, 990, 6, [0.3, 0.05]), ['wink']);
});
test('one half-shut picture is forgiven, two in a row are not', () => {
  const l = new Lids(); stare(l, 0, 30); assert.deepEqual(stare(l, 990, 1, [0.17, 0.17]), []); assert.deepEqual(stare(l, 1023, 5), []); assert.deepEqual(stare(l, 1188, 2, [0.17, 0.17]), ['shut']);
});
test('a blink that was on its way when the round began is forgiven, closed eyes are not', () => {
  const d = new Duel(); d.begin(0); d.blink(0, 10); assert.equal(d.isShut(0, 200), false); d.open(0, 220); assert.equal(d.isShut(0, RULES.grace + 10), false);
  d.blink(1, 30); assert.equal(d.isShut(1, 300), false); assert.equal(d.isShut(1, RULES.grace + 10), true);
});
test('whoever keeps the eyes shut stays a target', () => {
  const d = new Duel(); d.begin(0); d.blink(1, 1000); assert.equal(d.isShut(1, 4000), true); d.open(1, 4000); assert.equal(d.isShut(1, 4001), false);
});
test('two quick blinks count from the first one', () => {
  const d = new Duel(); d.begin(0); d.blink(1, 1000); d.open(1, 1100); d.blink(1, 1200); assert.equal(d.shoot(0, 1300).reaction, 300);
});
