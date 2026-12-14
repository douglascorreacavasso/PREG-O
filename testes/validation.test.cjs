'use strict';
function run(core,v,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const rows=fixture(),cfg={instrument:'FICT3',source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z',initial_cash:10000};
 const rules=[{id:'test',kind:'illustrative',from:'2000-01-01T00:00:00.000Z',until:'2100-01-01T00:00:00.000Z',bps:10}];
 const result=v.evaluate(core,rows,cfg,rules);
 ok(result.attempt_count===15&&!result.approved,'count');
 ok(result.folds.length===3,'folds');
 for(const f of result.folds){
  ok(f.train_until<f.test_from,'train before test');
  ok(result.attempts.filter(a=>a.fold===f.fold&&a.phase==='test').every(a=>a.trades.every(t=>t.execution_at>=f.test_from&&t.execution_at<=f.test_until)),'execution inside test');
 }
 const changed=rows.map((b,i)=>i>=30?{...b,open:b.open*2,close:b.close*2,high:b.high*2,low:b.low*2}:b);
 const alt=v.evaluate(core,changed,cfg,rules);
 ok(alt.folds[0].selected_period===result.folds[0].selected_period&&alt.folds[0].training_return===result.folds[0].training_return,'future must not change training');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const n=48+i%1953,p=v.plan(n);
  ok(p.length===3&&p.every(f=>f.train_end===f.test_start&&f.test_end>f.test_start&&f.train_end>=24),'valid plan');
  ok(p[0].test_end===p[1].test_start&&p[1].test_end===p[2].test_start&&p[2].test_end===n,'no overlap');
 }
 return {cycles,checks,fixed,failures:0,scope:'planos cronológicos e dois walk-forwards completos em fixture'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/pregao-core.cjs'),require('../src/validation.cjs'),require('../src/demo.cjs').fixture),null,2));
