import test from 'node:test';
import assert from 'node:assert/strict';
import { truncate } from '../functions/products/[slug].js';

test('a non-BMP character at the former UTF-16 boundary stays intact', () => {
  const input = 'a'.repeat(158) + '💖' + ' details continue';
  const description = truncate(input, 160);
  assert.equal(description, 'a'.repeat(158) + '💖…');
  assert.equal(Array.from(description).length, 160);
  assert.ok(description.isWellFormed());
});
test('existing invalid surrogate is replaced before HTML rewriting', () => {
  assert.equal(truncate('test\ud83d result', 60), 'test� result');
  assert.equal(truncate('  Simple\n text. ', 60), 'Simple text.');
  assert.equal(truncate('Words, other words', 7), 'Words…');
});
