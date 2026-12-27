const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const site = 'https://oa-kyrgyz-organic.web.app';
const stage = process.argv.includes('--stage');

(async () => {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const errors = [];
  async function visit(phone) {
    const page = await browser.newPage(phone ?
      {viewport:{width:390,height:844},isMobile:true,hasTouch:true} :
      {viewport:{width:1060,height:700}});
    page.setDefaultTimeout(35000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => {
      if (['error','warning'].includes(msg.type())) console.log(msg.text().split('?')[0].slice(0,170));
    });
    if (stage) await page.route(site+'/storefront/brands/saael/museum*.js*', route => {
      const file = path.basename(new URL(route.request().url()).pathname);
      return route.fulfill({path:path.resolve(__dirname,'../../storefront/brands/saael',file)});
    });
    await page.goto(site+'/saael-s#museum',{waitUntil:'domcontentloaded'});
    await page.locator('#picker').waitFor();
    return page;
  }
  async function enter(p, name, shade, hat) {
    if (name) {
      await p.locator('#nickname').fill(name);
      await p.locator('#nickname').press('End');
      await p.locator('#nickname').press('w');
      await p.locator('#nickname').press('Backspace');
      assert.equal(await p.locator('#nickname').inputValue(),name);
      await p.locator('#swatches [title="'+shade+'"]').click();
      await p.locator('#hats button').filter({hasText:hat}).click();
      await shot(p,'picker-'+hat);
    }
    await p.locator('#apply').click();
    await p.locator('#picker').waitFor({state:'hidden'});
  }
  const count = async (p, n) => {
    await p.locator('#count').filter({hasText:new RegExp('^'+n+' here$')}).waitFor();
    console.log(await p.locator('#count').textContent());
  };
  const shot = (p, name) => p.screenshot({path:'output/playwright/museum-'+name+'.jpg',quality:90});
  try {
    const a = await visit(false);
    await enter(a,'Айдана','Rose','Crown');
    await count(a, 1);
    // Keep public chat empty. The emulator test covers sending and receiving.
    await a.locator('#chatToggle').click();
    await a.locator('#message').pressSequentially('wasd');
    assert.equal(await a.locator('#message').inputValue(),'wasd');
    assert.ok(await a.locator('#send').isEnabled());
    await a.locator('#message').fill('');
    await a.keyboard.press('Escape');
    await a.locator('#chat').waitFor({state:'hidden'});
    const b = await visit(true);
    await b.locator('#nickname').fill('<>');
    await b.locator('#apply').click();
    assert.ok(await b.locator('#picker').isVisible());
    await count(a,1);
    await enter(b,'Mina','Jade','Cat');
    await Promise.all([count(a, 2), count(b, 2)]);
    await b.locator('#chatToggle').tap();
    await b.locator('#message').fill('Салам');
    assert.ok(await b.locator('#send').isEnabled());
    await b.locator('#message').fill('');
    await b.locator('#chatClose').tap();
    await a.locator('#visitors').click();
    await b.locator('#visitors').click();
    const names = async p => p.locator('.person').evaluateAll(rows => rows.map(el=>el.childNodes[1].textContent));
    const first = await names(a);
    console.log('Visitors',first);
    assert.deepEqual(first,['Айдана','Mina']);
    assert.deepEqual(first,(await names(b)).reverse());
    assert.equal(await a.locator('.person:last-child .portrait').getAttribute('data-hat'),'Cat');
    assert.equal(await b.locator('.person:last-child .portrait').getAttribute('data-hat'),'Crown');
    await shot(a,'desktop');
    await shot(b,'mobile');
    await b.locator('.person:last-child').click();
    await b.waitForTimeout(1200);
    await shot(b,'find');
    await a.locator('.person:first-child').click();
    await enter(a,'Aydana','Lilac','Bloom');
    await b.locator('.person:last-child').filter({hasText:'Aydana'}).waitFor({state:'attached'});
    assert.equal(await b.locator('.person:last-child .portrait').getAttribute('data-hat'),'Bloom');
    assert.equal(await b.locator('.person:last-child').evaluate(row=>row.style.getPropertyValue('--cloak')),'#b799ff');
    await shot(b,'edited');
    await a.keyboard.down('d');
    await a.waitForTimeout(800);
    await a.keyboard.up('d');
    await b.waitForTimeout(1000);
    await shot(b,'walking');
    await a.locator('#next').click();
    await a.locator('#inspect').click();
    await a.locator('#back').click();
    await b.waitForTimeout(1250);
    await shot(b,'after-jump');
    await b.locator('#exit').click();
    await count(a,1);
    await b.locator('[data-tour]').click();
    await b.locator('#picker').waitFor();
    assert.equal(await b.locator('#nickname').inputValue(),'Mina');
    assert.equal(await b.locator('#hats [aria-pressed=true]').textContent(),'Cat');
    await enter(b);
    await count(a,2);
    if (stage) {
      await b.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      await count(a,1);
      await b.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      await count(a,2);
      const c = await visit(true);
      await enter(c);
      await Promise.all([count(a,3),count(b,3),count(c,3)]);
      await c.close();
      await count(a,2);
    }
    await b.close();
    await count(a,1);
    await a.locator('#exit').click();
    assert.deepEqual(errors,[]);
    console.log('PASS',stage?'staged':'live');
  } catch (err) {
    for (const ctx of browser.contexts()) for (const p of ctx.pages()) {
      console.log((await p.locator('body').innerText()).slice(0,160), await p.locator('#count').allTextContents());
    }
    console.error(errors);
    throw err;
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
