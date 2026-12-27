const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1080}});
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
 await page.goto('http://127.0.0.1:19824/prototype/');
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 const shot=async name=>{await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.evaluate(()=>document.getElementById('toasts').replaceChildren());await page.screenshot({path:path.join(__dirname,name+'.png'),fullPage:true});};
 const nav=async name=>{await page.locator(`.bottom-nav [data-tab="${name}"]`).click();};
 const act=async name=>{await page.locator(`[data-action="${name}"]`).click();};
 await shot('desktop-play');
 // Capture real alpha of the generated cutout without editing the image.
 const alpha=await page.evaluate(async()=>{const image=document.querySelector('.mascot');const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const x=c.getContext('2d');x.drawImage(image,0,0);return [...x.getImageData(0,0,1,1).data];});
 assert.equal((await state()).seeds,240);
 await page.locator('[data-action="gift"][data-day="0"]').click();
 assert.equal((await state()).spins,23);
 assert.equal(await page.locator('[data-action="gift"][data-day="0"]').isDisabled(),true);
 await act('odds'); assert.equal(await page.locator('[role="dialog"]').count(),1);await page.keyboard.press('Escape');
 // Deterministic outcomes verify each payout tier, one charge per spin, and no double-click re-entry.
 for(const [rolls,payout] of [[[0,0,0],100],[[0,0,.3],30],[[0,.3,.6],5]]){
  const before=await state();
  await page.evaluate(values=>{const random=Math.random;let i=0;Math.random=()=>i<values.length?values[i++]:random();},rolls);
  await page.locator('#spin').click();
  assert.equal(await page.locator('#spin').isDisabled(),true);
  await page.evaluate(()=>window.advanceTime(1800));
  const after=await state();assert.equal(after.seeds,before.seeds+payout);assert.equal(after.spins,before.spins-1);assert.equal(after.lastPayout,payout);
 }
 await shot('desktop-after-spin');
 await nav('tasks');await shot('desktop-tasks');
 await page.locator('[data-action="task"][data-id="spin3"]').click();
 await page.locator('[data-action="task"][data-id="win2"]').click();
 assert.equal((await state()).claimedTasks.length,2);
 await nav('rewards');await shot('desktop-rewards');
 await page.locator('[data-action="redeem"][data-id="bread"]').click();
 const before=(await state()).seeds;
 await shot('redeem-dialog');await act('confirm-redeem');
 assert.equal((await state()).seeds,before-180);assert.equal((await state()).coupons.length,1);
 await act('coupon');await shot('coupon-dialog');await act('use-coupon');assert.equal((await state()).coupons[0].used,true);
 await nav('hamster');await page.locator('#hamster-name').fill('Peaches');
 await page.locator('[data-action="theme"][data-theme="peach"]').click();await act('save-hamster');
 assert.deepEqual((await state()).hamster,{name:'Peaches',theme:'peach'});
 await shot('desktop-hamster');await page.reload();assert.equal((await state()).hamster.name,'Peaches');assert.equal((await state()).coupons[0].used,true);
 await nav('tasks');await page.locator('[data-action="task"][data-id="style"]').click();await page.locator('[data-action="task"][data-id="visit"]').click();assert.equal((await state()).claimedTasks.length,4);
 await page.setViewportSize({width:390,height:844});
 for(const name of ['play','rewards','tasks','hamster']){await nav(name);await shot('mobile-'+name);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${name} overflows`);if(name==='play')assert.ok(await page.locator('#spin').evaluate(el=>el.getBoundingClientRect().bottom<innerHeight-90),'spin button must be above mobile nav');}
 await act('refill');const refilled=(await state()).spins;assert.ok(refilled>=20);
 await act('reset');await act('confirm-reset');assert.equal((await state()).seeds,240);assert.equal((await state()).spins,20);assert.equal((await state()).coupons.length,0);
 for(let i=0;i<7;i++)await page.locator(`[data-action="gift"][data-day="${i}"]`).click();
 assert.equal((await state()).spins,83);assert.equal((await state()).claimedDays.length,7);
 // Zero-spin refill and insufficient-seed shop state.
 await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('lucky-hamster-prototype-v1'));data.spins=0;data.seeds=0;localStorage.setItem('lucky-hamster-prototype-v1',JSON.stringify(data));});await page.reload();await act('spin');assert.equal((await state()).spins,20);
 await nav('rewards');assert.equal(await page.locator('[data-action="redeem"]:disabled').count(),4);
 await page.setViewportSize({width:320,height:740});await shot('small-mobile-rewards');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 const report={result:'PASS',checks:['three payout tiers','spin charge','spin lock','daily gifts and duplicate protection','four tasks','redemption and seed charge','coupon use','customization','refresh persistence','refill','reset','zero balance','390px and 320px layout','all images load','no browser errors'],mascotCornerRGBA:alpha,errors};
 fs.writeFileSync(path.join(__dirname,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
