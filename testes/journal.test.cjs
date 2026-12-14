'use strict';
function run(core,makeJournal,cycles=100000){
 let checks=0;const ok=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 const reject=(f,msg)=>{let b=false;try{f()}catch(e){b=true}ok(b,msg)};
 const stamp=(d,h=0)=>new Date(Date.UTC(2026,0,d,h)).toISOString();
 const bar=(d,p=100+d)=>({instrument:'FICT3',source:'fixture',license:'synthetic',open_at:stamp(d,10),close_at:stamp(d,17),known_at:stamp(d,17),collected_at:stamp(d,17),open:p,high:p+2,low:p-2,close:p+1,volume:100,synthetic:true});
 let data=[];for(let d=1;d<=10;d++)data=core.ingest(data,bar(d));
 const cfg={instrument:'FICT3',source:'fixture',as_of:stamp(20),initial_cash:10000,period:3};
 const rules=[{id:'fixture',kind:'illustrative',from:stamp(1),until:stamp(30),bps:10}];
 const expected=core.simulate(data,cfg,rules);
 const rev={...bar(4),open:500,high:505,low:495,close:501,known_at:stamp(15),collected_at:stamp(15)};
 const actual=core.simulate(core.ingest(data,rev),cfg,rules);
 ok(JSON.stringify(expected)===JSON.stringify(actual),'revisão futura alterou execução');
 reject(()=>core.simulate(data.map((b,i)=>i===3?{...b,known_at:stamp(5),collected_at:stamp(5)}:b),cfg,rules),'lacuna contemporânea');
 // Hash de teste NÃO criptográfico: exclusivamente para exercitar o contrato puro.
 const fakeHash=s=>{let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619)>>>0;return n.toString(16).padStart(8,'0').repeat(8)};
 const j=makeJournal(fakeHash);
 let rows=[];const add=(payload)=>{const r=j.append(rows,{recorded_at:stamp(1),kind:'hipotese',payload});rows=[...rows,r];return r};
 const a=add({b:2,a:1}),b=add({x:2});
 ok(j.verify(rows).ok,'cadeia');
 ok(j.verify(rows,{seq:a.seq,hash:a.hash}).ok,'checkpoint anterior');
 ok(!j.verify(rows.slice(0,1),{seq:b.seq,hash:b.hash}).ok,'truncamento');
 ok(!j.verify([rows[1],rows[0]]).ok,'ordem');
 ok(!j.verify([{...a,payload:{a:3}},b]).ok,'adulteração');
 reject(()=>j.append(rows,{recorded_at:stamp(0),kind:'hipotese',payload:{}}),'relógio regressivo');
 reject(()=>j.append(rows,{recorded_at:stamp(1),kind:'hipotese',payload:{x:Infinity}}),'infinito');
 const fixed=checks;let seed=20261213;
 for(let i=0;i<cycles;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const r=j.append([],{recorded_at:stamp(1),kind:'observacao',payload:{seed,i}});
  ok(j.verify([r]).ok,'registro válido');
  ok(!j.verify([{...r,payload:{seed,i:i+1}}]).ok,'registro modificado');
 }
 return {cycles,checks,fixed,failures:0,scope:'funções puras; hash de teste não criptográfico; SQLite não executado'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/pregao-core.cjs'),require('../src/journal.cjs').makeJournal),null,2));
