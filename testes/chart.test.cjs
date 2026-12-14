'use strict';
function run(c,chart,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const bars=fixture(),d=c.chartData(bars),g=chart.geometry(d.daily);
 ok(d.daily.length===60&&d.weekly.reduce((s,x)=>s+x.bars,0)===60,'coverage');
 ok(d.pivots[0]===null&&d.pivots[1].source_at===bars[0].close_at,'previous only');
 ok(d.atr14.slice(0,13).every(x=>x===null)&&d.atr14[13]>=0,'warmup');
 const modified=bars.map((b,i)=>i>=30?{...b,open:b.open*2,high:b.high*2,low:b.low*2,close:b.close*2}:b);
 const changed=c.chartData(modified);
 ok(JSON.stringify(d.pivots.slice(0,31))===JSON.stringify(changed.pivots.slice(0,31)),'no future pivot');
 ok(JSON.stringify(d.atr14.slice(0,30))===JSON.stringify(changed.atr14.slice(0,30)),'no future atr');
 ok(g.items.length===60&&g.items.every(x=>x.high<=x.top&&x.top<=x.low),'geometry');
 const flat={open:10,high:10,low:10,close:10,volume:0};
 ok(chart.geometry([flat]).items[0].volume===0,'flat zero volume');
 let seed=20261213;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const o=1+rand()*10000,cl=1+rand()*10000,low=Math.min(o,cl)/2,high=Math.max(o,cl)*2;
  const b={open:o,close:cl,low,high,volume:rand()*1e6};
  const v=chart.geometry([b]).items[0];
  ok([v.x,v.width,v.high,v.low,v.top,v.body,v.volume].every(Number.isFinite),'finite');
  ok(v.high>=20-1e-9&&v.low<=200+1e-9&&v.high<=v.top&&v.top<=v.low&&v.volume>=0&&v.volume<=44,'bounds');
 }
 return {cycles,checks,fixed,failures:0,scope:'geometria de uma vela, casos de ATR e pivôs em fixture'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/candles.cjs'),require('../UI/financial-chart.js'),require('../src/demo.cjs').fixture),null,2));
