'use strict';
function run(p,core,validation,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const reject=(fn,m)=>{let threw=false;try{fn()}catch{threw=true}ok(threw,m)};
 // Hash não criptográfico injetado somente no teste puro; SHA-256 no teste Node separado.
 const hash=s=>{let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619)>>>0;return n.toString(16).padStart(8,'0').repeat(8)};
 const bars=fixture(),cfg={instrument:'FICT3',source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z',initial_cash:10000};
 const rules=[{id:'test',kind:'illustrative',from:'2000-01-01T00:00:00.000Z',until:'2100-01-01T00:00:00.000Z',bps:10}];
 const id=p.identity(core,bars,cfg,rules,hash);
 ok(id.dataset_hash===p.identity(core,[...bars].reverse(),cfg,rules,hash).dataset_hash,'ordem da consulta');
 const changed=bars.map((b,i)=>i===0?{...b,volume:b.volume+1}:b);
 ok(id.dataset_hash!==p.identity(core,changed,cfg,rules,hash).dataset_hash,'mudança de conteúdo');
 const altered=p.identity(core,bars,{...cfg,initial_cash:2000},rules,hash);
 ok(id.dataset_hash===altered.dataset_hash&&id.study_hash!==altered.study_hash,'capital não muda identidade de dados');
 reject(()=>p.identity(core,[...bars,bars[0]],cfg,rules,hash),'duplicidade');
 reject(()=>p.identity(core,bars.map(b=>({...b,source:'other'})),cfg,rules,hash),'fonte');
 const raw={kind:'walk_forward_v2',config:cfg,...id};
 const first=p.registerPayload([],raw);ok(first.dataset_run===1&&!first.reused_dataset,'primeiro');
 const second=p.registerPayload([{kind:'hipotese',payload:first}],raw);ok(second.dataset_run===2&&second.reused_dataset&&second.previous_planned_evaluations_same_dataset===21,'repetição');
 const another=p.registerPayload([{kind:'hipotese',payload:first}],{...raw,...p.identity(core,changed,cfg,rules,hash)});ok(another.dataset_run===1&&another.series_run===2,'nova revisão mesma série');
 const v=validation.evaluate(core,bars,cfg,rules);
 ok(v.total_evaluations===21&&v.sensitivity.length===6,'contagem robustez');
 for(const f of v.folds){
  const stress=v.sensitivity.filter(s=>s.fold===f.fold);
  ok(stress.length===2&&stress.every(s=>s.period===f.selected_period),'seleção congelada');
  ok(stress[0].return_fraction>=f.test_return-1e-12&&stress[1].return_fraction<=f.test_return+1e-12,'custo monotônico');
 }
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const other={...first,dataset_hash:i%2?'a'.repeat(64):first.dataset_hash};
  const result=p.registerPayload([{kind:'hipotese',payload:first},{kind:'hipotese',payload:other}],raw);
  ok(result.dataset_run===(i%2?2:3)&&result.series_run===3,'contagem transacional pura');
  ok(result.previous_planned_evaluations_same_dataset===(result.dataset_run-1)*21&&!result.independent_holdout,'não omitir reutilização');
 }
 return {cycles,checks,fixed,failures:0,scope:'lógica de contagem repetida, identidade com hash simulado, sensibilidade sintética'};
}
module.exports=run;
if(require.main===module){
 const p=require('../src/provenance.cjs'),core=require('../src/pregao-core.cjs'),v=require('../src/validation.cjs'),fixture=require('../src/demo.cjs').fixture;
 console.log(JSON.stringify(run(p,core,v,fixture),null,2));
 const crypto=require('node:crypto'),assert=require('node:assert/strict');
 const hash=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
 const cfg={instrument:'FICT3',source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z',initial_cash:10000};
 const a=p.identity(core,fixture(),cfg,[],hash),b=p.identity(core,fixture().reverse(),cfg,[],hash);
 assert.match(a.dataset_hash,/^[a-f0-9]{64}$/);assert.deepEqual(a,b);
 console.log('SHA-256: identidade determinística verificada');
}
