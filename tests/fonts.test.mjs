import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { normalizeFonts } from '../scripts/refresh-fonts.mjs';
const source = await readFile(new URL('../fonts.js', import.meta.url), 'utf8');
function runtime(fetch = () => Promise.reject()) {
  const window = { dispatchEvent() {} };
  vm.runInNewContext(source, { window, fetch, Event: class {} });
  return window;
}
test('variable families use their actual full ranges, including italic only when supported', () => {
  const { googleFontsUrl: url } = runtime();
  assert.equal(url(['Source Sans 3', 'Playfair Display']), 'https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,200..900;1,200..900&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap');
  assert.match(url(['Roboto Flex']), /:wght@100\.\.1000&/);
  assert(!url(['Roboto Flex']).includes('ital'));
});
test('static families list exact available styles and deduplicate shared families', () => {
  const { googleFontsUrl: url } = runtime();
  assert.match(url(['Lato']), /:ital,wght@0,100;0,300;0,400;0,700;0,900;1,100;1,300;1,400;1,700;1,900&/);
  assert.equal(url(['Abril Fatface', 'Abril Fatface']), 'https://fonts.googleapis.com/css2?family=Abril+Fatface:wght@400&display=swap');
});
test('Developer API variable and asymmetric static styles normalize without invented weights', () => {
  const catalog = normalizeFonts({ items: [
    { family: 'Static', variants: ['regular', '700', '700italic'], category: 'serif' },
    { family: 'Variable', variants: ['regular', 'italic'], axes: [{ tag: 'wght', start: 250, end: 850 }] }
  ] });
  const window = runtime(); window.fontMetadata = catalog;
  assert.match(window.googleFontsUrl(['Static']), /:ital,wght@0,400;0,700;1,700&/);
  assert.match(window.googleFontsUrl(['Variable']), /:ital,wght@0,250\.\.850;1,250\.\.850&/);
});
test('bundled catalog works before a fetch and survives offline or old catalog responses', async () => {
  const window = runtime(() => Promise.resolve({ ok: true, json: async () => ({ Old: { weights: [400] } }) }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert(window.fontCatalog.includes('Lato'));
  assert.match(window.googleFontsUrl(['Lato']), /700/);
  assert.doesNotThrow(() => window.googleFontsUrl(['Partial font name']));
});
