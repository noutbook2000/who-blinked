import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAIR, Chairs, Queue, ROWS } from '../src/queue.js';

const sit = (chairs, from, to, here) => { for (let t = from; t <= to; t += 33) chairs.feed(t, here); return to; };

test('the winner stays and the run grows', () => {
  const q = new Queue(); q.win(0, 400); q.win(0, 300); const c = q.win(0, 500);
  assert.deepEqual([c.seat, c.beaten, c.reaction, q.wall().length], [0, 3, 300, 1]);
});
test('beating the winner starts a new run and keeps the old one on the wall', () => {
  const q = new Queue(); q.win(0, 400); q.win(0, 400); q.win(1, 350);
  assert.equal(q.champion.seat, 1); assert.deepEqual(q.wall().map((r) => r.beaten), [2, 1]);
});
test('somebody who stands up and comes back begins again', () => {
  const q = new Queue(); q.win(0, 400); q.leave(); q.win(0, 400); assert.deepEqual(q.wall().map((r) => r.beaten), [1, 1]);
});
test('equal runs are told apart by the faster shot', () => {
  const q = new Queue(); q.win(0, 400); q.win(1, 250); q.leave(); assert.deepEqual(q.wall().map((r) => r.reaction), [250, 400]);
});
test('the wall holds five, and the one still sitting is always on it', () => {
  const q = new Queue(); for (let i = 0; i < 6; i++) { q.win(0, 300 + i); q.win(0, 300 + i); q.leave(); }
  const c = q.win(1, 900); assert.equal(q.wall().length, ROWS); assert.equal(q.wall().at(-1), c); q.leave(); assert.ok(!q.wall().includes(c));
});
test('eyes hang on the wall only if their owner wants it, and can be blacked out again', () => {
  const q = new Queue(), c = q.win(0, 400); assert.equal(c.eyes, null); q.hang('picture'); assert.equal(q.wall()[0].eyes, 'picture'); q.blackOut(c.id); assert.equal(q.wall()[0].eyes, null);
});
test('a wall kept from the morning goes on without mixing people up', () => {
  const q = new Queue([{ id: 7, seat: 0, beaten: 3, reaction: 300, eyes: null }]); assert.equal(q.win(0, 200).id, 8); assert.deepEqual(q.wall().map((r) => r.beaten), [3, 1]);
});
test('looking away is not standing up', () => {
  const c = new Chairs(); let t = sit(c, 0, 2000, [true, true]); t = sit(c, t, t + CHAIR.empty - 200, [true, false]); t = sit(c, t, t + 2000, [true, true]);
  assert.equal(c.changed(1, t), false);
});
test('the next one counts only after the last one has gone and they have really sat down', () => {
  const c = new Chairs(); let t = sit(c, 0, 2000, [true, true]); t = sit(c, t, t + CHAIR.empty + 100, [true, false]); assert.equal(c.changed(1, t), false);
  t = sit(c, t, t + CHAIR.taken - 200, [true, true]); assert.equal(c.changed(1, t), false); t = sit(c, t, t + 400, [true, true]); assert.equal(c.changed(1, t), true);
  c.forget(); assert.equal(c.changed(1, t), false); assert.equal(c.changed(0, t), false);
});
test('the winner loses the chair after five empty seconds, not sooner', () => {
  const c = new Chairs(); let t = sit(c, 0, 1000, [true, true]); t = sit(c, t, t + CHAIR.away - 300, [false, true]); assert.equal(c.away(0, t), false); t = sit(c, t, t + 500, [false, true]); assert.equal(c.away(0, t), true);
});
