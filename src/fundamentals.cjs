'use strict';
// Formato didático próprio, não OCR, PDF, DFP oficial ou recomendação.
const FIELDS=Object.freeze(['revenue','net_income','assets','liabilities','equity','current_assets','current_liabilities','gross_debt','cash','ebitda','opening_equity']);
function check(b,m){if(!b)throw new TypeError(m)}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
function date(x){check(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x,'data UTC inválida');return x}
function parse(raw){
 check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).every(k=>['document_id','instrument','source','license','synthetic','period_start','period_end','published_at','collected_at','text'].includes(k)),'documento inválido');
 const {document_id,instrument,source,license,synthetic,period_start,period_end,published_at,collected_at,text}=raw;
 check([document_id,instrument,source].every(x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(x))&&license==='synthetic'&&synthetic===true,'somente documento sintético identificado');
 const start=date(period_start),end=date(period_end),pub=date(published_at),col=date(collected_at);
 check(start<end&&end<=pub&&pub<=col,'ordem temporal inválida');
 check(typeof text==='string'&&text.length<=8192,'texto inválido');
 const lines=text.replace(/\r\n/g,'\n').trim().split('\n');
 check(lines.shift()==='PREGAO-BALANCO-V1;BRL;unidade;consolidado','cabeçalho inválido');
 const values={},evidence={};
 for(let i=0;i<lines.length;i++){
  const m=/^([a-z_]+)=(NA|-?(?:0|[1-9]\d{0,14})(?:\.\d{1,2})?)$/.exec(lines[i]);
  check(m&&FIELDS.includes(m[1])&&!Object.hasOwn(values,m[1]),'campo desconhecido, duplicado ou inválido');
  const v=m[2]==='NA'?null:Number(m[2]);check(v===null||finite(v),'valor inválido');
  if(!['net_income','equity','ebitda','opening_equity'].includes(m[1]))check(v===null||v>=0,'valor negativo incompatível');
  values[m[1]]=v;evidence[m[1]]={document_id,line:i+2,raw:m[2]};
 }
 check(FIELDS.every(k=>Object.hasOwn(values,k)),'campos ausentes; use NA explicitamente');
 const v=values;
 if([v.assets,v.liabilities,v.equity].every(finite))check(Math.abs(v.assets-v.liabilities-v.equity)<=Math.max(.01,Math.abs(v.assets)*1e-12),'balanço não fecha');
 if([v.assets,v.current_assets].every(finite))check(v.current_assets<=v.assets,'ativo circulante excede ativo total');
 if([v.liabilities,v.current_liabilities].every(finite))check(v.current_liabilities<=v.liabilities,'passivo circulante excede passivo total');
 if([v.liabilities,v.gross_debt].every(finite))check(v.gross_debt<=v.liabilities,'dívida excede passivo');
 if([v.current_assets,v.cash].every(finite))check(v.cash<=v.current_assets,'caixa excede ativo circulante');
 return {document_id,instrument,source,license,synthetic:true,period_start:start,period_end:end,published_at:pub,collected_at:col,currency:'BRL',unit:'unidade',scope:'consolidado',values,evidence,requires_review:true};
}
function ratios(v){
 const div=(a,b)=>finite(a)&&finite(b)&&b>0&&finite(a/b)?a/b:null;
 const net=finite(v.gross_debt)&&finite(v.cash)?v.gross_debt-v.cash:null;
 const avg=finite(v.equity)&&finite(v.opening_equity)&&v.equity>0&&v.opening_equity>0?v.equity/2+v.opening_equity/2:null;
 return {net_margin:div(v.net_income,v.revenue),roe:div(v.net_income,avg),current_ratio:div(v.current_assets,v.current_liabilities),debt_to_equity:div(v.gross_debt,v.equity),net_debt_ebitda:div(net,v.ebitda),liabilities_to_assets:div(v.liabilities,v.assets),net_debt:net};
}
function compare(rows,asOf){
 date(asOf);check(Array.isArray(rows)&&rows.length>=2&&rows.length<=5,'comparação exige 2–5 documentos');
 const parsed=rows.map(x=>parse(x.raw));
 check(new Set(parsed.map(x=>x.instrument)).size===parsed.length,'empresa duplicada');
 check(parsed.every(x=>x.period_start===parsed[0].period_start&&x.period_end===parsed[0].period_end&&x.collected_at<=asOf),'períodos incompatíveis ou documento futuro');
 return {kind:'fundamentalista_sintetica',approved:false,real_money:false,companies:parsed.map((x,i)=>({...x,content_hash:rows[i].content_hash,ratios:ratios(x.values)})),notes:'ROE sobre patrimônio médio positivo; EBITDA e resultado do período informado, sem anualização; NA e denominadores não positivos não geram indicador. Sem ranking ou recomendação.'};
}
function fixtures(){
 const profiles=[['FICT3',[1000,100,1600,900,700,600,350,450,100,180,650]],['MODE4',[1200,60,1800,1200,600,500,600,700,80,130,580]],['EXMP11',[800,-30,900,950,-50,200,300,400,50,-10,-20]]];
 return profiles.map(([instrument,v])=>({document_id:instrument+'-2025-v1',instrument,source:'pregao-demo-balanco-v1',license:'synthetic',synthetic:true,period_start:'2025-01-01T00:00:00.000Z',period_end:'2025-12-31T23:59:59.000Z',published_at:'2026-03-01T10:00:00.000Z',collected_at:'2026-03-01T10:00:00.000Z',text:'PREGAO-BALANCO-V1;BRL;unidade;consolidado\n'+FIELDS.map((f,i)=>f+'='+v[i]).join('\n')}));
}
module.exports={parse,ratios,compare,fixtures,FIELDS};
