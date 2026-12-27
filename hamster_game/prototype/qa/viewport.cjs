const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 for(const [name,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  const page=await browser.newPage();
  for(const [width,height] of [[393,650],[390,600],[375,560],[320,568],[430,730],[1440,1000]]){
   await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:19824/prototype/');
   await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
   const layout=await page.evaluate(()=>({spin:document.querySelector('#spin').getBoundingClientRect().toJSON(),nav:document.querySelector('.bottom-nav').getBoundingClientRect().toJSON(),stage:document.querySelector('.reel-mascot').getBoundingClientRect().toJSON(),machine:document.querySelector('.machine').getBoundingClientRect().toJSON(),scroll:scrollY,overflow:document.documentElement.scrollWidth>innerWidth}));
   assert.equal(layout.scroll,0);assert.equal(layout.overflow,false);
   assert.ok(layout.spin.bottom+6<layout.nav.top,`${name} ${width}x${height}: spin ${layout.spin.bottom}, nav ${layout.nav.top}`);
   assert.ok(Math.abs(layout.stage.bottom-layout.machine.top)<2,'Mascot should sit immediately above reels');
   await page.screenshot({path:path.join(__dirname,`compact-${name}-${width}x${height}.png`)});
   console.log(`${name} ${width}x${height}: spin bottom ${layout.spin.bottom}, navigation top ${layout.nav.top}: PASS`);
  }
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exit(1);});
