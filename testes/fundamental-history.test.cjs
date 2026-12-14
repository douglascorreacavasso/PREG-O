'use strict';
function run(h,f,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)},reject=(fn,m)=>{let fail=false;try{fn()}catch{fail=true}ok(fail,m)};
 const a=h.fixtures()[0],b=f.fixtures()[0],rev={...b,document_id:b.document_id+'-r2',published_at:'2026-05-01T00:00:00.000Z',collected_at:'2026-05-02T00:00:00.000Z',text:b.text.replace('revenue=1000','revenue=1100')};
 const row=(raw,n)=>({raw,content_hash:n.toString(16).padStart(64,'0')});
 const rows=[row(a,1),row(b,2),row(rev,3)],q={instrument:b.instrument,source:b.source,as_of:'2026-04-01T00:00:00.000Z'};
 const early=h.evaluate(rows,q),late=h.evaluate(rows,{...q,as_of:'2026-06-01T00:00:00.000Z'});
 ok(early.rows.length===2&&early.rows[1].values.revenue===1000,'future excluded');
 ok(late.rows[1].values.revenue===1100&&late.rows[1].revision_count===2,'revision selected');
 ok(Math.abs(early.rows[1].change.revenue_growth-1000/900+1)<1e-12,'growth');
 ok(JSON.stringify(early)===JSON.stringify(h.evaluate([...rows].reverse(),q)),'order invariant');
 ok(h.evaluate(rows,{...q,as_of:'2026-05-01T12:00:00.000Z'}).rows[1].values.revenue===1000,'collection gate');
 ok(h.evaluate([row(b,2)],q).rows[0].change===null,'missing prior');
 reject(()=>h.evaluate([...rows,row({...b,document_id:'conflict'},4)],q),'simultaneous conflict');
 reject(()=>h.evaluate([row(f.fixtures()[1],1)],q),'mixed company');
 ok(h.evaluate([...rows,row(b,2)],q).rows[1].revision_count===1,'dedup');
 ok(h.fixtures().every(x=>f.parse(x).requires_review),'all fixtures parse');
 const fixed=checks;let seed=20261214;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<cycles;i++){
  const old=1+rand()*1000000,now=rand()*1000000,k=1+rand()*10;
  ok(Math.abs(h.growth(now,old)-h.growth(now*k,old*k))<=1e-9*Math.max(1,Math.abs(h.growth(now,old))),'scale');
  ok(h.growth(now,0)===null&&h.growth(now,-old)===null&&h.growth(-now,old)===null,'undefined bases');
 }
 return {cycles,checks,fixed,failures:0,scope:'crescimento sintético; recortes e republicações em fixtures'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/fundamental-history.cjs'),require('../src/fundamentals.cjs')),null,2));
