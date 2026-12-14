'use strict';
// Diário da Sentinela. Hash fornecido pelo adaptador de armazenamento.
const ZERO='0'.repeat(64);
function assert(ok,msg){if(!ok)throw Error(msg)}
function canonical(x,depth=0){
  assert(depth<=16,'profundidade excedida');
  if(x===null||typeof x==='boolean'||typeof x==='string')return JSON.stringify(x);
  if(typeof x==='number'){assert(Number.isFinite(x),'número inválido');return JSON.stringify(x)}
  if(Array.isArray(x)){assert(Object.keys(x).length===x.length,'array não canônico');return '['+Array.from(x,v=>canonical(v,depth+1)).join(',')+']'}
  assert(x&&typeof x==='object'&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null),'JSON inválido');
  return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k],depth+1)).join(',')+'}';
}
function validTime(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s}
function makeJournal(hash){
  function digest(x){const result=hash(canonical(x));assert(/^[a-f0-9]{64}$/.test(result),'hash inválido');return result}
  function verify(rows,checkpoint=null){
    let previous=ZERO, at='',n=0;
    try{
      assert(Array.isArray(rows),'coleção inválida');
      for(const row of rows){
        const {seq,recorded_at,kind,payload,prev_hash,hash:current}=row;
        assert(seq===++n&&prev_hash===previous&&validTime(recorded_at)&&recorded_at>=at&&['hipotese','observacao','resultado'].includes(kind),'cadeia inválida');
        assert(digest({seq,recorded_at,kind,payload,prev_hash})===current,'hash divergente');
        previous=current;at=recorded_at;
      }
      if(checkpoint){assert(Number.isInteger(checkpoint.seq)&&checkpoint.seq>=0&&checkpoint.seq<=n,'checkpoint ausente');
        assert((checkpoint.seq===0?ZERO:rows[checkpoint.seq-1].hash)===checkpoint.hash,'checkpoint divergente')}
      return {ok:true,seq:n,hash:previous};
    }catch(e){return {ok:false,error:e.message}}
  }
  function append(rows,{recorded_at,kind,payload}){
    const v=verify(rows);assert(v.ok,'cadeia anterior inválida');
    assert(validTime(recorded_at)&&(!rows.length||recorded_at>=rows[rows.length-1].recorded_at),'horário inválido');
    assert(['hipotese','observacao','resultado'].includes(kind),'tipo inválido');
    const encoded=canonical(payload);assert(encoded.length<=65536,'registro muito grande');
    const body={seq:v.seq+1,recorded_at,kind,payload:JSON.parse(encoded),prev_hash:v.hash};
    return {...body,hash:digest(body)};
  }
  return {append,verify};
}
module.exports={makeJournal,canonical};
