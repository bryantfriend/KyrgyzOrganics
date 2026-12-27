const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
(async()=>{
 const report=[];
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  for(const width of [320,393]){
   const page=await browser.newPage({viewport:{width,height:650}});const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
   await page.goto('http://127.0.0.1:19824/prototype/');await page.evaluate(()=>readyImages);
   for(const [rolls,mood] of [[[0,.3,.6],'small'],[[0,0,.3],'pair'],[[0,0,0],'jackpot']]){
    const baseline=await page.evaluate(values=>{
     window.referenceMascot=document.querySelector('.reel-mascot .mascot');
     window.sceneGeometry=()=>['.machine-card','.machine','.reel-mascot','.reel-mascot .mascot','#spin'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
     const random=Math.random;let i=0;Math.random=()=>i<values.length?values[i++]:random();return sceneGeometry();
    },rolls);
    await page.locator('#spin').click();
    const samples=await page.evaluate(async()=>{const result=[];for(let i=0;i<45;i++){await new Promise(requestAnimationFrame);result.push(sceneGeometry());if(!JSON.parse(render_game_to_text()).spinning)break;}return result;});
    for(const sample of samples)for(let i=0;i<sample.length;i++)for(let k=0;k<4;k++)assert.ok(Math.abs(sample[i][k]-baseline[i][k])<.6,`${engine} ${width} ${mood}: geometry moved for element ${i}, coordinate ${k}: ${sample[i][k]} vs ${baseline[i][k]}`);
    assert.ok(await page.evaluate(()=>referenceMascot===document.querySelector('.reel-mascot .mascot')),'mascot must not remount');
    await page.evaluate(()=>{if(JSON.parse(render_game_to_text()).spinning)advanceTime(1800);});
    const result=await page.evaluate(()=>JSON.parse(render_game_to_text()));assert.equal(result.reaction,mood);
    await page.waitForFunction(()=>document.querySelector('.reel-mascot .mascot').complete);
    assert.equal(await page.locator('.reel-mascot').getAttribute('data-reaction'),mood);
    const after=await page.evaluate(()=>sceneGeometry());for(let i=0;i<after.length;i++)for(let k=0;k<4;k++)assert.ok(Math.abs(after[i][k]-baseline[i][k])<.6,'result must not resize scene');
    if(width===393)await page.screenshot({path:path.join(__dirname,`reaction-${engine}-${mood}.png`)});
    await page.waitForTimeout(2700);assert.equal(await page.evaluate(()=>JSON.parse(render_game_to_text()).reaction),'normal');
    assert.equal(await page.locator('.reel-mascot').getAttribute('data-reaction'),'normal');
    report.push({engine,width,reaction:mood,framesMeasured:samples.length,geometry:'stable',reset:'normal after 2.5 seconds'});
   }
   // Start a fresh spin while a reaction is still active: old reset timer cannot interfere.
   await page.locator('#spin').click();await page.evaluate(()=>{if(JSON.parse(render_game_to_text()).spinning)advanceTime(1800);});
   await page.locator('#spin').click();assert.equal(await page.evaluate(()=>JSON.parse(render_game_to_text()).reaction),'normal');
   await page.evaluate(()=>{if(JSON.parse(render_game_to_text()).spinning)advanceTime(1800);});await page.evaluate(()=>advanceTime(2600));
   assert.equal(await page.evaluate(()=>JSON.parse(render_game_to_text()).reaction),'normal');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.deepEqual(errors,[]);await page.close();console.log(engine,width,'PASS');
  }
  await browser.close();
 }
 fs.writeFileSync(path.join(__dirname,'spin-stability-report.json'),JSON.stringify(report,null,2));console.log('All spin stability and reaction timing checks passed.');
})().catch(e=>{console.error(e);process.exit(1);});
