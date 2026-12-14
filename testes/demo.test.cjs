'use strict';
const assert=require('node:assert/strict');
const {fixture,config,runDemo}=require('../src/demo.cjs');
async function main(){
 const rows=fixture();assert.equal(rows.length,60);assert.deepEqual(rows,fixture());assert.ok(rows.every(b=>b.synthetic&&b.known_at===b.close_at));
 assert.throws(()=>config({period:1,initial_cash:1000}));assert.throws(()=>config({period:9,initial_cash:1000,real_money:true}));
 let n=0;const result=await runDemo(async(role,route,body)=>{if(role==='atalaia'){n++;assert.equal(body.synthetic,true);return {inserted:true}}assert.equal(route,'/v1/study');return {approved:false,real_money:false,proof:{verdict:{approved:false}}}},{period:9,initial_cash:1000});
 assert.equal(n,60);assert.equal(result.series.length,60);assert.equal(result.synthetic,true);
 await assert.rejects(()=>runDemo(async(role)=>role==='atalaia'?{}:{approved:true},{period:9,initial_cash:1000}));
 console.log('Demo: fixtures determinísticas, validação e veto aprovados');
}
main().catch(e=>{console.error(e);process.exitCode=1});
