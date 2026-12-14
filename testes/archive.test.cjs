'use strict';
function run(scan,weekly,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 function zip(name,attr=0,expanded=0){
  const n=name.length,local=30+n,central=46+n,bytes=new Uint8Array(local+central+22),d=new DataView(bytes.buffer),w16=(p,x)=>d.setUint16(p,x,true),w32=(p,x)=>d.setUint32(p,x,true);
  w32(0,0x04034b50);w16(26,n);for(let i=0;i<n;i++)bytes[30+i]=name.charCodeAt(i);
  w32(local,0x02014b50);w32(local+24,expanded);w16(local+28,n);w32(local+38,attr);for(let i=0;i<n;i++)bytes[local+46+i]=name.charCodeAt(i);
  const e=local+central;w32(e,0x06054b50);w16(e+8,1);w16(e+10,1);w32(e+12,central);w32(e+16,local);return bytes;
 }
 ok(scan(zip('project/LICENSE')).license_candidates.length===1,'license candidate');
 ok(scan(zip('../escape.py')).warnings.some(x=>x.includes('inseguro')),'traversal');
 ok(scan(zip('C:\\escape.py')).warnings.some(x=>x.includes('inseguro')),'drive');
 ok(scan(zip('link',0xa0000000)).warnings.some(x=>x.includes('simbólico')),'symlink');
 ok(scan(zip('bomb',0,200000000)).warnings.some(x=>x.includes('expansão')),'expansion');
 let failed=false;try{scan(new Uint8Array(22))}catch{failed=true}ok(failed,'invalid');
 const bars=fixture(),w=weekly(bars);ok(w.reduce((s,x)=>s+x.bars,0)===bars.length,'coverage');
 const first=bars.slice(0,w[0].bars);ok(w[0].open===first[0].open&&w[0].close===first.at(-1).close&&w[0].high===Math.max(...first.map(x=>x.high))&&w[0].low===Math.min(...first.map(x=>x.low)),'OHLC');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const name=i%2?'pkg/LICENSE-'+i:'../escape-'+i+'.py',r=scan(zip(name));
  ok(r.member_count===1,'count');
  ok(i%2?r.license_candidates.length===1:r.warnings.some(x=>x.includes('inseguro')),'classification');
 }
 return {cycles,checks,fixed,failures:0,scope:'entradas ZIP sintéticas, diretório central, agregação OHLC em fixture'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/archive-inventory.cjs').scan,require('../src/candles.cjs').weekly,require('../src/demo.cjs').fixture),null,2));
