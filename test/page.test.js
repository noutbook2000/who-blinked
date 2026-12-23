import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'), rule = (html) => html.match(/Content-Security-Policy" content="([^"]+)"/)[1], page = read('index.html'), policy = rule(page), board = read('board.html');

test('both pages may talk only to the server they came from', () => {
  for (const p of [policy, rule(board)]) { assert.match(p, /default-src 'self'/); assert.match(p, /connect-src 'self'(;|$)/); assert.doesNotMatch(p, /https?:|\*/); }
});
test('the second screen runs no script from inside the page and never asks for the camera', () => {
  assert.doesNotMatch(board, /<script(?![^>]*\bsrc=)/); assert.doesNotMatch(read('src/board.js'), /getUserMedia|camera\.js/);
});
test('the pages say that this is a fan game, next to a logo that nobody has changed', () => {
  assert.match(page, /not made, owned or endorsed by Cloud9/); for (const n of ['white', 'black']) assert.match(read(`lib/cloud9/${n}.svg`), /viewBox="0 0 1920 1920"/);
});
test('the rescue script in the page is the one the policy allows', () => {
  const [, code] = page.match(/<script>([\s\S]*?)<\/script>/); assert.ok(policy.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`));
});
