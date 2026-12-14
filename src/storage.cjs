'use strict';
// Requer Node >= 22.13 com node:sqlite. Bancos separados por programa.
const {DatabaseSync}=require('node:sqlite');
const {createHash}=require('node:crypto');
const {makeJournal,canonical}=require('./journal.cjs');
const fundamental=require('./fundamentals.cjs');
const fundamentalHistory=require('./fundamental-history.cjs');
const {registerPayload}=require('./provenance.cjs');
const {makeBar,ingest,asOf}=require('./pregao-core.cjs');
function connect(path){
  if(typeof path!=='string'||!path.trim())throw Error('caminho obrigatório');
  const db=new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
  return db;
}
function tx(db,fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}}
function openAtalaia(path){
  const db=connect(path);
  db.exec("CREATE TABLE IF NOT EXISTS bars (instrument TEXT NOT NULL, source TEXT NOT NULL, open_at TEXT NOT NULL, known_at TEXT NOT NULL, collected_at TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(instrument,source,open_at,known_at,collected_at));");
  db.exec("CREATE TABLE IF NOT EXISTS fundamentals (content_hash TEXT PRIMARY KEY, document_id TEXT NOT NULL, body TEXT NOT NULL);");
  const fGet=db.prepare('SELECT body FROM fundamentals WHERE content_hash=?');
  const fPut=db.prepare('INSERT INTO fundamentals VALUES (?,?,?)');
  const fHistory=db.prepare("SELECT content_hash,body FROM fundamentals WHERE json_extract(body,'$.instrument')=? AND json_extract(body,'$.source')=? AND json_extract(body,'$.collected_at')<=? LIMIT 2001");
  function hash(raw){return createHash('sha256').update(canonical(raw),'utf8').digest('hex')}
  const peers=db.prepare('SELECT body FROM bars WHERE instrument=? AND source=? AND open_at=? LIMIT 2001');
  const insert=db.prepare('INSERT INTO bars VALUES (?,?,?,?,?,?)');
  const history=db.prepare('SELECT body FROM bars WHERE instrument=? AND source=? AND known_at<=? AND collected_at<=? LIMIT 2001');
  const parse=rows=>{if(rows.length>2000)throw new TypeError('consulta excede limite de 2000 registros');return rows.map(r=>makeBar(JSON.parse(r.body)))};
  return {fundamentalHistory(q){fundamentalHistory.query(q);const rows=fHistory.all(q.instrument,q.source,q.as_of);if(rows.length>2000)throw new TypeError('histórico excede limite');return rows.map(r=>{const raw=JSON.parse(r.body);if(hash(raw)!==r.content_hash)throw Error('hash divergente');return {raw,content_hash:r.content_hash}})},putFundamental(raw){const parsed=fundamental.parse(raw),content_hash=hash(raw);return tx(db,()=>{if(!fGet.get(content_hash))fPut.run(content_hash,parsed.document_id,canonical(raw));return {content_hash}})},getFundamental(content_hash){if(typeof content_hash!=='string'||!/^[a-f0-9]{64}$/.test(content_hash))throw new TypeError('hash inválido');const row=fGet.get(content_hash);if(!row)throw new TypeError('documento ausente');const raw=JSON.parse(row.body);if(hash(raw)!==content_hash)throw Error('hash divergente');fundamental.parse(raw);return {raw,content_hash}},put(raw){const b=makeBar(raw);return tx(db,()=>{const old=parse(peers.all(b.instrument,b.source,b.open_at));const next=ingest(old,b);if(next===old)return false;insert.run(b.instrument,b.source,b.open_at,b.known_at,b.collected_at,JSON.stringify(b));return true})},
    revisions(q){asOf([],q);return parse(history.all(q.instrument,q.source,q.at,q.at))},
    query(q){asOf([],q);return asOf(parse(history.all(q.instrument,q.source,q.at,q.at)),q)},close(){db.close()}};
}
function openSentinela(path){
  const db=connect(path);
  db.exec("CREATE TABLE IF NOT EXISTS journal (seq INTEGER PRIMARY KEY, body TEXT NOT NULL); CREATE TRIGGER IF NOT EXISTS journal_no_update BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT,'append only'); END; CREATE TRIGGER IF NOT EXISTS journal_no_delete BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT,'append only'); END;");
  const select=db.prepare('SELECT seq,body FROM journal ORDER BY seq');
  const read=()=>select.all().map(x=>{const row=JSON.parse(x.body);if(x.seq!==row.seq)throw Error('sequência divergente');return row});
  const insert=db.prepare('INSERT INTO journal VALUES (?,?)');
  const journal=makeJournal(s=>createHash('sha256').update(s,'utf8').digest('hex'));
  return {registerValidation(raw){return tx(db,()=>{const rows=read();const payload=registerPayload(rows,raw);const row=journal.append(rows,{kind:'hipotese',payload,recorded_at:new Date().toISOString()});insert.run(row.seq,JSON.stringify(row));return row})},append({kind,payload}){return tx(db,()=>{const row=journal.append(read(),{kind,payload,recorded_at:new Date().toISOString()});insert.run(row.seq,JSON.stringify(row));return row})},verify(checkpoint){try{return journal.verify(read(),checkpoint)}catch(e){return {ok:false,error:e.message}}},read,close(){db.close()}};
}
module.exports={openAtalaia,openSentinela};
