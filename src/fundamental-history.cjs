'use strict';
// Histórico anual sintético: recorte temporal explícito e revisão por publicação.
const f=require('./fundamentals.cjs');
function check(ok,msg){if(!ok)throw new TypeError(msg)}
function query(q){
 check(q&&Object.keys(q).every(k=>['instrument','source','as_of'].includes(k))&&[q.instrument,q.source].every(x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(x)),'consulta inválida');
 const t=q.as_of;
 check(typeof t==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t,'data de corte inválida');
 return q;
}
function growth(now,prev){
 if(!Number.isFinite(now)||!Number.isFinite(prev)||prev<=0||now<0)return null;
 const v=now/prev-1;return Number.isFinite(v)?v:null;
}
function evaluate(records,q){
 query(q);check(Array.isArray(records)&&records.length<=2000,'histórico inválido');
 const periods=new Map(),seen=new Set();
 for(const entry of records){
  const p=f.parse(entry.raw);
  check(p.instrument===q.instrument&&p.source===q.source,'série incompatível');
  if(p.collected_at>q.as_of||p.published_at>q.as_of)continue;
  check(typeof entry.content_hash==='string'&&/^[a-f0-9]{64}$/.test(entry.content_hash),'hash inválido');
  if(seen.has(entry.content_hash))continue;seen.add(entry.content_hash);
  const year=Number(p.period_start.slice(0,4));
  // Somente exercícios civis completos do formato atual.
  if(p.period_start!==year+'-01-01T00:00:00.000Z'||p.period_end!==year+'-12-31T23:59:59.000Z')continue;
  const versions=periods.get(year)||[];
  versions.push({...p,year,content_hash:entry.content_hash});
  periods.set(year,versions);
 }
 const rows=[...periods.entries()].sort((a,b)=>a[0]-b[0]).map(([year,versions])=>{
  versions.sort((a,b)=>b.published_at.localeCompare(a.published_at)||b.collected_at.localeCompare(a.collected_at));
  const v=versions[0];
  // Não resolver conflito simultâneo por ordem arbitrária de hash.
  const tied=versions.filter(x=>x.published_at===v.published_at&&x.collected_at===v.collected_at);
  check(tied.length===1,'republicações simultâneas conflitantes');
  return {year,document_id:v.document_id,content_hash:v.content_hash,published_at:v.published_at,collected_at:v.collected_at,revision_count:versions.length,values:v.values,ratios:f.ratios(v.values),requires_review:true};
 });
 const diff=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?a-b:null;
 rows.forEach((r,i)=>{
  const prev=rows[i-1],adjacent=prev&&prev.year===r.year-1;
  r.change=adjacent?{revenue_growth:growth(r.values.revenue,prev.values.revenue),income_growth:growth(r.values.net_income,prev.values.net_income),margin_change:diff(r.ratios.net_margin,prev.ratios.net_margin),roe_change:diff(r.ratios.roe,prev.ratios.roe)}:null;
 });
 return {kind:'historico_anual_sintetico',instrument:q.instrument,source:q.source,as_of:q.as_of,rows,approved:false,real_money:false};
}
function fixtures(){
 return f.fixtures().map(doc=>{
  const v=f.parse(doc).values;
  const values={...v,revenue:v.revenue*.9,net_income:v.net_income*.8,assets:v.assets*.8,liabilities:v.liabilities*.8,equity:v.equity*.8,current_assets:v.current_assets*.8,current_liabilities:v.current_liabilities*.8,gross_debt:v.gross_debt*.8,cash:v.cash*.8,ebitda:v.ebitda*.8,opening_equity:v.opening_equity*.8};
  return {...doc,document_id:doc.instrument+'-2024-v1',period_start:'2024-01-01T00:00:00.000Z',period_end:'2024-12-31T23:59:59.000Z',published_at:'2025-03-01T10:00:00.000Z',collected_at:'2025-03-01T10:00:00.000Z',text:'PREGAO-BALANCO-V1;BRL;unidade;consolidado\n'+f.FIELDS.map(k=>k+'='+values[k].toFixed(2)).join('\n')};
 });
}
module.exports={query,growth,evaluate,fixtures};
