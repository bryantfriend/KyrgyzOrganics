const fs=require('fs');
const base=process.env.FIREBASE_TOOLS_LIB || require('path').dirname(require.resolve('firebase-tools/package.json'))+'/lib/';
async function main(){
 const auth=require(base+'auth.js');const options={project:'oa-kyrgyz-organic'};auth.setActiveAccount(options,auth.getGlobalDefaultAccount());await require(base+'requireAuth.js').requireAuth(options);
 const {Client}=require(base+'apiv2.js');const api=new Client({urlPrefix:'https://firebaserules.googleapis.com',apiVersion:'v1',auth:true});
 const identities=[['owner',{role:'admin',companyId:'saael-s'},true],['manager',{role:'manager',companyId:'saael-s'},true],['marketing',{role:'marketing',companyId:'saael-s'},true],['super',{role:'superadmin'},true],['other',{role:'admin',companyId:'other-store'},false],['customer',{role:'customer',companyId:'saael-s'},false],['spoof',{},false],['anonymous',null,false]];
 for(const service of ['firestore','storage']){
  const path=service==='firestore'?'/databases/(default)/documents/storefront_configs/saael-s':'/b/oa-kyrgyz-organic.firebasestorage.app/o/stores/saael-s/media/website/check.png';
  const resource=service==='firestore'?{data:{companyId:'saael-s',content:{saael:{headline:'Permission test'}}}}:{size:100,contentType:'image/png'};
  const testCases=identities.map(([uid,claims,allow])=>({expectation:allow?'ALLOW':'DENY',request:{path,method:'create',auth:claims?{uid,token:claims}:null,resource},resource:null}));
  for(const [uid,claims,allow] of identities)testCases.push({expectation:allow?'ALLOW':'DENY',request:{path,method:'update',auth:claims?{uid,token:claims}:null,resource},resource});
  testCases.push({expectation:'DENY',request:{path,method:'delete',auth:{uid:'owner',token:{role:'admin',companyId:'saael-s'}}},resource});
  testCases.push({expectation:'ALLOW',request:{path,method:'get',auth:null},resource});
  if(service==='storage')for(const metadata of [{size:100,contentType:'image/svg+xml'},{size:100,contentType:'text/html'},{size:5*1024*1024,contentType:'image/png'}])testCases.push({expectation:'DENY',request:{path,method:'create',auth:{uid:'owner',token:{role:'admin',companyId:'saael-s'}},resource:metadata}});
  const response=await api.post('/projects/'+options.project+':test',{source:{files:[{name:service+'.rules',content:fs.readFileSync('output/saael-'+service+'.rules','utf8')}]},testSuite:{testCases}},{skipLog:{reqBody:true,resBody:true}});
  fs.writeFileSync('output/saael-'+service+'-test-result.json',JSON.stringify(response.body,null,2));
  const failed=response.body.testResults?.filter(result=>result.state!=='SUCCESS');
  if(response.body.issues?.some(issue=>issue.severity==='ERROR')||!response.body.testResults||failed.length)throw new Error(service+' permission tests failed: '+JSON.stringify(response.body));
  console.log(service+': '+testCases.length+' permission cases passed against Firebase Rules API.');
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
