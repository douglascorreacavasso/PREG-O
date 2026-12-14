'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {openAtalaia,openSentinela}=require('../src/storage.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-'));
try{
 const p=path.join(dir,'atalaia.sqlite'),q=path.join(dir,'sentinela.sqlite');
 const b={instrument:'FICT3',source:'fixture',license:'synthetic',open_at:'2026-01-01T10:00:00.000Z',close_at:'2026-01-01T17:00:00.000Z',known_at:'2026-01-01T17:00:00.000Z',collected_at:'2026-01-01T17:00:00.000Z',open:10,high:12,low:9,close:11,volume:100,synthetic:true};
 let a=openAtalaia(p);assert.equal(a.put(b),true);assert.equal(a.put(b),false);assert.throws(()=>a.put({...b,close:10}));a.close();a=openAtalaia(p);
 assert.equal(a.query({instrument:b.instrument,source:b.source,at:b.known_at})[0].close,11);a.close();
 const fund=require('../src/fundamentals.cjs').fixtures()[0];a=openAtalaia(p);const saved=a.putFundamental(fund);a.close();a=openAtalaia(p);assert.deepEqual(a.getFundamental(saved.content_hash).raw,fund);assert.equal(a.fundamentalHistory({instrument:fund.instrument,source:fund.source,as_of:'2026-02-01T00:00:00.000Z'}).length,0);assert.equal(a.fundamentalHistory({instrument:fund.instrument,source:fund.source,as_of:'2026-04-01T00:00:00.000Z'}).length,1);a.close();
 let s=openSentinela(q);const r=s.append({kind:'hipotese',payload:{test:true}});s.close();s=openSentinela(q);
 assert.equal(s.verify({seq:r.seq,hash:r.hash}).ok,true);s.close();
 const raw=new DatabaseSync(q);assert.throws(()=>raw.exec('DELETE FROM journal'));assert.throws(()=>raw.exec("UPDATE journal SET body='{}'"));raw.close();
 console.log('SQLite: persistência, idempotência, rollback, checkpoint e triggers aprovados');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
