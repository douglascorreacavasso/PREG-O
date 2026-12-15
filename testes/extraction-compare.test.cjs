'use strict';
function run(api,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const hash='a'.repeat(64),c=(v,extra={})=>({kind:'number',raw:v,pt:v,en:v,ambiguous:false,...extra});
 const d=(label,vs,page=1)=>({label,page,line:5,cells:vs.map((v,i)=>({...v,column:20+i*20}))});
 const o=(label,vs)=>({label,page:1,cells:vs.map((v,i)=>({...v,word_index:i,box_px:[10+i*20,10,20+i*20,20],confidence:v.confidence??95}))});
 const make=(digital,scan,options={})=>api.compare({sha256:hash,pages:[{page:1},{page:2}],tables:{schema:'pregao-table-candidates-v1',rows:digital,truncated:!!options.truncated}},{document_sha256:options.hash??hash,page:1,row_candidates:{schema:'pregao-ocr-row-candidates-v1',page:1,rows:scan,truncated:!!options.ocrTruncated}});
 const one=(a,b,options)=>make([d('Receita',[a])],[o(' RECEÍTA ',[b])],options).rows[0];
 ok(one(c('10'),c('10')).status==='concordancia_ordinal','normalized label');
 ok(one(c('10'),c('11')).status==='divergencia_ordinal','different');
 ok(one(c('10'),c('10',{confidence:69})).cells[0].status==='baixa_confianca','confidence');
 ok(one(c('1.234',{pt:'1234',ambiguous:true}),c('1234')).cells[0].status==='ambiguo','no guessing');
 ok(one(c('10'),c('10',{kind:'percent'})).cells[0].status==='tipo_divergente','type');
 ok(one(c('10'),c('-', {kind:'missing',pt:null,en:null})).cells[0].status==='ausencia','missing');
 ok(make([d('Receita',[c('10'),c('20')])],[o('Receita',[c('20')])]).rows[0].status==='quantidade_divergente','no shifted cells');
 ok(make([d('Receita',[c('10')]),d('Receita',[c('20')])],[o('Receita',[c('10')])]).rows.every(x=>x.status==='rotulo_ambiguo'),'duplicate digital');
 ok(make([d('Receita',[c('10')])],[o('Receita',[c('10')]),o('Receita',[c('20')])]).rows.every(x=>x.status==='rotulo_ambiguo'),'duplicate OCR');
 ok(make([d('Receita',[c('10')],2)],[o('Receita',[c('10')])]).rows[0].status==='sem_par_digital','page isolation');
 ok(one(c('10'),c('10'),{truncated:true}).status==='extracao_truncada','truncation');
 ok(one(c('10'),c('10'),{ocrTruncated:true}).status==='extracao_truncada','OCR truncation');
 let reject=false;try{one(c('10'),c('10'),{hash:'b'.repeat(64)})}catch{reject=true}ok(reject,'hash isolation');
 const r=make([d('Receita',[c('10')])],[o('Receita',[c('10')])]);ok(!r.approved&&r.same_document&&r.requires_review&&r.rows[0].cells[0].ocr.word_index===0,'provenance');
 ok(make([],[]).rows.length===0,'empty');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const v=String(BigInt(i+1)*10000000000000000n);
  const a=one(c(v),c(v)),b=one(c(v),c(String(BigInt(v)+1n)));
  ok(a.status==='concordancia_ordinal'&&a.cells[0].digital.raw===v,'exact equality');
  ok(b.status==='divergencia_ordinal'&&b.requires_review,'one unit difference');
 }
 return {cycles,checks,fixed,failures:0,scope:'comparação sintética de duas extrações do mesmo PDF'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../UI/extraction-compare.js')),null,2));
