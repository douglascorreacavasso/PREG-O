'use strict';
(function(root){
 function geometry(bars){
  if(!Array.isArray(bars)||!bars.length||bars.length>2000)throw new TypeError('série de gráfico inválida');
  if(!bars.every(b=>[b.high,b.low,b.open,b.close,b.volume].every(Number.isFinite)&&b.low>0&&b.high>=Math.max(b.open,b.close)&&b.low<=Math.min(b.open,b.close)&&b.volume>=0))throw new TypeError('OHLCV inválido');
  const lo=Math.min(...bars.map(b=>b.low)),hi=Math.max(...bars.map(b=>b.high)),maxVol=Math.max(...bars.map(b=>b.volume));
  const y=v=>hi===lo?110:20+180*(1-(v-lo)/(hi-lo));
  const step=720/bars.length,width=Math.min(18,step*.65);
  return {lo,hi,maxVol,items:bars.map((b,i)=>{
    const top=y(Math.max(b.open,b.close)),bottom=y(Math.min(b.open,b.close));
    return {x:60+step*(i+.5),width,top,body:Math.max(1,bottom-top),high:y(b.high),low:y(b.low),volume:maxVol===0?0:44*(b.volume/maxVol),direction:b.close>b.open?'up':b.close<b.open?'down':'flat'};
  })};
 }
 const ns='http://www.w3.org/2000/svg';
 function render(svg,bars){
  const g=geometry(bars),doc=svg.ownerDocument;
  function node(tag,attrs,text){const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e}
  const out=[node('text',{x:12,y:14,fill:'#b2bdcc','font-size':11},'Preço fictício'),node('text',{x:12,y:219,fill:'#b2bdcc','font-size':11},'Volume')];
  for(let i=0;i<=4;i++){
   const y=20+45*i,value=g.hi-(g.hi-g.lo)*i/4;
   out.push(node('line',{x1:60,x2:780,y1:y,y2:y,stroke:'#394354'}),node('text',{x:8,y:y+4,fill:'#b2bdcc','font-size':11},value.toFixed(2)));
  }
  const colors={up:'#5bd6b2',down:'#f28a97',flat:'#e9c575'};
  g.items.forEach((v,i)=>{
   const b=bars[i],fill=colors[v.direction],group=node('g',{});
   group.append(node('title',{},b.date+' | A '+b.open.toFixed(2)+' M '+b.high.toFixed(2)+' m '+b.low.toFixed(2)+' F '+b.close.toFixed(2)+' V '+b.volume),
    node('line',{x1:v.x,x2:v.x,y1:v.high,y2:v.low,stroke:fill}),
    node('rect',{x:v.x-v.width/2,y:v.top,width:v.width,height:v.body,fill:v.direction==='down'?'none':fill,stroke:fill}),
    node('rect',{x:v.x-v.width/2,y:266-v.volume,width:v.width,height:v.volume,fill:'#8193ab'}));
   out.push(group);
  });
  out.push(node('text',{x:60,y:284,fill:'#b2bdcc','font-size':11},bars[0].date.slice(0,10)),
    node('text',{x:780,y:284,fill:'#b2bdcc','font-size':11,'text-anchor':'end'},bars.at(-1).date.slice(0,10)));
  svg.replaceChildren(...out);
 }
 const api={geometry,render};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PregaoChart=api;
})(typeof globalThis!=='undefined'?globalThis:this);
