import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../project-4.js', import.meta.url), 'utf8');
const runtime = vm.createContext({ window: { googleFontsUrl: () => 'https://fonts.googleapis.com/css2' } });
vm.runInContext(source.slice(0, source.indexOf('\ncreateRoleFields();')), runtime);
const design = {
  rootSize: 16, wideRootSize: 20, minWidth: 320, maxWidth: 1200,
  typeScale: 1.2, wideTypeScale: 1.5, lineHeight: 1.6, headingLineHeight: 1.1,
  h1: 'xxxl', h2: 'xxl', h3: 'xl', h4: 'lg', h5: 'md', h6: 'sm',
  bodyFont: 'Source Sans 3', headingFont: 'Playfair Display', bodyWeight: 400, headingWeight: 700,
  space: 4, pageWidth: 1120, gridGap: 4,
  contentPadding: 4, wideContentPadding: 8, sectionSpacing: 8, wideSectionSpacing: 16,
  borderStyle: 'solid', borderWidth: 1, useBorder: true, useRadius: false, useShadow: false,
  brandSeed: '#DBDE2D',
};
runtime.design = design;
vm.runInContext("for (const role of Object.keys(roleDefinitions)) design['role-' + role] = 'greyscale-900';", runtime);
const tokens = (endpoint) => {
  runtime.endpoint = endpoint;
  return vm.runInContext("tokenTree(design, { 'greyscale-900': '#000000' }, endpoint)", runtime);
};

test('each named size exports both pixel line heights using the correct endpoint scale and multiplier', () => {
  for (const [endpoint, root, ratio] of [['narrow', 16, 1.2], ['wide', 20, 1.5]]) {
    const { font } = tokens(endpoint);
    for (const [name, power] of Object.entries({ xs: -2, sm: -1, md: 0, lg: 1, xl: 2, '2xl': 3, '3xl': 4 })) {
      const size = root * ratio ** power;
      assert.equal(font.size[name].$type, 'dimension');
      assert.equal(font.size[name].$value.unit, 'px');
      assert(Math.abs(font.size[name].$value.value - size) < .0006);
      assert.equal(font['line-height'].base[name].$type, 'dimension');
      assert.equal(font['line-height'].base[name].$value.unit, 'px');
      assert(Math.abs(font['line-height'].base[name].$value.value - size * 1.6) < .0006);
      assert.equal(font['line-height'].headings[name].$type, 'dimension');
      assert.equal(font['line-height'].headings[name].$value.unit, 'px');
      assert(Math.abs(font['line-height'].headings[name].$value.value - size * 1.1) < .0006);
    }
    assert.equal(font.size.md.$value.value, root);
    assert.equal(font['line-height'].base.$value, undefined);
    assert.equal(font['line-height'].headings.$value, undefined);
    assert.equal(font.size.h1, undefined);
    assert.equal(font.leading, undefined);
  }
});

test('changing a heading assignment changes documentation without changing the reusable scale', () => {
  const before = tokens('wide');
  design.h1 = 'lg';
  try {
    const after = tokens('wide');
    assert.deepEqual(after.font.size, before.font.size);
    assert.equal(after.font.element.h1.$type, 'string');
    assert.equal(after.font.element.h1.$value, 'lg');
    assert.equal(after.font.element.body.$value, 'md');
    assert.equal(after.font.element.small.$value, 'sm');
    assert.equal(after.font.specimen.h1.$value, '30px / 33px line height');
    const css = vm.runInContext('css(design, {})', runtime);
    assert.match(css, /h1 \{ font-size: var\(--text-size-lg\); \}/);
    assert.match(css, /body \{[^}]*font-size: var\(--text-size-md\)/);
    assert.match(css, /--text-size-md: 1rem;/);
  } finally { design.h1 = 'xxxl'; }
});

test('site width is one pixel cap independent of the root size, with no blanket prose constraint', () => {
  for (const endpoint of ['narrow', 'wide']) {
    assert.equal(tokens(endpoint).layout['page-width'].$value.value, 1120);
  }
  const css = vm.runInContext('css(design, {})', runtime);
  assert.match(css, /--page-width: 1120px;/);
  assert.match(css, /\.container \{ width: 100%; max-width: var\(--page-width\)/);
  assert(!css.includes('--reading-width'));
  assert(!/\np \{ max-width:/.test(css));
});

test('Figma omits additional palette colors while keeping their assigned role values and CSS tokens', () => {
  const original = design['role-card-border'];
  design['role-card-border'] = 'sage-dark';
  try {
    for (const endpoint of ['narrow', 'wide']) {
      runtime.endpoint = endpoint;
      const result = vm.runInContext("tokenTree(design, { 'greyscale-900': '#000000', sage: '#AFC6B5', 'sage-dark': '#65806D', 'golden-ochre': '#C89B4A' }, endpoint)", runtime);
      assert.equal(result.palette.sage, undefined);
      assert.equal(result.palette['sage-dark'], undefined);
      assert.equal(result.palette.golden, undefined);
      assert.equal(result.palette['golden-ochre'], undefined);
      assert.equal(result.palette.greyscale['900'].$value.hex, '#000000');
      assert.equal(result.effect['border-color'].$value.hex, '#65806D');
      assert.equal(result.color.component['card-border'].$value.hex, '#65806D');
    }
    assert.match(vm.runInContext("css(design, { 'sage-dark': '#65806D' })", runtime), /--sage-dark: #65806D;/);
  } finally { design['role-card-border'] = original; }
});
