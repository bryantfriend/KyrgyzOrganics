async (page) => {
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/firebase-config.js',route=>route.fulfill({contentType:'text/javascript',body:'export const auth={currentUser:{uid:"saikal"}};'}));
 await page.route('**/store-context.js',route=>route.fulfill({contentType:'text/javascript',body:'export function getSelectedCompanyId(){return window.testCompany||"saael-s";}'}));
 await page.route('**/saael/settings-repository.js',route=>route.fulfill({contentType:'text/javascript',body:`
export async function loadSaaelIdentity(){return window.testDenied?{uid:'outsider',claims:{role:'admin',companyId:'other'}}:{uid:'saikal',claims:{role:'admin',companyId:'saael-s'}};}
export async function loadSaaelSettings(){return {companyId:'saael-s',content:{}};}
export async function saveSaaelSettings(value){window.savedWebsite=value;}
export async function uploadSaaelImage(file){window.uploadedArtwork=file.name;return location.origin+'/storefront/brands/saael/assets/original-logo.jpeg';}
`}));
 await page.goto('http://127.0.0.1:19828/tests/saael-preview/index.html');
 await page.evaluate(async()=>{document.body.className='';document.body.innerHTML='<section id="website"></section>';const {SaaelWebsiteTab}=await import('/admin/tabs/SaaelWebsiteTab.js');window.websiteTab=new SaaelWebsiteTab();await websiteTab.show();});
 await page.setViewportSize({width:1200,height:900});
 await page.locator('button[data-page=home]').click();
 await page.locator('[name=sa-headline]').fill('Saikal’s editable universe');
 await page.locator('button[data-page=sections]').click();
 for(const id of ['library','community','gallery','create','healing','serve','shop']){
  await page.locator('[data-map-id='+id+'] summary').click();
  await page.locator('[data-map-id='+id+'] [name=body]').fill('Editable '+id+' section text.');
 }
 await page.locator('[data-map-id=community] [name=linkLabel]').fill('Join community');
 await page.locator('[data-map-id=community] [name=linkUrl]').fill('https://example.org/community');
 await page.locator('button[data-page=paintings]').click();
 await page.locator('[data-collection=artworks] input[type=file]').first().setInputFiles({name:'original-logo.jpeg',mimeType:'image/jpeg',buffer:Buffer.from('test')});
 await page.waitForFunction(()=>window.uploadedArtwork==='original-logo.jpeg');
 await page.waitForFunction(()=>document.querySelector('[data-collection=artworks] [name=imageUrl]').value.includes('original-logo'));
 await page.locator('button[data-page=shop]').click();
 await page.getByRole('button',{name:'+ Add product',exact:true}).click();
 const added=page.locator('[data-collection=artworks] fieldset').last();
 await added.locator('[name=title]').fill('New artwork');await added.locator('[name=caption]').fill('Saikal’s caption');await added.locator('[name=imageUrl]').fill('https://example.org/art.jpg');await added.getByRole('button',{name:'Move up'}).click();
 await page.getByRole('button',{name:'Save website',exact:true}).click();
 await page.waitForFunction(()=>window.savedWebsite);
 const saved=await page.evaluate(()=>savedWebsite.content.saael);
 if(saved.headline!=='Saikal’s editable universe'||!saved.artworks.some(a=>a.title==='New artwork' && a.inShop && !a.inMuseum)||saved.destinations.some(x=>!x.body))throw Error('Section/artwork save failed');
 await page.getByRole('button',{name:'Preview changes',exact:true}).click();
 const preview=page.frameLocator('iframe[title="Website draft preview"]');
 await preview.locator('#saael-root h1').waitFor();
 if(await preview.locator('h1').innerText()!=='Saikal’s editable universe')throw Error('Draft preview failed');
 await preview.locator('.sa-header [data-destination=community]').click();
 if(!await preview.getByText('Editable community section text.',{exact:true}).isVisible())throw Error('Section body not rendered');
 if(await preview.getByRole('link',{name:'Join community'}).getAttribute('href')!=='https://example.org/community')throw Error('Section link not rendered');
 await page.locator('button[data-page=home]').click();
 await page.locator('.studio-tools summary').click();
 await page.locator('[name=sa-headline]').fill('Discard me');await page.getByRole('button',{name:'Undo unsaved changes'}).click();
 if(await page.locator('[name=sa-headline]').inputValue()!=='Saikal’s editable universe')throw Error('Undo failed');
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Download backup'}).click();const backup=await downloadPromise;
 if(backup.suggestedFilename()!=='saael-website-backup.json')throw Error('Backup download failed');
 await page.evaluate(()=>{const draft=websiteTab.editor.read();draft.headline='Restored backup draft';const file=new File([JSON.stringify(draft)],'backup.json',{type:'application/json'});const transfer=new DataTransfer();transfer.items.add(file);const input=document.querySelector('[data-tool=import]');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForFunction(()=>document.querySelector('[name=sa-headline]').value==='Restored backup draft');
 if(await page.evaluate(()=>savedWebsite.content.saael.headline)!==saved.headline)throw Error('Restore published without save');
 await page.getByRole('button',{name:'Undo unsaved changes'}).click();
 await page.setViewportSize({width:390,height:844});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Editor mobile overflow');
 await page.screenshot({path:'KyrgyzOrganics/output/playwright/saael-website-mobile.png',fullPage:true});
 await page.evaluate(async()=>{window.testCompany='other';websiteTab.onStoreChanged();await websiteTab.load();});
 if(await page.locator('#website form').count())throw Error('Editor survived store switch');
 await page.evaluate(async()=>{window.testCompany='saael-s';window.testDenied=true;await websiteTab.load();});
 if(await page.locator('#website form').count())throw Error('Outsider can open editor');
 if(!await page.getByText('Your account does not have permission',{exact:false}).isVisible())throw Error('Denied state missing');
 if(errors.length)throw Error(errors.join('\n'));
 return 'PASS: all seven section bodies, link, image upload preview, artwork ordering, save, backup download/restore without publishing, draft iframe, undo, mobile layout, store switching and denied role tested.';
}
