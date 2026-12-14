'use strict';
// Agregação própria: semanas UTC segunda-feira, sem calendário oficial de pregões.
function weekly(bars){
 if(!Array.isArray(bars)||bars.length===0||bars.length>2000)throw new TypeError('barras inválidas');
 const groups=new Map();let last='';
 for(const b of bars){
  if(!b.synthetic||typeof b.open_at!=='string'||typeof b.close_at!=='string'||b.open_at<=last||b.close_at<=b.open_at||![b.open,b.high,b.low,b.close].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>0)||b.high<Math.max(b.open,b.close)||b.low>Math.min(b.open,b.close)||typeof b.volume!=='number'||!Number.isFinite(b.volume)||b.volume<0)throw new TypeError('barra inválida ou sobreposta');
  last=b.close_at;
  const dt=new Date(b.open_at);if(!Number.isFinite(dt.getTime()))throw new TypeError('data inválida');
  dt.setUTCHours(0,0,0,0);dt.setUTCDate(dt.getUTCDate()-(dt.getUTCDay()+6)%7);
  const week=dt.toISOString().slice(0,10),g=groups.get(week);
  if(!g)groups.set(week,{week,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume,bars:1});
  else{g.high=Math.max(g.high,b.high);g.low=Math.min(g.low,b.low);g.close=b.close;g.volume+=b.volume;g.bars++;if(!Number.isFinite(g.volume))throw new TypeError('volume fora da faixa')}
 }
 return [...groups.values()];
}
// Níveis clássicos derivados exclusivamente da barra anterior, sem sinal de operação.
function pivots(bars){
 return bars.map((_,i)=>{
  if(i===0)return null;
  const b=bars[i-1],p=b.high/3+b.low/3+b.close/3;
  const r1=2*p-b.low,s1=2*p-b.high,r2=p+(b.high-b.low),s2=p-(b.high-b.low);
  if(![p,r1,s1,r2,s2].every(Number.isFinite))throw new TypeError('níveis fora da faixa');
  return {source_at:b.close_at,pivot:p,r1,s1,r2,s2};
 });
}
function atr(bars,n=14){
 if(!Number.isInteger(n)||n<2||n>250)throw new TypeError('período ATR inválido');
 let smooth=0;
 return bars.map((b,i)=>{
  const prev=i?bars[i-1].close:b.open;
  const tr=Math.max(b.high-b.low,Math.abs(b.high-prev),Math.abs(b.low-prev));
  if(!Number.isFinite(tr)||tr<0)throw new TypeError('true range inválido');
  if(i<n){smooth+=tr/n;if(i<n-1)return null}
  else smooth=smooth*((n-1)/n)+tr/n;
  if(!Number.isFinite(smooth))throw new TypeError('ATR fora da faixa');
  return smooth;
 });
}
function chartData(bars){
 const weeks=weekly(bars);
 if(bars.some(b=>b.instrument!==bars[0].instrument||b.source!==bars[0].source))throw new TypeError('série misturada');
 return {daily:bars.map(b=>({date:b.close_at,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume})),weekly:weeks.map(b=>({...b,date:b.week})),pivots:pivots(bars),atr14:atr(bars),synthetic:true,calendar:'UTC_sintetico_sem_calendario_B3'};
}
module.exports={weekly,pivots,atr,chartData};
