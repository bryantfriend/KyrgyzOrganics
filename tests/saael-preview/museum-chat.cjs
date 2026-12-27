// Run via firebase emulators:exec --project demo-saael --only auth,database.
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../..');
const {FIREBASE_AUTH_EMULATOR_HOST:auth,FIREBASE_DATABASE_EMULATOR_HOST:db} = process.env;
assert.ok(auth && db,'Run with local Auth and Database emulators');

(async()=>{
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const server = require('node:http').createServer((req,res)=>{
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(fs.readFileSync(path.join(__dirname,'index.html')));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const errors = [];
  const shot = (page,file) => page.screenshot({path:path.resolve(root,'../output/playwright/museum-chat-'+file+'.jpg'),quality:93});
  const pages = [];
  async function visitor(name,phone) {
    const p = await browser.newPage(phone ? {viewport:{width:390,height:844},isMobile:true,hasTouch:true} :
      {viewport:{width:1100,height:740}});
    pages.push(p);
    p.setDefaultTimeout(14000);
    p.on('pageerror',err=>{ console.log(err.message); errors.push(err.message); });
    p.on('console',msg=>{if (['error','warning'].includes(msg.type())&&!msg.text().includes('GPU stall')) console.log(msg.text().slice(0,240));});
    await p.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin===origin && u.pathname==='/tests/saael-preview/index.html') return route.continue();
      if (u.origin!==origin) {
        if (u.hostname==='www.gstatic.com' || u.host===auth || u.host===db) return route.continue();
        return route.abort();
      }
      const file = path.resolve(root,'.'+u.pathname);
      if (!file.startsWith(root+path.sep)||!fs.existsSync(file)) return route.abort();
      if (!file.endsWith('museum-presence.js')) return route.fulfill({path:file});
      const source = fs.readFileSync(file,'utf8')
        .replace('import { initializeAuth,','import { connectAuthEmulator, initializeAuth,')
        .replace('getDatabase, ref,','connectDatabaseEmulator, getDatabase, ref,')
        .replace('getApp().options',JSON.stringify({projectId:'demo-saael',apiKey:'demo-key',appId:'demo-app'}))
        .replace(/const url = .*?;/,"const url = 'https://demo-saael-default-rtdb.firebaseio.com';")
        .replace('  const { app, auth } = session;',`
  if (!session.local) {
    connectAuthEmulator(session.auth,'http://${auth}',{disableWarnings:true});
    connectDatabaseEmulator(getDatabase(session.app,url),'${db.split(':')[0]}',${Number(db.split(':')[1])});
    session.local = true;
  }
  const { app, auth } = session;`);
      assert.ok(source.includes('connectDatabaseEmulator(getDatabase')&&!source.includes('oa-kyrgyz-organic'));
      return route.fulfill({body:source,contentType:'text/javascript'});
    });
    await p.goto(origin+'/tests/saael-preview/index.html#museum',{waitUntil:'domcontentloaded'});
    await p.locator('#nickname').fill(name);
    await p.locator('#apply').click();
    return p;
  }
  const wait = (p,selector,text) => p.locator(selector).filter({hasText:text}).last().waitFor();
  try {
    const a = await visitor('Айдана',false);
    await wait(a,'#count','1 here');
    const b = await visitor('Mina',true);
    await Promise.all([wait(a,'#count','2 here'),wait(b,'#count','2 here')]);
    await b.locator('#visitors').click();
    await b.locator('.person:last-child').click();
    await a.keyboard.press('/');
    await a.locator('#message').pressSequentially('wasd');
    assert.equal(await a.locator('#message').inputValue(),'wasd');
    await a.locator('#message').fill('  ');
    assert.ok(await a.locator('#send').isDisabled());
    const hello = 'Салам! Which painting is your favorite? 🎨';
    await a.locator('#message').fill(hello);
    await a.locator('#message').press('Enter');
    await wait(b,'.speech',hello);
    await wait(a,'.line',hello);
    assert.equal(await b.locator('#unread').innerText(),'1');
    await shot(b,'bubble');
    await b.locator('#chatToggle').click();
    await b.locator('#message').fill('I love the mountains! <3');
    await b.locator('#send').click();
    await wait(a,'.line','mountains');
    await shot(b,'phone');
    await shot(a,'desktop');
    await b.locator('#chatClose').click();
    await a.keyboard.press('Escape');
    await a.locator('#chat').waitFor({state:'hidden'});
    const x = (await b.locator('.speech').boundingBox()).x;
    await a.keyboard.down('d');
    await a.waitForTimeout(260);
    await a.keyboard.up('d');
    await b.waitForTimeout(750);
    assert.ok(Math.abs((await b.locator('.speech').boundingBox()).x-x)>5,'bubble follows walking visitor');
    await b.locator('#visitors').click();
    await b.locator('.person:last-child').click();
    await a.locator('#chatToggle').click();
    await a.locator('#message').fill('<img src=x> & hello again!');
    await a.locator('#send').click();
    await wait(b,'.speech','hello again');
    assert.equal(await b.locator('.speech img').count(),0);
    assert.equal(await b.locator('.speech').count(),1);
    await b.locator('.speech').waitFor({state:'detached',timeout:16500});
    await b.locator('#chatToggle').click();
    await wait(b,'.line','hello again');
    await b.locator('.line button').last().click();
    await a.locator('#message').fill('Muted message');
    await a.locator('#send').click();
    await wait(a,'.line','Muted message');
    await b.waitForTimeout(800);
    assert.equal(await b.locator('.speech').count(),0);
    assert.equal(await b.locator('#messages').getByText('Muted message').count(),0);
    await b.locator('.line button').last().click();
    await a.locator('#message').fill('Welcome back!');
    await a.locator('#send').click();
    await wait(b,'.line','Welcome back!');
    await a.locator('#exit').click();
    await wait(b,'#count','1 here');
    await b.locator('.speech').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('PASS: chat, speech tracking, two-way replies, text safety, expiry, mute, unmute and departure');
  } catch(e) {
    for(const [i,p] of pages.entries()) {
      await shot(p,'error'+i);
      console.log(await p.locator('#count,#chatStatus').allTextContents());
    }
    throw e;
  } finally { server.close(); await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
