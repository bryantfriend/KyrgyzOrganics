import assert from 'node:assert/strict';
import registry from '../ICF/engine/intentRegistry.js';
import pipeline from '../ICF/engine/pipeline.js';
import {createUploadSaaelArtworkIntent} from '../ICF/Intents/UploadSaaelArtworkIntent.js';
registry.registerIntent('UploadSaaelArtworkIntent',createUploadSaaelArtworkIntent);
let uploads=0;
async function upload(claims,file={type:'image/png',size:100},uid='saikal'){
 const created=registry.createIntent('UploadSaaelArtworkIntent',{actor:{id:'saikal'},file,repository:{loadIdentity:async()=>({uid,claims}),upload:async()=>{uploads++;return 'https://example.org/art.png';}}});
 return pipeline.run(created.intent);
}
const claims={role:'admin',companyId:'saael-s'};
const result=await upload(claims);assert.equal(result.ok,true);assert.equal(result.data,'https://example.org/art.png');assert.equal(uploads,1);
assert.equal(result.meta.pipelineTrace.length,6);
for(const denied of [{role:'admin',companyId:'other'},{role:'customer',companyId:'saael-s'},undefined])assert.equal((await upload(denied)).ok,false);
assert.equal((await upload(claims,{type:'image/svg+xml',size:100})).ok,false);
assert.equal((await upload(claims,{type:'image/png',size:5*1024*1024})).ok,false);
assert.equal((await upload(claims,{type:'image/png',size:0})).ok,false);
assert.equal((await upload(claims,{type:'image/png',size:100},'other')).ok,false);
assert.equal(uploads,1);
console.log('PASS: artwork upload returns image URL through all six stages; rejected identities and unsafe files do not upload.');
