'use strict';
function run(m,cycles=100000){
 let checks=0;const ok=(b,s)=>{checks++;if(!b)throw Error(s)};
 const line=(text,y=40,confidence=95,gap=4)=>({words:text.split(' ').map((text,i)=>({text,i,b:[10+i*(100+gap),y,110+i*(100+gap),y+20],h:20,confidence}))});
 const scan=(...ls)=>m.detectUnits(ls,120);
 let r=scan(line('Em milhares de reais'));
 ok(r.selected===0&&r.candidates[0].currency==='BRL'&&r.candidates[0].scale===1000,'BRL thousands');
 ok(r.candidates[0].raw==='Em milhares de reais'&&r.candidates[0].word_indices.length===4&&!r.approved,'evidence');
 ok(scan(line('In millions of US dollars')).candidates[0].scale===1000000,'English');
 ok(scan(line('em bilhões de euros')).candidates[0].currency==='EUR','EUR');
 ok(scan(line('R$')).selected===null,'no implied scale');
 ok(scan(line('em milhares')).selected===null,'no implied currency');
 ok(scan(line('em milhares de reais',40,69)).selected===null,'low confidence');
 ok(scan(line('em milhares de reais',125)).selected===null,'below block');
 ok(scan(line('em milhares de reais',40,95,100)).selected===null,'large gaps');
 ok(scan(line('em milhares de reais'),line('em milhões de reais',65)).status==='conflito','scale conflict');
 ok(scan(line('em reais'),line('em euros',65)).selected===null,'currency conflict');
 ok(scan(line('em reais'),line('em reais',65)).selected===0,'consistent repeat');
 ok(scan(line('Valores em milhares de reais')).selected===null,'no substring');
 const fixed=checks;
 const fixtures=[['EM MILHARES DE REAIS','BRL',1000],['em milhoes de euros','EUR',1000000],['in billions of US dollars','USD',1000000000],['em brl','BRL',1]];
 for(let i=0;i<cycles;i++){
  const [raw,currency,scale]=fixtures[i%fixtures.length],a=line(raw,i%60,70+i%31),r=scan(a);
  ok(r.selected===0&&r.candidates[0].currency===currency&&r.candidates[0].scale===scale,'explicit unit');
  ok(scan({...a,words:a.words.map(w=>({...w,confidence:69}))}).selected===null,'reject low confidence');
 }
 return {cycles,checks,fixed,failures:0,scope:'declarações sintéticas de moeda e escala'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-units.cjs')),null,2));
