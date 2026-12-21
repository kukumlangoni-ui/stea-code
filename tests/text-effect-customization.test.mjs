import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEXT_EFFECTS, textEffectConfig, validateTextEffect, customizeTextEffect,
  hideStudioControls, staticTextEffect, usableStaticTextSource
} from '../src/utils/textEffectCustomization.js';

test('all 21 known effects have valid defaults and exact-match customization', () => {
  assert.equal(Object.keys(TEXT_EFFECTS).length, 21);
  for (const [id, config] of Object.entries(TEXT_EFFECTS)) {
    const defaults = config.fields.map(field => field.value);
    assert.deepEqual(validateTextEffect(id, defaults), defaults, id);
    const raw = config.fields.map(field => field.number ? '9876' : 'New & <X>');
    const fixture = '<html><head></head><body>' + config.tokens.map(token => token.literal).join('\n') + '</body></html>';
    const customized = customizeTextEffect(id, fixture, raw);
    assert.notEqual(customized, fixture, id);
    assert.ok(!customized.includes('New & <X>'), id);
    assert.equal(customizeTextEffect(id, fixture + fixture, raw), fixture + fixture, id);
    assert.equal(customizeTextEffect(id, '<html>missing tokens</html>', raw), '<html>missing tokens</html>', id);
  }
});

test('unknown ids, missing input and invalid numbers fail closed', () => {
  assert.equal(textEffectConfig('not-a-text-effect'), null);
  assert.equal(customizeTextEffect('other-product', '<html>original</html>', ['test']), '<html>original</html>');
  assert.equal(validateTextEffect('rolling-numbers', ['abc']), null);
  assert.equal(validateTextEffect('rolling-numbers', ['']), null);
  assert.equal(validateTextEffect('marker-sweep', [' '.repeat(5)]), null);
  assert.equal(validateTextEffect('marker-sweep', ['a'.repeat(25)]), null);
});

test('user strings cannot escape script or markup text contexts', () => {
  const sample = '</script><img src=x>';
  const scriptFixture = '<html><head></head><body><script>const props={text: "Isn\'t this so cool?!"};</script></body></html>';
  const updated = customizeTextEffect('blurtext-word-reveal-headline',scriptFixture,[sample]);
  assert.ok(!updated.includes('<img src=x>'));
  assert.equal((updated.match(/<\/script>/g) || []).length, 1);
  const markupFixture = '<html><head></head><body><input value="Make it count." placeholder="Make it count."></body></html>';
  const edited = customizeTextEffect('marker-sweep',markupFixture,[sample]);
  assert.ok(edited.includes('&lt;/script&gt;&lt;img src=x&gt;'));
  assert.ok(!edited.includes('<img src=x>'));
  const reduced = staticTextEffect('marker-sweep',[sample]);
  assert.ok(reduced.includes('&lt;/script&gt;'));
  assert.ok(!reduced.includes('<script>'));
});

test('native editor hides only for the six studio effects', () => {
  const source = '<html><head></head><body><div class="actions">controls</div></body></html>';
  assert.ok(hideStudioControls('marker-sweep', source).includes('.actions{display:none!important}'));
  assert.equal(hideStudioControls('glitchtext-rgb-split', source), source);
  assert.equal(hideStudioControls('another-product', source), source);
  assert.equal(typeof usableStaticTextSource('marker-sweep', source), 'boolean');
});
