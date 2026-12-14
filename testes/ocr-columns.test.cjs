'use strict';
function run(a,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const c=(x,w=30,h=20)=>({box_px:[x-w,10,x,10+h]});
 const row=(...xs)=>({cells:xs.map(x=>c(x))});
 const r=a.align([row(200,400),row(400),row(200,400)]);
 ok(r.columns.length===2,'two columns');
 ok(JSON.stringify(r.assignments)==='[[1,2],[2],[1,2]]','missing leading cell is not shifted');
 ok(r.columns[0].support_rows===2&&r.columns[1].support_rows===3,'support');
 ok(a.align([row(200,400)]).unassigned===2,'no single-row inference');
 ok(a.align([row(200,204),row(202)]).columns.length===0,'duplicate row rejected');
 ok(a.align([row(200),row(207),row(208),row(209)]).columns.length===0,'ambiguous boundary rejected');
 ok(a.align([]).columns.length===0,'empty');
 ok(a.align([row(...Array.from({length:13},(_,i)=>100+i*100)),row(...Array.from({length:13},(_,i)=>100+i*100))]).overflow,'overflow');
 ok(!r.approved&&r.requires_review&&r.columns.every(x=>x.requires_review),'not approved');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=100+i%500,y=x+140,j=i%4;
  const data=[{cells:[c(x,10+i%40),c(y,20+i%45)]},{cells:[c(y+j,15+i%50)]},{cells:[c(x+j),c(y)]}];
  const b=a.align(data);
  ok(b.columns.length===2&&JSON.stringify(b.assignments)==='[[1,2],[2],[1,2]]','right alignment and gap');
  ok(b.unassigned===0&&b.columns.every(v=>v.range_px[1]-v.range_px[0]<=b.tolerance_px),'bounded clusters');
 }
 return {cycles,checks,fixed,failures:0,scope:'geometria sintética de colunas, sem balanços reais'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-columns.cjs')),null,2));
