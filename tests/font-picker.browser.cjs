const { chromium, webkit } = require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const results=[];
 for(const channel of ['msedge','chrome','webkit']){
 const browser=await (channel === 'webkit' ? webkit.launch({headless:true}) : chromium.launch({channel,headless:true}));
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/fonts.json',route=>route.abort());
 await page.goto(process.env.DESIGN_FORM_URL || 'http://127.0.0.1:4174/project-4.html');await page.waitForSelector('#scale-values tr');
 const input=page.locator('#headingFont'),list=page.locator('#headingFont-suggestions');
 await input.fill('play');assert(await list.locator('[role=option]').count()>0);assert((await list.innerText()).toLowerCase().includes('playfair'));
 await input.pressSequentially('fair');assert.equal((await list.locator('[role=option]').allTextContents()).some(s=>!s.toLowerCase().includes('playfair')),false);
 const keyboardChoice=await list.locator('[role=option]').first().innerText();await input.press('ArrowDown');const option=await input.getAttribute('aria-activedescendant');assert(option);assert.equal(await page.locator('#'+option).getAttribute('aria-selected'),'true');
 await input.press('Enter');assert.equal(await input.getAttribute('aria-expanded'),'false');assert.equal(await input.inputValue(),keyboardChoice);
 assert.equal(await page.evaluate(()=>JSON.parse(files['Wide.tokens.json']).font.family.heading.$value),keyboardChoice);
 await input.fill('zzzznomatchingfont');assert(await page.locator('.font-picker-status').filter({hasText:'No matching fonts'}).isVisible());assert.equal(await list.locator('[role=option]').count(),0);
 await input.press('Escape');assert.equal(await input.getAttribute('aria-expanded'),'false');
 await input.fill('lato');await list.getByRole('option',{name:'Lato',exact:true}).click();assert.equal(await input.inputValue(),'Lato');assert.equal(await input.getAttribute('aria-expanded'),'false');
 assert.equal(await page.evaluate(()=>JSON.parse(files['Narrow.tokens.json']).font.family.heading.$value),'Lato');assert((await page.evaluate(()=>files['tokens.css'])).includes('--headings-family: "Lato"'));
 const body=page.locator('#bodyFont');await body.fill('source sans');assert(await page.locator('#bodyFont-suggestions').getByRole('option',{name:'Source Sans 3',exact:true}).isVisible());assert.equal(await input.getAttribute('aria-expanded'),'false');
 await body.press('ArrowUp');await body.press('Enter');assert((await body.inputValue()).startsWith('Source Sans'));
 await body.fill('');assert.equal(await page.locator('#bodyFont-suggestions [role=option]').count(),30);
 await body.press('Tab');assert.equal(await body.getAttribute('aria-expanded'),'false');
 await body.fill('noto sans');await page.locator('#headingWeight').click();assert.equal(await body.getAttribute('aria-expanded'),'false');
 await body.fill('source sans');await page.evaluate(()=>{window.fontCatalog=[...window.fontCatalog,'Source Sans Test'];window.dispatchEvent(new Event('fontcatalogready'));});assert(await page.locator('#bodyFont-suggestions').getByRole('option',{name:'Source Sans Test',exact:true}).isVisible());
 await page.setViewportSize({width:390,height:844});await body.fill('source sans');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('#bodyFont-suggestions').getByRole('option',{name:'Source Sans 3',exact:true}).click();
 assert.equal(await body.inputValue(),'Source Sans 3');assert.equal(await page.locator('#headingFont').inputValue(),'Lato');
 assert.deepEqual(errors,[]);await page.setViewportSize({width:1440,height:1000});await input.fill('sans');await input.scrollIntoViewIfNeeded();if (process.env.FONT_PICKER_SCREENSHOT_DIR) await page.screenshot({path:require('node:path').join(process.env.FONT_PICKER_SCREENSHOT_DIR,'font-picker-'+channel+'.png')});
 results.push({browser:channel,status:'passed',checks:'live filtering, keyboard selection, pointer selection, no matches, Escape, Tab, blur, async catalog refresh, mobile width, CSS/JSON export, offline catalog'});
 }finally{await browser.close();}
 }
 console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;});
