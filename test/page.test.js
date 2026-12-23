import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), policy = page.match(/Content-Security-Policy" content="([^"]+)"/)[1];

test('the page may talk only to the server it came from', () => {
  assert.match(policy, /default-src 'self'/); assert.match(policy, /connect-src 'self'(;|$)/); assert.doesNotMatch(policy, /https?:|\*/);
});
test('the rescue script in the page is the one the policy allows', () => {
  const [, code] = page.match(/<script>([\s\S]*?)<\/script>/); assert.ok(policy.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`));
});
