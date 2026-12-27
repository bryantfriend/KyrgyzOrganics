import assert from 'node:assert/strict';
import pipeline from '../ICF/engine/pipeline.js';
import registry from '../ICF/engine/intentRegistry.js';
import { createSaveSaaelSettingsIntent } from '../ICF/Intents/SaveSaaelSettingsIntent.js';
import { resolveSaaelContent } from '../storefront/brands/saael/content.js';
import { validateSaaelContent } from '../storefront/brands/saael/validation.js';
const content=resolveSaaelContent({logoUrl:'https://example.org/logo.jpg',artworks:[]});
assert.deepEqual(validateSaaelContent(content),[]);
const painting={title:'Lake',caption:'Oil',imageUrl:'https://example.org/lake.jpg'};
for(const flags of [{},{inShop:true,inMuseum:false,salePrice:2400},{inShop:false,inMuseum:true,salePrice:null}]){
 assert.deepEqual(validateSaaelContent({...content,artworks:[{...painting,...flags}]}),[]);
}
for(const flags of [{inShop:'yes'},{inMuseum:0},{salePrice:-5}]){
 assert.ok(validateSaaelContent({...content,artworks:[{...painting,...flags}]}).length);
}
assert.equal(resolveSaaelContent({services:[]}).services.length,0);
assert.equal(resolveSaaelContent({destinations:[{id:'library',title:'Custom title',color:'invalid'}]}).destinations[0].title,'Custom title');
assert.equal(resolveSaaelContent({destinations:[{id:'library',color:'invalid'}]}).destinations[0].color,'#9860ba');
registry.registerIntent('SaveSaaelSettingsIntent',createSaveSaaelSettingsIntent);
let writes=0;
async function execute(role,settings=content,uid='saikal',companyId='saael-s',signed=true) {
 const options={actor:{id:'saikal',role:'admin'},config:{companyId:'saael-s',content:{saael:settings}},repository:{loadIdentity:async()=>({uid,role,claims:signed?{role,companyId}:undefined}),save:async()=>{writes++;}}};
 const created=registry.createIntent('SaveSaaelSettingsIntent',options);assert.equal(created.ok,true);
 return pipeline.run(created.intent);
}
const valid=await execute('owner');assert.equal(valid.ok,true);assert.equal(writes,1);
assert.deepEqual(valid.meta.pipelineTrace.map(item=>item.stageName||item.stage),['Validate','Normalize','AddContext','Authorize','Process','Emit']);
assert.equal((await execute('customer')).ok,false);assert.equal(writes,1);
assert.equal((await execute('owner',content,'different-user')).ok,false);assert.equal(writes,1);
assert.equal((await execute('owner',{...content,logoUrl:'javascript:alert(1)'})).ok,false);assert.equal(writes,1);
assert.equal((await execute('owner',{...content,services:[{id:'duplicate',title:'First',description:'',details:'',sample:true},{id:'duplicate',title:'Second',description:'',details:'',sample:true}]})).ok,false);assert.equal(writes,1);
assert.equal((await execute('owner',content,'saikal','other-store')).ok,false);
assert.equal((await execute('owner',content,'saikal','saael-s',false)).ok,false);
assert.equal((await execute('marketing')).ok,true);
assert.equal((await execute('superadmin',content,'saikal','other-store')).ok,true);
console.log('SaaEl checks passed: six-stage save, verified identity, rejected unauthorized/invalid writes, saved empty content and configurable defaults.');
