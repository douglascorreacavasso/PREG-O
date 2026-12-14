'use strict';
// PREGÃO: motores puros iniciais. Não existem rotas de ordem nem dinheiro real.
// Bibliotecas de domínio, não os cinco serviços HTTP completos.
function check(ok,msg){if(!ok)throw new TypeError(msg)}
const str=(x)=>typeof x==='string'&&x.trim().length>0;
function time(x){check(typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x),'timestamp UTC canônico obrigatório');const n=Date.parse(x);check(Number.isFinite(n)&&new Date(n).toISOString()===x,'data inválida');return n}
function positive(x){return typeof x==='number'&&Number.isFinite(x)&&x>0}
function nonnegative(x){return typeof x==='number'&&Number.isFinite(x)&&x>=0}
// ATALAIA: revisões imutáveis em memória. Cada conjunto é de um ativo/fonte.
function makeBar(raw){
  check(raw&&typeof raw==='object','registro obrigatório');
  const {instrument,source,license,open_at,close_at,known_at,collected_at,open,high,low,close,volume,synthetic}=raw;
  check([instrument,source,license].every(str),'instrumento, fonte e licença obrigatórios');
  const o=time(open_at),c=time(close_at),k=time(known_at),a=time(collected_at);
  check(o<c&&c<=k&&k<=a,'ordem temporal inválida');
  check([open,high,low,close].every(positive)&&nonnegative(volume),'OHLCV inválido');
  check(high>=Math.max(open,close)&&low<=Math.min(open,close),'intervalo OHLC inconsistente');
  check(typeof synthetic==='boolean','origem sintética deve ser declarada');
  return Object.freeze({instrument,source,license,open_at,close_at,known_at,collected_at,open,high,low,close,volume,synthetic});
}
function ingest(previous,raw){
  const b=makeBar(raw);
  check(Array.isArray(previous),'coleção inválida');
  const peers=previous.filter(r=>r.instrument===b.instrument&&r.source===b.source&&r.open_at===b.open_at);
  check(peers.every(r=>r.close_at===b.close_at),'revisão mudou intervalo');
  const same=peers.find(r=>r.known_at===b.known_at&&r.collected_at===b.collected_at);
  if(same){check(JSON.stringify(same)===JSON.stringify(b),'conflito na mesma versão');return previous}
  return Object.freeze([...previous,b]);
}
function asOf(records,{instrument,source,at}){
  check(str(instrument)&&str(source),'instrumento e fonte obrigatórios');const cutoff=time(at), map=new Map();
  for(const r of records){
    if(r.instrument!==instrument||r.source!==source||time(r.known_at)>cutoff||time(r.collected_at)>cutoff)continue;
    const old=map.get(r.open_at);
    if(!old||r.known_at>old.known_at||(r.known_at===old.known_at&&r.collected_at>old.collected_at))map.set(r.open_at,r);
  }
  return Object.freeze([...map.values()].sort((a,b)=>a.open_at.localeCompare(b.open_at)));
}
// SENTINELA: cálculo determinístico e tabela de custos de estudo, não fiscal.
function drawdown(values){
  check(Array.isArray(values)&&values.length>0&&values.every(nonnegative)&&values[0]>0,'curva inválida');
  let peak=values[0],max=0;for(const v of values){peak=Math.max(peak,v);max=Math.max(max,1-v/peak)}return max;
}
function costAt(rules,at){
  const t=time(at);const active=rules.filter(r=>time(r.from)<=t&&t<time(r.until));
  check(active.length===1,'regra de custo ausente ou sobreposta');
  const r=active[0];check(str(r.id)&&r.kind==='illustrative'&&nonnegative(r.bps)&&r.bps<10000,'custo ilustrativo inválido');
  return r;
}
function verdict(evidence={}){
  // Esta versão não implementa tributos, prova prospectiva nem auditoria independente.
  return Object.freeze({status:'NAO_HOMOLOGADO',approved:false,missing:['tributacao validada','prova prospectiva em papel','auditoria independente','integracao Sentinela'],evidenceType:str(evidence.kind)?evidence.kind:'indefinido'});
}
// PROVADOR: regra declarativa de média móvel, posição fictícia fracionária.
// Sinal no fechamento; só execução simulada na abertura posterior, nunca na barra do sinal.
function simulate(records,config,rules){
  const {instrument,source,as_of,initial_cash,period,evaluation_start_at}=config;
  check(positive(initial_cash)&&Number.isInteger(period)&&period>=2&&period<=250,'parâmetros inválidos');
  const snapshot=asOf(records,{instrument,source,at:as_of});
  // Não usar revisões futuras como preços históricos de execução ou marcação.
  const bars=snapshot.map(b=>{
    const original=asOf(records,{instrument,source,at:b.close_at}).find(x=>x.open_at===b.open_at);
    check(original&&original.synthetic&&b.synthetic,'barra sem versão contemporânea sintética');
    return original;
  });
  check(bars.length>=period+2,'histórico insuficiente');
  for(let i=1;i<bars.length;i++)check(bars[i-1].close_at<bars[i].open_at,'barras sobrepostas');
  check(bars.every(b=>b.synthetic),'somente dados sintéticos nesta versão');
  const start=evaluation_start_at===undefined?period:bars.findIndex(b=>b.open_at===evaluation_start_at);
  check(Number.isInteger(start)&&start>=period&&start<bars.length,'início de avaliação inválido');
  let cash=initial_cash,qty=0,pending=null,fees=0;const trades=[],equity=[cash];
  for(let i=0;i<bars.length;i++){
    const b=bars[i];
    if(i>=start&&pending&&pending.at<b.open_at){
      const changing=(pending.long&&qty===0)||(!pending.long&&qty>0);
      const rate=changing?costAt(rules,b.open_at).bps/10000:0;
      if(pending.long&&qty===0){
        qty=(cash/b.open)/(1+rate);check(positive(qty),'quantidade fora da faixa numérica');const cost=qty*b.open*rate;fees+=cost;cash=0;
        trades.push({side:'entrada_ficticia',signal_at:pending.at,execution_at:b.open_at,price:b.open,qty,fee:cost});
      }else if(!pending.long&&qty>0){
        const cost=qty*b.open*rate;cash=qty*b.open-cost;fees+=cost;
        trades.push({side:'saida_ficticia',signal_at:pending.at,execution_at:b.open_at,price:b.open,qty,fee:cost});qty=0;
      }
      pending=null;
    }
    const value=cash+qty*b.close;check(nonnegative(value),'resultado numérico inválido');equity.push(value);
    // Usa unicamente versões já disponíveis e coletadas no instante do sinal.
    const history=asOf(records,{instrument,source,at:b.close_at});
    const tail=history.slice(-period);
    if(tail.length===period&&tail[tail.length-1].open_at===b.open_at){
      const mean=tail.reduce((sum,x)=>sum+x.close/period,0);
      check(positive(mean),'média inválida');
      pending={at:b.close_at,long:tail[tail.length-1].close>mean};
    }
  }
  const final=equity[equity.length-1];check(Number.isFinite(final/initial_cash)&&nonnegative(fees),'retorno fora da faixa numérica');
  const analysis=require('./analytics.cjs');
  const baseline=analysis.benchmark(bars,initial_cash,start,costAt,rules);
  const metrics=analysis.metrics(equity.slice(start));
  const chart=require('./candles.cjs').chartData(bars);
  const indicators={chart,weekly_candles:chart.weekly.map(({date,...w})=>w),sma:analysis.sma(bars.map(b=>b.close),period),rsi14:analysis.rsi(bars.map(b=>b.close),14)};
  return {baseline,metrics,indicators,kind:'simulacao_sintetica',price_basis:'versao_contemporanea_ao_fechamento_sintetico',initial_cash,final_equity:final,return_fraction:final/initial_cash-1,fees,position_units:qty,mark_to_market:true,taxes_included:false,trades,equity,max_drawdown:drawdown(equity),verdict:verdict({kind:'simulacao_sintetica'})};
}
// LENTE: contrato de evidência; não substitui Ocrota nem executa OCR.
function evidence(raw){
  check(raw&&[raw.document_id,raw.source,raw.license,raw.text].every(str),'evidência incompleta');
  check(Number.isInteger(raw.page)&&raw.page>=1&&nonnegative(raw.confidence)&&raw.confidence<=1,'página ou confiança inválida');
  return Object.freeze({document_id:raw.document_id,source:raw.source,license:raw.license,page:raw.page,text:raw.text,confidence:raw.confidence,requires_review:true,kind:'documento_nao_confiavel'});
}
// PLENÁRIO: apenas coordenação inicial; nada de conclusão inventada.
function assemble({data=[],proof=null,documents=[]}={}){
  return {kind:'estudo',data_count:data.length,document_count:documents.length,proof:proof?proof.kind:null,approved:false,status:'NAO_HOMOLOGADO',missing:['agentes e GEP','servicos locais autenticados','veto independente operacional'],real_money:false};
}
module.exports={makeBar,ingest,asOf,drawdown,costAt,verdict,simulate,evidence,assemble};
