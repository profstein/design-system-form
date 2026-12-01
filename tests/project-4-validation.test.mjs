import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const project = await readFile(new URL('../project-4.js', import.meta.url), 'utf8');
const markdown = await readFile(new URL('../project-4-markdown.js', import.meta.url), 'utf8');
const runtime = vm.createContext({ window: {} });
vm.runInContext(project.slice(0, project.indexOf('\ncreateRoleFields();')), runtime);
vm.runInContext(markdown, runtime);
function problems(colors) {
  runtime.colors = colors;
  return JSON.parse(JSON.stringify(vm.runInContext('additionalColorProblems(colors)', runtime)));
}

test('additional-color errors identify the row and field that needs correction', () => {
  const errors = problems([{ name: 'valid-color', value: '#bad' }, { name: 'bad name', value: '#123456' }]);
  assert.deepEqual(errors.map(({ index, key }) => ({ index, key })), [{ index: 0, key: 'value' }, { index: 1, key: 'name' }]);
  assert.match(errors[0].message, /six hexadecimal digits/);
  assert.equal(errors[1].message, 'Start the color name with a letter and use only letters, numbers, and hyphens with no spaces.');
});

test('duplicate and reserved names identify the name field, while valid colors pass', () => {
  const errors = problems([{ name: 'custom', value: '#123456' }, { name: 'CUSTOM', value: '#654321' }, { name: 'primary-100', value: '#FFFFFF' }]);
  assert.deepEqual(errors.map(({ index, key }) => ({ index, key })), [{ index: 1, key: 'name' }, { index: 2, key: 'name' }]);
  assert.deepEqual(problems([{ name: 'custom', value: '#123456' }]), []);
});

test('imports reject the same malformed additional colors that the form reports', () => {
  runtime.colors = [{ name: 'custom', value: '#bad' }];
  assert.throws(() => vm.runInContext('validateAdditionalColors(colors)', runtime), /six hexadecimal digits/);
});
