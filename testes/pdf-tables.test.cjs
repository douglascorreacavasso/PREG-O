'use strict';
function run(t,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const a=t.token('1.234'),b=t.token('1,234'),c=t.token('(1.234,56)'),d=t.token('1,234.56');
 ok(a.pt==='1234'&&a.en==='1.234'&&a.ambiguous,'pt ambiguity');
 ok(b.pt==='1.234'&&b.en==='1234'&&b.ambiguous,'en ambiguity');
 ok(c.pt==='-1234.56'&&c.en===null,'parentheses');
 ok(d.en==='1234.56'&&d.pt===null,'en decimal');
 ok(t.token('12,5%').kind==='percent'&&t.token('12,5%').pt==='12.5','percent not fraction');
 ok(t.token('—').kind==='missing'&&t.token('—').pt===null,'missing');
 ok(t.token('1.23.45')===null&&t.token('1e3')===null&&t.token('R$ 10')===null,'malformed');
 ok(t.token('0001,00').pt==='1','canonical');
 const line='Receita líquida     1.234,56     900,00';
 const r=t.candidates([{page:1,text:line+'\nTexto corrido normal 123\nLucro     (10,00)     —\n2025    2024'},{page:2,text:''}]);
 ok(r.rows.length===2&&r.rows[1].line===3&&r.rows[0].raw_line===line,'line provenance');
 ok(r.rows[0].cells[0].column===line.indexOf('1.234')+1,'column provenance');
 ok(r.rows.every(x=>x.requires_review)&&!r.approved,'review only');
 const cap=t.candidates([{page:1,text:Array(110).fill(line).join('\n')}]);ok(cap.rows.length===100&&cap.truncated,'cap');
 const fixed=checks;let seed=20261214;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<cycles;i++){
  const n=Math.floor(rand()*1e9),cents=Math.floor(rand()*100),s=String(cents).padStart(2,'0');
  const pt=String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+s;
  const en=String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+s;
  const expected=String(n)+(cents?'.'+s.replace(/0$/,''):'');
  ok(t.token(pt).pt===expected&&t.token(en).en===expected,'decimal exact');
  ok(t.token('('+pt+')').pt===(expected==='0'?'0':'-'+expected),'negative exact');
 }
 return {cycles,checks,fixed,failures:0,scope:'normalização textual de números sintéticos e casos fixos de linhas tabulares'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/pdf-tables.cjs')),null,2));
