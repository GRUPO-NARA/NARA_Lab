import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { randomToken, digest, equalTokens, seal, unseal } from '../app/lib/auth-crypto.mjs';

test('sessão opaca tem entropia de 32 bytes e comparação exige formato esperado', () => {
  const token = randomToken(); assert.equal(token.length, 43); assert.equal(equalTokens(token, token), true);
  assert.equal(equalTokens(token, randomToken()), false); assert.equal(equalTokens(undefined, token), false);
  assert.equal(digest(token).length, 64); assert.notEqual(digest(token), token);
});
test('tokens cifrados podem ser recuperados apenas na sessão correspondente', () => {
  const key = randomBytes(32); const hash = digest(randomToken());
  const original = { accessToken: 'internal-access-value', refreshToken: 'internal-refresh-value' };
  const stored = seal(original, key, hash);
  assert.equal(stored.includes(original.accessToken), false);
  assert.deepEqual(unseal(stored, key, hash), original);
  assert.throws(() => unseal(stored, key, digest(randomToken())));
  assert.throws(() => unseal(stored, randomBytes(32), hash));
});
