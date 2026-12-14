'use strict';
function run(f,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)},reject=(fn,m)=>{let failed=false;try{fn()}catch{failed=true}ok(failed,m)};
 const docs=f.fixtures(),a=f.parse(docs[0]),r=f.ratios(a.values),b=f.ratios(f.parse(docs[2]).values);
 ok(r.net_margin===.1&&Math.abs(r.roe-100/675)<1e-12,'margin ROE');
 ok(r.net_debt===350&&r.current_ratio===600/350,'debt liquidity');
 ok(b.roe===null&&b.debt_to_equity===null&&b.net_debt_ebitda===null&&b.net_margin<0,'negative denominators');
 ok(a.evidence.revenue.line===2&&a.requires_review,'trace');
 reject(()=>f.parse({...docs[0],text:docs[0].text.replace('assets=1600','assets=1601')}),'balance');
 reject(()=>f.parse({...docs[0],synthetic:false}),'real input');
 reject(()=>f.parse({...docs[0],text:docs[0].text+'\nrevenue=100'}),'duplicate');
 reject(()=>f.compare(docs.map(raw=>({raw})), '2026-02-01T00:00:00.000Z'),'future');
 const cmp=f.compare(docs.map(raw=>({raw,content_hash:'test'})),'2026-04-01T00:00:00.000Z');
 ok(cmp.companies.length===3&&!cmp.approved,'comparison');
 ok(f.ratios({...a.values,revenue:null}).net_margin===null,'missing');
 const fixed=checks;let seed=20261214;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<cycles;i++){
  const revenue=1+rand()*1e6,net=(rand()-.5)*revenue,scale=1+rand()*100;
  const x=f.ratios({...a.values,revenue,net_income:net}),y=f.ratios({...a.values,revenue:revenue*scale,net_income:net*scale});
  ok(Math.abs(x.net_margin-net/revenue)<1e-12&&Math.abs(x.net_margin-y.net_margin)<1e-12,'scale invariant');
  ok(f.ratios({...a.values,revenue:0,equity:-1,ebitda:0}).net_margin===null&&f.ratios({...a.values,equity:-1}).roe===null,'invalid denominators');
 }
 return {cycles,checks,fixed,failures:0,scope:'razões sintéticas e parser de texto didático'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/fundamentals.cjs')),null,2));
