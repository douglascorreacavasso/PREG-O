'use strict';
// Heurística de linhas tabulares do texto de layout. Não identifica contas, moeda,
// escala ou exercício; nenhum valor é validado ou enviado ao motor financeiro.
const MAX_ROWS=300,MAX_PER_PAGE=100,MAX_LINE=512,MAX_COLUMNS=12;
function token(raw){
 if(typeof raw!=='string'||raw.length>40)return null;
 if(/^(?:-|—|–|N\/A|N\/D|NA)$/i.test(raw))return {raw,kind:'missing',pt:null,en:null,ambiguous:false};
 let s=raw,negative=false,percent=false;
 if(s.startsWith('(')&&s.endsWith(')')){negative=true;s=s.slice(1,-1)}
 else if(s.startsWith('-')||s.startsWith('−')){negative=true;s=s.slice(1)}
 else if(s.startsWith('+'))s=s.slice(1);
 if(s.endsWith('%')){percent=true;s=s.slice(0,-1)}
 if(!/^\d[\d.,]*$/.test(s))return null;
 // Strings decimais exatas, sem float e sem aplicar escala ou conversão percentual.
 function norm(group,decimal){
  const g=group==='.'?'\\.':',',d=decimal==='.'?'\\.':',';
  const re=new RegExp('^(?:\\d+|\\d{1,3}(?:'+g+'\\d{3})+)(?:'+d+'\\d+)?$');
  if(!re.test(s))return null;
  const [whole,frac]=s.split(decimal);
  const w=whole.split(group).join('').replace(/^0+(?=\d)/,'');
  const f=(frac||'').replace(/0+$/,'');
  const sign=negative&&(w!=='0'||f)?'-':'';
  return sign+w+(f?'.'+f:'');
 }
 const pt=norm('.',','),en=norm(',','.');
 if(pt===null&&en===null)return null;
 return {raw,kind:percent?'percent':'number',pt,en,ambiguous:pt!==null&&en!==null&&pt!==en};
}
function candidates(pages){
 if(!Array.isArray(pages)||pages.length>30)throw new TypeError('páginas inválidas');
 const rows=[];let truncated=false;
 for(let i=0;i<pages.length;i++){
  const p=pages[i];if(p.page!==i+1||typeof p.text!=='string')throw new TypeError('página inválida');
  let count=0;
  const lines=p.text.split(/\r?\n/);
  for(let j=0;j<lines.length;j++){
   const raw=lines[j];
   if(raw.length>MAX_LINE){truncated=true;continue}
   const chunks=[...raw.matchAll(/\S(?:.*?\S)?(?= {2,}|\t|$)/g)];
   if(chunks.length<2||chunks.length>MAX_COLUMNS+1)continue;
   const label=chunks[0][0];
   if(!/\p{L}/u.test(label)||token(label)!==null)continue;
   const cells=chunks.slice(1).map(m=>{const t=token(m[0]);return t?{...t,column:m.index+1}:null});
   if(cells.some(x=>!x)||!cells.some(x=>x.kind!=='missing'))continue;
   if(count>=MAX_PER_PAGE||rows.length>=MAX_ROWS){truncated=true;continue}
   rows.push({page:p.page,line:j+1,label,raw_line:raw,cells,requires_review:true});count++;
  }
 }
 return {schema:'pregao-table-candidates-v1',rows,truncated,requires_review:true,approved:false};
}
module.exports={token,candidates};
