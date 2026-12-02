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
      const tokens = () => page.evaluate(() => ['Narrow', 'Wide'].map(mode => JSON.parse(files[mode + '.tokens.json']).effect));
      const dimensions = effect => ['shadow-position-x', 'shadow-position-y', 'shadow-blur', 'shadow-spread'].map(key => {
        assert.equal(effect[key].$value.unit, 'px');
        return effect[key].$value.value;
      });
      let effects = await tokens();
      assert.deepEqual(dimensions(effects[0]), [0,0,0,0]);
      assert.equal(effects[0]['shadow-alpha'].$value, 0);
      await page.locator('#useShadow').check();
      for (const [preset, values, hex, alpha] of [
        ['light', [0,8,24,0], '#959DA5', 20],
        ['medium', [0,5,15,0], '#000000', 35],
        ['heavy', [0,20,30,-10], '#26394D', 100]
      ]) {
        await page.locator('#shadowPreset').selectOption(preset);
        for (const effect of await tokens()) {
          assert.deepEqual(dimensions(effect), values);
          assert.equal(effect['shadow-color'].$value.hex, hex);
          assert.equal(effect['shadow-color'].$value.alpha, alpha / 100);
          assert.equal(effect['shadow-alpha'].$value, alpha);
        }
      }
      const custom = page.locator('#shadowValue');
      await custom.fill('box-shadow: rgba(20, 40, 60, 0.25) -2px 3px 8px -4px, 0 0 20px red;');
      effects = await tokens();
      assert.deepEqual(dimensions(effects[0]), [-2,3,8,-4]);
      assert.equal(effects[0]['shadow-color'].$value.hex, '#14283C');
      assert.equal(effects[0]['shadow-alpha'].$value, 25);
      assert.match(effects[0]['shadow-blur'].$description, /additional shadows omitted/);
      assert.match(await page.evaluate(() => files['tokens.css']), /0 0 20px red/);
      await page.locator('#rootSize').fill('16');
      await page.locator('#wideRootSize').fill('20');
      await custom.fill('calc(1rem + 2px) -.5em 2rem var(--space-2) hsl(120 100% 25% / 40%)');
      effects = await tokens();
      assert.deepEqual(dimensions(effects[0]), [18,-8,32,8]);
      assert.deepEqual(dimensions(effects[1]), [22,-10,40,10]);
      assert.equal(effects[0]['shadow-color'].$value.hex, '#008000');
      assert.equal(effects[0]['shadow-alpha'].$value, 40);
      await custom.fill('inset 1px 2px 3px blue');
      assert.match((await tokens())[0]['shadow-blur'].$description, /inset approximated/);
      await custom.fill('1px 2px');
      assert.deepEqual(dimensions((await tokens())[0]), [1,2,0,0]);
      await custom.fill('0 1px 2px color(display-p3 1 0 0 / .3)');
      assert.equal((await tokens())[0]['shadow-alpha'].$value, 30);
      await custom.fill('none');
      assert.equal((await tokens())[0]['shadow-color'].$value.alpha, 0);
      await custom.fill('0 8px 24px #12345680');
      const md = await page.evaluate(() => files['design.md']);
      await page.locator('#reset-design').click();
      await page.setInputFiles('#import-file', { name: 'design.md', mimeType: 'text/markdown', buffer: Buffer.from(md) });
      await page.waitForFunction(() => document.querySelector('#restore-status').textContent === 'design choices imported');
      assert.equal((await tokens())[0]['shadow-color'].$value.hex, '#123456');
      await page.locator('#useShadow').uncheck();
      assert.equal((await tokens())[0]['shadow-color'].$value.alpha, 0);
      assert.equal(await page.locator('iframe[title="Shadow token calculation"]').count(), 1);
      assert.deepEqual(errors, []);
      console.log(`${channel}: passed preset/custom shadow exports, endpoints, colors/alpha, layers, inset, disabled state, and Markdown import`);
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
