'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {startStack,healthy,ORDER}=require('../src/supervisor.cjs');
const {PORTS}=require('../src/routes.cjs');
const {makePeer}=require('../src/server.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-stack-'));
 let stack;let resolveFailure;const failure=new Promise(r=>resolveFailure=r);
 try{
  stack=await startStack({dataDir:dir,onFailure:resolveFailure});
  assert.equal(new Set([...stack.children.values()].map(c=>c.pid)).size,5);
  for(const role of ORDER)assert.equal(await healthy(role,stack.token),true);
  const url=new URL(stack.uiUrl),uiToken=url.hash.slice(1);url.hash='';
  const html=await fetch(url);assert.equal(html.status,200);const markup=await html.text();assert.match(markup,/Laboratório operacional/);assert.match(markup,/review-form/);assert.match(markup,/review-download/);assert.match(markup,/review-import-file/);assert.match(markup,/review-library-panel/);assert.equal((await fetch(url.origin+'/ui/review-library.js')).status,200);assert.equal((await fetch(url.origin+'/ui/pdf-review.js')).status,200);assert.match(markup,/ocr-compare-rows/);assert.equal((await fetch(url.origin+'/ui/extraction-compare.js')).status,200);
  const demoUrl=url.origin+'/ui/demo',body=JSON.stringify({period:9,initial_cash:1000,walk_forward:true,portfolio:[40,30,30],rebalance_every:10,fundamentals:true});
  const headers={'content-type':'application/json',origin:url.origin,authorization:'Bearer '+uiToken};
  assert.equal((await fetch(demoUrl,{method:'POST',headers:{...headers,origin:'https://example.invalid'},body})).status,403);
  assert.equal((await fetch(demoUrl,{method:'POST',headers:{...headers,authorization:'Bearer '+stack.token},body})).status,401);
  const demoResponse=await fetch(demoUrl,{method:'POST',headers,body});assert.equal(demoResponse.status,200);
  const demo=await demoResponse.json();assert.equal(demo.synthetic,true);assert.equal(demo.study.approved,false);assert.equal(demo.series.length,60);assert.equal(demo.fundamentals.companies.length,3);assert.equal(demo.fundamental_history.length,3);assert.ok(demo.fundamental_history.every(h=>h.rows.length===2&&h.approved===false));assert.equal(demo.fundamentals.companies[2].ratios.roe,null);assert.match(demo.fundamentals.companies[0].content_hash,/^[a-f0-9]{64}$/);assert.equal(demo.portfolio.assets.length,3);assert.equal(demo.portfolio.comparison.events.length,5);assert.equal(demo.portfolio.comparison.approved,false);assert.equal(demo.portfolio.approved,false);assert.equal(demo.portfolio.correlation.observations,59);assert.equal(demo.portfolio.historical_risk.observations,59);assert.equal(demo.portfolio.historical_risk.tail[1].status,'amostra_insuficiente');assert.equal(demo.portfolio.comparison.historical_risk.observations,59);assert.equal(demo.portfolio.historical_risk.approved,false);assert.equal(demo.study.proof.indicators.chart.daily.length,60);assert.equal(demo.study.proof.indicators.chart.pivots[0],null);assert.equal((await fetch(url.origin+'/ui/financial-chart.js')).status,200);assert.equal(demo.validation.attempt_count,15);assert.equal(demo.validation.total_evaluations,21);assert.match(demo.validation.identity.dataset_hash,/^[a-f0-9]{64}$/);assert.equal(demo.validation.history.dataset_run,1);assert.ok(demo.validation.journal.result_seq>demo.validation.journal.manifest_seq);
  const repeat=await fetch(demoUrl,{method:'POST',headers,body});assert.equal(repeat.status,200);const again=await repeat.json();assert.equal(again.validation.identity.dataset_hash,demo.validation.identity.dataset_hash);assert.equal(again.validation.history.dataset_run,2);assert.equal(again.validation.history.reused_dataset,true);
  const peer=makePeer(stack.token),date=(d,h)=>new Date(Date.UTC(2026,0,d,h)).toISOString();
  for(let d=1;d<=8;d++){const p=100+d;await peer('atalaia','/v1/bars/put',{instrument:'FICT3',source:'fixture',license:'synthetic',open_at:date(d,10),close_at:date(d,17),known_at:date(d,17),collected_at:date(d,17),open:p,high:p+2,low:p-2,close:p+1,volume:100,synthetic:true})}
  const cfg={instrument:'FICT3',source:'fixture',as_of:date(9,0),period:3,initial_cash:10000};
  const study=await peer('plenario','/v1/study',cfg);assert.ok(study.proof.trades.length);assert.equal(study.approved,false);
  const malformed=await fetch('http://127.0.0.1:'+PORTS.atalaia+'/health',{headers:{authorization:'Bearer '+'é'.repeat(64)}});
  assert.equal(malformed.status,401);
  stack.children.get('sentinela').kill();
  let timer;try{await Promise.race([failure,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('falha não detectada')),15000)})])}finally{clearTimeout(timer)}
  assert.ok(stack.failure);await stack.stop();
  for(const role of ORDER)assert.equal(await healthy(role,stack.token),false);
  console.log('Cinco PIDs, estudo, autenticação, perda de Sentinela e encerramento verificados');
 }finally{if(stack)await stack.stop();fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
