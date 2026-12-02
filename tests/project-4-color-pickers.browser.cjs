const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const results = [];
  for (const channel of ['msedge', 'webkit']) {
    const browser = await (channel === 'webkit' ? webkit.launch({ headless: true }) : chromium.launch({ channel, headless: true }));
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
      await page.goto(process.env.DESIGN_FORM_URL || 'http://127.0.0.1:4174/project-4.html');
      await page.waitForSelector('#scale-values tr');
      await page.locator('#add-color').click();
      const text = page.locator('#extra-value-0');
      const picker = page.locator('#extra-value-0-picker');
      assert.equal(await picker.inputValue(), '#808080');
      await page.locator('#extra-name-0').fill('sage');
      await text.fill('#aFC6b5');
      assert.equal(await picker.inputValue(), '#afc6b5');
      const background = page.locator('#role-card-background');
      await background.evaluate(el => { el.closest('details').open = true; });
      const initialBackground = await background.inputValue();
      await background.selectOption('sage');
      const choose = async (value, event = 'input', index = 0) => page.locator(`#extra-value-${index}-picker`).evaluate((el, args) => {
        el.value = args.value;
        el.dispatchEvent(new Event(args.event, { bubbles: true }));
      }, { value, event });
      await choose('#123456');
      assert.equal(await text.inputValue(), '#123456');
      assert((await page.evaluate(() => files['tokens.css'])).includes('--sage: #123456;'));
      assert.equal(await background.inputValue(), 'sage');
      await page.waitForFunction(() => {
        const frame = document.querySelector('#preview');
        const card = frame.contentDocument.querySelector('.card');
        return card && frame.contentWindow.getComputedStyle(card).backgroundColor === 'rgb(18, 52, 86)';
      });
      const token = await page.evaluate(() => JSON.parse(files['Wide.tokens.json']).color.component['card-background'].$value.hex);
      assert.equal(token, '#123456');
      await choose('#fedcba', 'change');
      assert.equal(await text.inputValue(), '#FEDCBA');
      await text.fill('#bad');
      assert(await page.locator('#preview-notice').isVisible());
      assert.equal(await picker.inputValue(), '#fedcba');
      assert.equal(await text.inputValue(), '#bad');
      await choose('#00aa00');
      assert.equal(await text.inputValue(), '#00AA00');
      assert.equal(await page.locator('#preview-notice').isVisible(), false);
      await page.locator('#extra-name-0').fill('sage-green');
      assert.equal(await background.inputValue(), 'sage-green');
      const md = await page.evaluate(() => files['design.md']);
      await page.locator('#reset-design').click();
      await page.setInputFiles('#import-file', { name: 'design.md', mimeType: 'text/markdown', buffer: Buffer.from(md) });
      await page.waitForFunction(() => document.querySelector('#restore-status').textContent === 'design choices imported');
      assert.equal(await picker.inputValue(), '#00aa00');
      assert.equal(await text.inputValue(), '#00AA00');
      assert.equal(await background.inputValue(), 'sage-green');
      await page.reload();
      assert.equal(await picker.inputValue(), '#00aa00');
      assert.equal(await text.inputValue(), '#00AA00');
      await page.locator('#add-color').click();
      await choose('#a1b2c3', 'change', 1);
      assert.equal(await page.locator('#extra-value-1').inputValue(), '#A1B2C3');
      assert.equal(await picker.inputValue(), '#00aa00');
      await background.evaluate(el => { el.closest('details').open = true; });
      await background.selectOption(initialBackground);
      await page.locator('[data-remove-color="0"]').click();
      assert.equal(await picker.inputValue(), '#a1b2c3');
      assert.equal(await text.inputValue(), '#A1B2C3');
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert.equal(await picker.evaluate(el => el.getBoundingClientRect().height), await text.evaluate(el => el.getBoundingClientRect().height));
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      if (process.env.COLOR_PICKER_SCREENSHOT_DIR) await page.locator('.additional-color').screenshot({ path: require('node:path').join(process.env.COLOR_PICKER_SCREENSHOT_DIR, `additional-color-${channel}.png`) });
      assert.deepEqual(errors, []);
      results.push({ browser: channel, status: 'passed', checks: 'hex/picker sync, input/change events, role assignments, CSS/JSON/Markdown, cookie restore, malformed hex recovery, row removal, mobile layout' });
    } finally { await browser.close(); }
  }
  console.log(JSON.stringify(results));
})().catch(error => { console.error(error); process.exitCode = 1; });
