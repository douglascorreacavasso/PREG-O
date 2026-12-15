'use strict';
function run(a,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const cell=(s,i,change={})=>({kind:'number',confidence:95,ambiguous:false,pt:s,en:s,raw:s,word_index:i,box_px:[10,20,40,40],...change});
 const scan=(vals,{year=true,unit=true,changes={},status={}}={})=>{
  const fields=Object.keys(vals),rows=fields.map((f,i)=>({cells:[cell(vals[f],i,changes[f])]}));
  const accounts={entries:fields.map((field,row_index)=>({field,row_index,status:status[field]||'alias_exato'}))};
  const b={id:1,row_indices:fields.map((_,i)=>i),column_alignment:{columns:[{id:1}],assignments:fields.map(()=>[1])},
   year_headers:{selected:year?0:null,candidates:[{assignments:[{column:1,year:'2025'}]}]},
   unit_candidates:{selected:unit?0:null,candidates:[{currency:'BRL',scale:1000}]}};
  return a.inspect(rows,[b],accounts);
 };
 const eq=r=>r.checks.find(c=>c.rule==='balanco');
 let r=scan({assets:'0.3',liabilities:'0.1',equity:'0.2'});
 ok(eq(r).status==='consistente'&&eq(r).difference==='0','decimal exact');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'39.99'})).difference==='0.01','difference');
 ok(eq(scan({assets:'100',liabilities:'120',equity:'-20'})).status==='consistente','negative equity');
 ok(eq(scan({assets:'100',liabilities:'-20',equity:'120'})).reason==='sinal_incompativel','negative liabilities');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{year:false})).status==='nao_avaliado','no year');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{unit:false})).status==='nao_avaliado','no unit');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{changes:{assets:{ambiguous:true}}})).status==='nao_avaliado','ambiguous');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{status:{equity:'conta_repetida_no_bloco'}})).status==='nao_avaliado','duplicate');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{changes:{equity:{confidence:69}}})).status==='nao_avaliado','low confidence');
 ok(eq(scan({assets:'100',liabilities:'60',equity:'40'},{changes:{equity:{kind:'percent'}}})).status==='nao_avaliado','percentage');
 ok(scan({assets:'100',current_assets:'101'}).checks.find(c=>c.rule==='ativo_circulante').status==='divergencia','bounds');
 ok(eq(r).evidence.length===3&&eq(r).scale===1000&&r.requires_review&&!r.approved&&!eq(r).approved,'evidence only');
 ok(a.decimal('1e3')===null&&a.decimal('NaN')===null,'invalid decimal');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=BigInt(i+1)*1000000000000000n,y=BigInt(i%999)*100000n,z=x-y;
  const exact=eq(scan({assets:String(x),liabilities:String(y),equity:String(z)}));
  ok(exact.status==='consistente'&&exact.difference==='0','large exact integer');
  const wrong=eq(scan({assets:String(x),liabilities:String(y),equity:String(z+1n)}));
  ok(wrong.status==='divergencia'&&wrong.difference==='-1','detect one unit');
 }
 return {cycles,checks,fixed,failures:0,scope:'aritmética decimal e restrições sintéticas, não auditoria contábil real'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-accounting-checks.cjs')),null,2));
