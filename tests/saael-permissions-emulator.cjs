const assert=require('node:assert/strict');
const project='demo-saael';
function token(uid,claims={}) {const now=Math.floor(Date.now()/1000);return [Buffer.from(JSON.stringify({alg:'none',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({aud:project,iss:'https://securetoken.google.com/'+project,sub:uid,user_id:uid,iat:now,exp:now+3600,auth_time:now,firebase:{sign_in_provider:'custom'},...claims})).toString('base64url'),''].join('.');}
const identities={owner:token('owner',{role:'admin',companyId:'saael-s'}),manager:token('manager',{role:'manager',companyId:'saael-s'}),marketing:token('marketing',{role:'marketing',companyId:'saael-s'}),super:token('super',{role:'superadmin'}),other:token('other',{role:'admin',companyId:'other-store'}),customer:token('customer',{role:'customer',companyId:'saael-s'}),spoof:token('spoof'),anonymous:null};
const docUrl='http://127.0.0.1:8087/v1/projects/'+project+'/databases/(default)/documents/';
async function write(path,auth,fields){return fetch(docUrl+path,{method:'PATCH',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify({fields})});}
async function main(){
 let response=await write('users/spoof','owner',{role:{stringValue:'admin'},companyId:{stringValue:'saael-s'}});assert.equal(response.ok,true,await response.text());
 for(const [name,auth] of Object.entries(identities)){
  const allowed=['owner','manager','marketing','super'].includes(name);
  response=await write('storefront_configs/saael-s',auth,{companyId:{stringValue:'saael-s'},content:{mapValue:{fields:{saael:{mapValue:{fields:{headline:{stringValue:name}}}}}}}});
  assert.equal(response.ok,allowed,name+' website write: '+await response.text());
  response=await fetch('http://127.0.0.1:9197/v0/b/'+project+'.appspot.com/o?name='+encodeURIComponent('stores/saael-s/media/website/'+name+'.png'),{method:'POST',headers:{'Content-Type':'image/png',...(auth?{Authorization:'Bearer '+auth}:{})},body:Buffer.from([137,80,78,71])});
  assert.equal(response.ok,allowed,name+' artwork upload: '+await response.text());
 }
 for(const [type,body] of [['image/svg+xml','<svg/>'],['text/html','<script/>'],['image/png',Buffer.alloc(5*1024*1024)]]){
  response=await fetch('http://127.0.0.1:9197/v0/b/'+project+'.appspot.com/o?name='+encodeURIComponent('stores/saael-s/media/website/rejected-'+encodeURIComponent(type)+'.png'),{method:'POST',headers:{'Content-Type':type,Authorization:'Bearer '+identities.owner},body});
  assert.equal(response.ok,false,'Unsafe/oversized upload accepted');
 }
 response=await fetch(docUrl+'storefront_configs/saael-s');assert.equal(response.ok,true,'Public website read denied');
 response=await fetch('http://127.0.0.1:9197/v0/b/'+project+'.appspot.com/o/'+encodeURIComponent('stores/saael-s/media/website/owner.png')+'?alt=media');assert.equal(response.ok,true,'Public artwork read denied');
 console.log('PASS: website and upload rules allow SaaEl owner/manager/marketing and platform admin; deny other-store staff, customers, unauthenticated users, forged profile roles, unsafe types and files >=5 MB. Public reads work.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
