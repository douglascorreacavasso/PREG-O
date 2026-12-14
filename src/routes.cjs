'use strict';
// Contrato HTTP v1: cinco donos de domínio. Somente estudo sintético.
const PORTS=Object.freeze({plenario:47950,atalaia:47951,lente:47952,provador:47953,sentinela:47954});
const VERSION=1;
class ApiError extends Error{constructor(status,message){super(message);this.status=status}}
function assert(ok,msg){if(!ok)throw new ApiError(400,msg)}
function obj(x){assert(x&&typeof x==='object'&&!Array.isArray(x),'objeto JSON obrigatório');return x}
function fields(x,keys){obj(x);assert(Object.keys(x).every(k=>keys.includes(k)),'campo não permitido');return x}
function query(x){fields(x,['instrument','source','at']);assert(typeof x.instrument==='string'&&x.instrument.length<=128&&typeof x.source==='string'&&x.source.length<=128,'identificador inválido');return x}
function envelope(role,data){return {api_version:VERSION,service:role,data}}
function costRule(){return {id:'fixture-bps-10-v1',kind:'illustrative',from:'2000-01-01T00:00:00.000Z',until:'2100-01-01T00:00:00.000Z',bps:10}}
function makeRouter(role,{core,store,peer}){
 if(!Object.hasOwn(PORTS,role))throw Error('serviço desconhecido');
 return async(method,path,body)=>{
   if(method==='GET'&&path==='/health')return envelope(role,{status:'online',real_money:false,scope:'experimental'});
   if(method!=='POST')throw new ApiError(404,'rota inexistente');
   let result;
   if(role==='atalaia'&&path==='/v1/bars/put'){
     const b=core.makeBar(body);assert(b.synthetic===true,'somente dados sintéticos');result={inserted:store.put(b)};
   }else if(role==='atalaia'&&['/v1/bars/query','/v1/bars/revisions'].includes(path)){
     const rows=path.endsWith('revisions')?store.revisions(query(body)):store.query(query(body));
     assert(rows.length<=2000,'consulta excede limite de 2000 registros');result={rows};
    }else if(role==='sentinela'&&path==='/v1/portfolio'){
     const cfg=fields(body,['positions','source','as_of','initial_cash','rebalance_every']);
     const p=require('./portfolio.cjs'),positions=p.allocation(cfg.positions);
     const series=await Promise.all(positions.map(async a=>({instrument:a.instrument,rows:(await peer('atalaia','/v1/bars/revisions',query({instrument:a.instrument,source:cfg.source,at:cfg.as_of}))).rows})));
     result=p.evaluate(core,series,{...cfg,positions},[costRule()]);
     result={...result,verdict:core.verdict({kind:result.kind})};
   }else if(role==='plenario'&&path==='/v1/portfolio'){
     result=await peer('sentinela','/v1/portfolio',fields(body,['positions','source','as_of','initial_cash','rebalance_every']));
   }else if(role==='sentinela'&&path==='/v1/costs'){
     fields(body,[]);result={rules:[costRule()],taxes_included:false};
   }else if(role==='sentinela'&&path==='/v1/verdict'){
     fields(body,[]);result=core.verdict({kind:'simulacao_sintetica'});
   }else if(role==='sentinela'&&path==='/v1/journal/register-validation'){
     fields(body,['kind','config','dataset_hash','study_hash','revision_count','candidates','folds','selection','sensitivity_factors']);result=store.registerValidation(body);
   }else if(role==='sentinela'&&path==='/v1/journal/append'){
     fields(body,['kind','payload']);result=store.append(body);
   }else if(role==='sentinela'&&path==='/v1/journal/verify'){
     fields(body,['checkpoint']);result=store.verify(body.checkpoint);
    }else if(role==='lente'&&path==='/v1/fundamental/parse'){
     result=require('./fundamentals.cjs').parse(body);
   }else if(role==='atalaia'&&path==='/v1/fundamental/put'){
     result=store.putFundamental(body);
   }else if(role==='atalaia'&&path==='/v1/fundamental/get'){
     fields(body,['content_hash']);result=store.getFundamental(body.content_hash);
    }else if(role==='atalaia'&&path==='/v1/fundamental/history'){
     result={rows:store.fundamentalHistory(body)};
   }else if(role==='plenario'&&path==='/v1/fundamental/history'){
     const h=require('./fundamental-history.cjs'),q=h.query(body);
     const dataset=await peer('atalaia','/v1/fundamental/history',q);
     result=h.evaluate(dataset.rows,q);
     const veto=await peer('sentinela','/v1/verdict',{});
     if(veto.approved!==false||veto.status!=='NAO_HOMOLOGADO')throw new ApiError(503,'veto independente inválido');
     result={...result,verdict:veto};
   }else if(role==='plenario'&&path==='/v1/fundamental/compare'){
     fields(body,['documents','as_of']);assert(Array.isArray(body.documents)&&body.documents.length>=2&&body.documents.length<=5,'documentos inválidos');
     const rows=[];
     for(const raw of body.documents){
       const extracted=await peer('lente','/v1/fundamental/parse',raw);
       assert(extracted.requires_review===true&&extracted.synthetic===true,'evidência inválida');
       const saved=await peer('atalaia','/v1/fundamental/put',raw);
       rows.push(await peer('atalaia','/v1/fundamental/get',saved));
     }
     result=require('./fundamentals.cjs').compare(rows,body.as_of);
     const veto=await peer('sentinela','/v1/verdict',{});
     if(veto.approved!==false||veto.status!=='NAO_HOMOLOGADO')throw new ApiError(503,'veto independente inválido');
     result={...result,verdict:veto};
   }else if(role==='lente'&&path==='/v1/evidence'){
     fields(body,['document_id','source','license','text','page','confidence']);
     assert(typeof body.text==='string'&&body.text.length<=65536,'texto excede limite ou inválido');
     result=core.evidence(body);
    }else if(role==='provador'&&path==='/v1/validate'){
     const cfg=fields(body,['instrument','source','as_of','initial_cash']);
     const v=require('./validation.cjs');
     const [dataset,costs]=await Promise.all([peer('atalaia','/v1/bars/revisions',query({instrument:cfg.instrument,source:cfg.source,at:cfg.as_of})),peer('sentinela','/v1/costs',{})]);
     assert(Array.isArray(dataset.rows)&&dataset.rows.length<=2000,'histórico inválido');
     const identity=require('./provenance.cjs').identity(core,dataset.rows,cfg,costs.rules,s=>require('node:crypto').createHash('sha256').update(s,'utf8').digest('hex'));
     const manifest=await peer('sentinela','/v1/journal/register-validation',{kind:'walk_forward_v2',config:cfg,...identity,candidates:v.CANDIDATES,folds:3,selection:'max_training_return_then_shortest_period',sensitivity_factors:[0.8,1.2]});
     if(!Number.isInteger(manifest.seq)||!manifest.hash||manifest.payload?.dataset_hash!==identity.dataset_hash||!Number.isInteger(manifest.payload.dataset_run))throw new ApiError(503,'diário indisponível');
     try{
       result=v.evaluate(core,dataset.rows,cfg,costs.rules);
       const veto=await peer('sentinela','/v1/verdict',{});
       if(veto.approved!==false||veto.status!=='NAO_HOMOLOGADO')throw new ApiError(503,'veto independente inválido');
       const logged=await peer('sentinela','/v1/journal/append',{kind:'resultado',payload:{kind:'walk_forward_v2',manifest_seq:manifest.seq,manifest_hash:manifest.hash,...identity,folds:result.folds,attempts:result.attempts.map(({trades,...x})=>x),sensitivity:result.sensitivity,total_evaluations:result.total_evaluations,approved:false}});
       if(!Number.isInteger(logged.seq)||!logged.hash)throw new ApiError(503,'resultado não registrado');
       result={...result,identity,history:{dataset_run:manifest.payload.dataset_run,series_run:manifest.payload.series_run,reused_dataset:manifest.payload.reused_dataset,previous_planned_evaluations_same_dataset:manifest.payload.previous_planned_evaluations_same_dataset},verdict:veto,journal:{manifest_seq:manifest.seq,result_seq:logged.seq,result_hash:logged.hash}};
     }catch(e){
       try{await peer('sentinela','/v1/journal/append',{kind:'observacao',payload:{kind:'walk_forward_interrompido',manifest_seq:manifest.seq}})}catch{}
       throw e;
     }
   }else if(role==='plenario'&&path==='/v1/validate'){
     result=await peer('provador','/v1/validate',fields(body,['instrument','source','as_of','initial_cash']));
   }else if(role==='provador'&&path==='/v1/simulate'){
     const cfg=fields(body,['instrument','source','as_of','initial_cash','period']);
     const [dataset,costs]=await Promise.all([peer('atalaia','/v1/bars/revisions',query({instrument:cfg.instrument,source:cfg.source,at:cfg.as_of})),peer('sentinela','/v1/costs',{})]);
     assert(Array.isArray(dataset.rows)&&dataset.rows.length<=2000,'histórico inválido ou excessivo');
     result=core.simulate(dataset.rows,cfg,costs.rules);
     const veto=await peer('sentinela','/v1/verdict',{});
     if(veto.approved!==false||veto.status!=='NAO_HOMOLOGADO')throw new ApiError(503,'veto independente inválido');
     result={...result,scenarios:require('./analytics.cjs').bootstrap(result.equity),verdict:veto};
   }else if(role==='plenario'&&path==='/v1/study'){
     const cfg=fields(body,['instrument','source','as_of','initial_cash','period']);
     const proof=await peer('provador','/v1/simulate',cfg);
     result={...core.assemble({proof}),proof,approved:false,real_money:false};
   }else throw new ApiError(404,'rota inexistente');
   return envelope(role,result);
 };
}
module.exports={PORTS,VERSION,ApiError,makeRouter};
