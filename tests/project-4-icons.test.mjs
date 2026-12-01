import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../project-4.js', import.meta.url), 'utf8');
const runtime = vm.createContext({ window: {} });
vm.runInContext(source.slice(0, source.indexOf('\ncreateRoleFields();')), runtime);
function migrate(fields) {
  runtime.fields = structuredClone(fields);
  return vm.runInContext('migrateIconFields(fields)', runtime);
}

test('legacy combined icon sources become separate names and URLs', () => {
  for (const source of ['Bootstrap Icons https://icons.getbootstrap.com/', 'Bootstrap Icons (https://icons.getbootstrap.com/)']) {
    const fields = migrate({ iconSource: source });
    assert.equal(fields.iconName, 'Bootstrap Icons');
    assert.equal(fields.iconUrl, 'https://icons.getbootstrap.com/');
    assert(!Object.hasOwn(fields, 'iconSource'));
  }
});

test('name-only and URL-only legacy values survive migration', () => {
  assert.deepEqual(migrate({ iconSource: 'My icon collection' }), { iconName: 'My icon collection', iconUrl: '' });
  assert.deepEqual(migrate({ iconSource: 'https://example.org/icons' }), { iconName: '', iconUrl: 'https://example.org/icons' });
});

test('modern icon choices take precedence over a stale combined field', () => {
  const fields = migrate({ iconLibrary: 'other', iconName: 'Custom set', iconUrl: 'https://example.org/custom', iconSource: 'Old set https://example.org/old' });
  assert.equal(fields.iconLibrary, 'other');
  assert.equal(fields.iconName, 'Custom set');
  assert.equal(fields.iconUrl, 'https://example.org/custom');
  assert(!Object.hasOwn(fields, 'iconSource'));
});
