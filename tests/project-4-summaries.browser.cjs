const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  for (const channel of ['msedge', 'webkit']) {
    const browser = await (channel === 'webkit' ? webkit.launch() : chromium.launch({ channel }));
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
      await page.goto(process.env.DESIGN_FORM_URL || 'http://127.0.0.1:4174/project-4.html');
      await page.waitForSelector('#scale-values tr');
      const body = () => page.evaluate(() => documentBody(snapshot()));
      assert.equal((await body()).includes('- '), false);
      for (const field of ['colorDescription', 'typeDescription', 'layoutDescription', 'elevationDescription']) {
        const textarea = page.locator('#' + field);
        await textarea.fill('My own description.');
        await page.locator(`[data-add-summary="${field}"]`).click();
        const value = await textarea.inputValue();
        assert(value.startsWith('My own description.\n\n- '));
        assert((await body()).includes(value));
      }
      const type = page.locator('#typeDescription');
      const originalType = await type.inputValue();
      const root = page.locator('#rootSize');
      await root.fill('18');
      assert.equal(await type.inputValue(), originalType);
      await type.fill('My revised description.');
      await page.locator('[data-add-summary="typeDescription"]').click();
      assert.match(await type.inputValue(), /18px html base size/);
      await type.fill('A completely custom description.');
      const md = await page.evaluate(() => files['design.md']);
      await page.locator('#reset-design').click();
      await page.setInputFiles('#import-file', { name: 'design.md', mimeType: 'text/markdown', buffer: Buffer.from(md + '\n## My custom section\n\nKeep this extra section and its list.\n\n- Custom rule\n') });
      await page.waitForFunction(() => document.querySelector('#restore-status').textContent === 'design choices imported');
      assert.equal(await type.inputValue(), 'A completely custom description.');
      const importedColor = await page.locator('#colorDescription').inputValue();
      await root.fill('20');
      assert.equal(await type.inputValue(), 'A completely custom description.');
      assert.equal(await page.locator('#colorDescription').inputValue(), importedColor);
      assert((await body()).includes('## My custom section\n\nKeep this extra section and its list.\n\n- Custom rule'));
      await page.locator('[data-add-summary="typeDescription"]').click();
      assert.match(await type.inputValue(), /^A completely custom description\.\n\n- /);
      assert.match(await type.inputValue(), /20px html base size/);
      await page.reload();
      assert.match(await type.inputValue(), /20px html base size/);
      assert.deepEqual(errors, []);
      console.log(`${channel}: passed optional summaries, no automatic prose, editing, import, custom sections, and cookie restore`);
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
