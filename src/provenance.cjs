'use strict';
// Identidade de conteúdo, não assinatura de origem ou prova de independência.
const {canonical}=require('./journal.cjs');
function check(ok,msg){if(!ok)throw new TypeError(msg)}
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function identity(core,records,cfg,rules,hash){
 check(Array.isArray(records)&&records.length>0&&records.length<=2000,'histórico inválido');
 core.asOf([],{instrument:cfg.instrument,source:cfg.source,at:cfg.as_of});
 const rows=records.map(core.makeBar);
 check(rows.every(r=>r.synthetic&&r.instrument===cfg.instrument&&r.source===cfg.source&&r.collected_at<=cfg.as_of&&r.known_at<=cfg.as_of),'revisão fora do recorte');
 const keys=new Set();
 for(const r of rows){const k=canonical([r.open_at,r.known_at,r.collected_at]);check(!keys.has(k),'revisão duplicada');keys.add(k)}
 // Ordenação de strings JSON canônicas; independente da ordem da consulta.
 const digest=x=>{const h=hash(canonical(x));check(hex(h),'hash inválido');return h};
 const dataset_hash=digest({schema:'pregao-bars-v1',rows:rows.map(r=>canonical(r)).sort()});
 const study_hash=digest({schema:'walk_forward_v2',dataset_hash,config:cfg,rules:rules.map(r=>canonical(r)).sort(),candidates:[3,5,9,14],selection:'max_training_return_then_shortest_period',sensitivity:[0.8,1.2]});
 return {dataset_hash,study_hash,revision_count:rows.length};
}
function registerPayload(rows,raw){
 check(raw&&typeof raw==='object'&&raw.kind==='walk_forward_v2'&&hex(raw.dataset_hash)&&hex(raw.study_hash),'manifesto inválido');
 check(raw.config&&typeof raw.config.instrument==='string'&&typeof raw.config.source==='string','identidade ausente');
 check(Number.isInteger(raw.revision_count)&&raw.revision_count>=48&&raw.revision_count<=2000,'quantidade inválida');
 const previous=rows.filter(r=>r.kind==='hipotese'&&r.payload?.kind==='walk_forward_v2');
 const same=previous.filter(r=>r.payload.dataset_hash===raw.dataset_hash).length;
 const family=previous.filter(r=>r.payload.config?.instrument===raw.config.instrument&&r.payload.config?.source===raw.config.source).length;
 return {...raw,planned_base_attempts:15,planned_sensitivity_attempts:6,dataset_run:same+1,series_run:family+1,previous_planned_evaluations_same_dataset:same*21,reused_dataset:same>0,independent_holdout:false};
}
module.exports={identity,registerPayload};
