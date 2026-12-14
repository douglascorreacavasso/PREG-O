'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createServer,makePeer}=require('../src/server.cjs');
const {openAtalaia,openSentinela}=require('../src/storage.cjs');
const {PORTS}=require('../src/routes.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-http-')),token=crypto.randomBytes(32).toString('hex'),ports={},apps={},stores={};
 try{
 stores.atalaia=openAtalaia(path.join(dir,'atalaia.sqlite'));stores.sentinela=openSentinela(path.join(dir,'sentinela.sqlite'));
 const peer=makePeer(token,ports);
 for(const role of Object.keys(PORTS)){apps[role]=createServer(role,{token,store:stores[role],peer,port:0});ports[role]=await apps[role].listen()}
 const url='http://127.0.0.1:'+ports.atalaia;
 assert.equal((await fetch(url+'/health')).status,401);
 assert.equal((await fetch(url+'/health',{headers:{authorization:'Bearer '+token,origin:'http://example.com'}})).status,403);
 const date=(d,h)=>new Date(Date.UTC(2026,0,d,h)).toISOString();
 for(let d=1;d<=8;d++){const p=100+d;await peer('atalaia','/v1/bars/put',{instrument:'FICT3',source:'fixture',license:'synthetic',open_at:date(d,10),close_at:date(d,17),known_at:date(d,17),collected_at:date(d,17),open:p,high:p+2,low:p-2,close:p+1,volume:100,synthetic:true})}
 const cfg={instrument:'FICT3',source:'fixture',as_of:date(9,0),period:3,initial_cash:10000};
 const result=await peer('plenario','/v1/study',cfg);assert.equal(result.approved,false);assert.ok(result.proof.trades.length);
 const row=await peer('sentinela','/v1/journal/append',{kind:'hipotese',payload:{fixture:true}});
 assert.equal((await peer('sentinela','/v1/journal/verify',{checkpoint:{seq:row.seq,hash:row.hash}})).ok,true);
 await apps.sentinela.close();delete apps.sentinela;
 await assert.rejects(()=>peer('plenario','/v1/study',cfg));
 console.log('Integração HTTP local: autenticação, cadeia de serviços, SQLite e falha fechada');
 }finally{for(const a of Object.values(apps))await a.close();for(const s of Object.values(stores))s.close();fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
